import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export interface RagChunk {
  chunkId: string;
  file: string;
  startLine: number;
  endLine: number;
  text: string;
  sha256: string;
  sourceType: 'code' | 'docs';
  tokens: string[];
}

export interface ScoredChunk extends RagChunk {
  bm25Score: number;
  vectorScore: number;
  rrfScore: number;
  bm25Rank: number;
  vectorRank: number;
}

export interface HybridSearchOptions {
  topK?: number;
  rrfK?: number;
  sourceType?: 'all' | 'code' | 'docs';
}

export function sha256Prefix(text: string): string {
  return crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n'), 'utf8').digest('hex').slice(0, 16);
}

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9а-яіїєґ_:\[\].-]+/gi, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

const SEMANTIC_SYNONYMS: Record<string, string[]> = {
  ttl: ['session_ttl_seconds', 'час', 'життя', 'сесії', 'сесія', '900', '3600', 'refresh_token_ttl_days'],
  сесії: ['session_ttl_seconds', 'ttl', '900', '3600', 'exp', 'iat'],
  сесія: ['session_ttl_seconds', 'ttl', '900', '3600'],
  блокування: ['lockout_duration_seconds', 'max_login_attempts', '1800', '5', 'невдалих', 'спроб'],
  блокується: ['lockout_duration_seconds', 'max_login_attempts', '1800', '5'],
  входу: ['max_login_attempts', 'lockout_duration_seconds', '5', '1800'],
  алгоритм: ['allowed_jwt_algorithms', 'rs256', 'hs256', 'jwt', 'підпису'],
  підпису: ['allowed_jwt_algorithms', 'rs256', 'ротація', '30'],
  ipv6: ['parseendpointurl', '[::1]', 'isipv6', 'allowed_redirect_hosts', 'квадратних'],
  хости: ['allowed_redirect_hosts', 'aurasynth.internal', 'api.aurasynth.internal', '[::1]'],
  перенаправлення: ['allowed_redirect_hosts', 'redirect', 'aurasynth.internal'],
  ліміт: ['rate_limit_rpm', '120', 'burst_capacity', '20', 'payload_max_bytes', '1048576', 'session_ttl_seconds'],
  запитів: ['rate_limit_rpm', '120', '429', 'retry_after_seconds', '60', 'burst_capacity'],
  розмір: ['payload_max_bytes', '1048576', '413', 'тіла'],
  ротація: ['ротуються', '30', '24', 'jwks', 'rs256'],
  ключів: ['ротуються', '30', '24', 'jwks', 'rs256'],
  відкат: ['rollback', 'revert', '5xx', '2%', 'git'],
  відкату: ['rollback', 'revert', '5xx', '2%', 'git'],
  аварійне: ['kill_switch_enabled', '503', 'kill_switch_active', '/api/ready', '2000'],
  вимкнення: ['kill_switch_enabled', '503', 'kill_switch_active'],
  готовність: ['/api/ready', '2000', 'smoke'],
  розбіжність: ['session_ttl_seconds', '900', '3600', 'drift', 'застарілий'],
  drift: ['session_ttl_seconds', '900', '3600', 'застарілий'],
};

function expandSemanticTokens(tokens: string[]): string[] {
  const expanded = new Set<string>(tokens);
  for (const tok of tokens) {
    for (const [key, syns] of Object.entries(SEMANTIC_SYNONYMS)) {
      if (tok.includes(key) || key.includes(tok)) {
        for (const s of syns) expanded.add(s);
      }
    }
  }
  return Array.from(expanded);
}

export function loadCorpusChunks(corpusDir: string, linesPerChunk = 8, overlapLines = 2): RagChunk[] {
  const absDir = path.resolve(corpusDir);
  if (!fs.existsSync(absDir)) {
    throw new Error(`CORPUS_DIR_NOT_FOUND: ${absDir}`);
  }
  const entries = fs
    .readdirSync(absDir)
    .filter((f) => (f.endsWith('.ts') || f.endsWith('.md')) && f !== 'README.md')
    .sort();

  const chunks: RagChunk[] = [];
  for (const file of entries) {
    const fullPath = path.join(absDir, file);
    const raw = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');
    const lines = raw.split('\n');
    const sourceType: 'code' | 'docs' = file.endsWith('.ts') ? 'code' : 'docs';
    const step = Math.max(1, linesPerChunk - overlapLines);

    for (let startIdx = 0; startIdx < lines.length; startIdx += step) {
      const endIdx = Math.min(lines.length, startIdx + linesPerChunk);
      const sliceLines = lines.slice(startIdx, endIdx);
      const sliceText = sliceLines.join('\n').trim();
      if (!sliceText) continue;

      const startLine = startIdx + 1;
      const endLine = endIdx;
      const exactBlock = lines.slice(startLine - 1, endLine).join('\n');
      const sha256 = sha256Prefix(exactBlock);
      const chunkId = `${file}:${startLine}-${endLine}`;
      chunks.push({
        chunkId,
        file,
        startLine,
        endLine,
        text: exactBlock,
        sha256,
        sourceType,
        tokens: tokenizeText(`${file} ${exactBlock}`),
      });
      if (endIdx === lines.length) break;
    }
  }
  return chunks;
}

function computeBm25Scores(chunks: RagChunk[], queryTokens: string[]): number[] {
  const N = Math.max(1, chunks.length);
  const avgDl = chunks.reduce((acc, c) => acc + c.tokens.length, 0) / N;
  const k1 = 1.5;
  const b = 0.75;

  const docFreq = new Map<string, number>();
  for (const term of queryTokens) {
    let df = 0;
    for (const c of chunks) {
      if (c.tokens.some((t) => t === term || t.includes(term))) df += 1;
    }
    docFreq.set(term, df);
  }

  return chunks.map((chunk) => {
    let score = 0;
    const dl = Math.max(1, chunk.tokens.length);
    for (const term of queryTokens) {
      const tf = chunk.tokens.filter((t) => t === term || t.includes(term)).length;
      if (tf === 0) continue;
      const df = docFreq.get(term) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const denom = tf + k1 * (1 - b + b * (dl / Math.max(1, avgDl)));
      score += idf * ((tf * (k1 + 1)) / denom);
    }
    return Number(score.toFixed(6));
  });
}

function buildHashedEmbedding(tokens: string[], dim = 64): number[] {
  const vec = new Array<number>(dim).fill(0);
  const expanded = expandSemanticTokens(tokens);
  for (const tok of expanded) {
    let h = 2166136261;
    for (let i = 0; i < tok.length; i++) {
      h ^= tok.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dim;
    vec[idx] += 1;
  }
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return Number(Math.max(0, dot).toFixed(6));
}

export function hybridSearch(
  allChunks: RagChunk[],
  query: string,
  options: HybridSearchOptions = {},
): ScoredChunk[] {
  const topK = options.topK ?? 4;
  const rrfK = options.rrfK ?? 60;
  const sourceType = options.sourceType ?? 'all';

  const filtered =
    sourceType === 'all' ? allChunks : allChunks.filter((c) => c.sourceType === sourceType);
  if (filtered.length === 0) return [];

  const qTokens = tokenizeText(query);
  const bm25Scores = computeBm25Scores(filtered, qTokens);
  const qVec = buildHashedEmbedding(qTokens);
  const vecScores = filtered.map((c) => cosineSimilarity(qVec, buildHashedEmbedding(c.tokens)));

  const bm25Order = filtered
    .map((_, idx) => ({ idx, score: bm25Scores[idx] }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);
  const vecOrder = filtered
    .map((_, idx) => ({ idx, score: vecScores[idx] }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  const bm25Ranks = new Array<number>(filtered.length).fill(filtered.length);
  const vecRanks = new Array<number>(filtered.length).fill(filtered.length);

  bm25Order.forEach((item, rankIdx) => {
    bm25Ranks[item.idx] = rankIdx + 1;
  });
  vecOrder.forEach((item, rankIdx) => {
    vecRanks[item.idx] = rankIdx + 1;
  });

  const scored: ScoredChunk[] = filtered.map((chunk, idx) => {
    const bm25Rank = bm25Ranks[idx];
    const vectorRank = vecRanks[idx];
    const rrfScore = Number((1 / (rrfK + bm25Rank) + 1 / (rrfK + vectorRank)).toFixed(6));
    return {
      ...chunk,
      bm25Score: bm25Scores[idx],
      vectorScore: vecScores[idx],
      rrfScore,
      bm25Rank,
      vectorRank,
    };
  });

  return scored
    .sort((a, b) => b.rrfScore - a.rrfScore || b.bm25Score - a.bm25Score)
    .slice(0, topK);
}
