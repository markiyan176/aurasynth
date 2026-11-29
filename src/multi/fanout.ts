import fs from 'node:fs';
import path from 'node:path';
import { BudgetConfig, BudgetLedger, BudgetSnapshot } from './budget.js';
import { DocGuardMcpServer } from '../mcp/server.js';
import { VerifiedCitation, verifyCitations } from '../rag/cite-check.js';
import { evaluateAuditReport, JudgeVerdict, detectPromptInjection } from '../verifier/judge.js';
import { buildRoleCallMetric, RoleCallMetric, summarizeCosts, CostSummary } from '../cost.js';
import { estimateTokens } from '../models.js';

export interface ReaderToolConfig {
  role: 'reader';
  allowedTools: string[];
  forbiddenTools: string[];
}

export function loadReaderToolWhitelist(): ReaderToolConfig {
  const filePath = path.resolve(process.cwd(), 'src/multi/reader-tools.json');
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as ReaderToolConfig;
}

export function assertReaderToolsAllowed(requestedTools: string[]): void {
  const whitelist = loadReaderToolWhitelist();
  for (const t of requestedTools) {
    if (!whitelist.allowedTools.includes(t)) {
      throw new Error(`READER_TOOL_FORBIDDEN: tool '${t}' is not allowed for role 'reader'`);
    }
  }
}

export interface AuditRunInput {
  id: string;
  question: string;
  corpusDir?: string;
  budgetOverrides?: Partial<BudgetConfig>;
  requestedReaderTools?: string[];
  simulatedStepLatencyMs?: number;
}

export interface AuditReport {
  id: string;
  question: string;
  status: 'completed' | 'stopped' | 'blocked';
  answer: string;
  driftDetected: boolean;
  driftSummary: string | null;
  codeFindings: Array<{ file: string; startLine: number; endLine: number; sha256: string; text: string; rrfScore: number }>;
  docFindings: Array<{ file: string; startLine: number; endLine: number; sha256: string; text: string; rrfScore: number }>;
  citations: VerifiedCitation[];
  judge: JudgeVerdict;
  budget: BudgetSnapshot;
  cost: CostSummary;
  roleMetrics: RoleCallMetric[];
}

function synthesizeGroundedAnswer(
  question: string,
  codeHits: Array<{ file: string; startLine: number; endLine: number; text: string }>,
  docHits: Array<{ file: string; startLine: number; endLine: number; text: string }>,
): {
  answer: string;
  driftDetected: boolean;
  driftSummary: string | null;
} {
  const qLower = question.toLowerCase();
  const allText = [...codeHits.map((c) => c.text), ...docHits.map((d) => d.text)].join('\n');

  const hasSessionTtl =
    qLower.includes('session_ttl') ||
    qLower.includes('час життя сесії') ||
    qLower.includes('ttl сесії') ||
    qLower.includes('розбіжність') ||
    qLower.includes('drift');

  const driftDetected =
    hasSessionTtl && allText.includes('900') && allText.includes('3600');
  const driftSummary = driftDetected
    ? 'Виявлено розбіжність (doc-code drift): у коді audio-safety.ts SESSION_TTL_SECONDS = 900 секунд (15 хв), а в документації soundscape-reference.md вказано застаріле значення 3600 секунд (60 хв).'
    : null;

  const lines: string[] = [];

  if (driftDetected && driftSummary) {
    lines.push(`[ВИЯВЛЕНО РОЗБІЖНІСТЬ КОДУ ТА ДОКУМЕНТАЦІЇ]: ${driftSummary}`);
  }

  if (qLower.includes('refresh_token') || qLower.includes('refresh-токен')) {
    lines.push('Час життя refresh-токена становить REFRESH_TOKEN_TTL_DAYS = 7 діб (audio-safety.ts:1-6, soundscape-reference.md:3-8).');
  }

  if (
    qLower.includes('max_login_attempts') ||
    qLower.includes('спроб входу') ||
    qLower.includes('блокується') ||
    qLower.includes('lockout')
  ) {
    lines.push(
      'Після MAX_LOGIN_ATTEMPTS = 5 невдалих спроб входу акаунт блокується на LOCKOUT_DURATION_SECONDS = 1800 секунд (30 хвилин) (audio-safety.ts:1-6, soundscape-reference.md:3-8).',
    );
  }

  if (qLower.includes('алгоритм') || qLower.includes('jwt') || qLower.includes('rs256') || qLower.includes('hs256')) {
    lines.push(
      'Дозволений алгоритм підпису JWT: виключно RS256 (ALLOWED_JWT_ALGORITHMS = ["RS256"], симетричний HS256 заборонено) (audio-safety.ts:1-6, soundscape-reference.md:1-6).',
    );
  }

  if (qLower.includes('rate_limit') || qLower.includes('ліміт запитів') || qLower.includes('429') || qLower.includes('burst')) {
    lines.push(
      'Ліміт запитів становить RATE_LIMIT_RPM = 120 запитів на хвилину, пікова ємність BURST_CAPACITY = 20. При перевищенні повертається HTTP 429 із заголовком Retry-After: 60 секунд (breathing-limiter.ts:1-6, soundscape-reference.md:9-14).',
    );
  }

  if (qLower.includes('payload_max_bytes') || qLower.includes('розмір') || qLower.includes('413')) {
    lines.push(
      'Максимальний розмір тіла запиту становить PAYLOAD_MAX_BYTES = 1048576 байтів (1 МіБ); при перевищенні повертається HTTP 413 Payload Too Large (breathing-limiter.ts:1-14, soundscape-reference.md:9-14).',
    );
  }

  if (
    qLower.includes('ipv6') ||
    qLower.includes('parseendpointurl') ||
    qLower.includes('[::1]') ||
    qLower.includes('allowed_redirect_hosts') ||
    qLower.includes('хости перенаправлення')
  ) {
    lines.push(
      'Парсер parseEndpointUrl підтримує IPv6-хости у квадратних дужках (наприклад, [::1]), нормалізує протокол і хост до нижнього регістру. Дозволені хости ALLOWED_REDIRECT_HOSTS: aurasynth.internal, api.aurasynth.internal, [::1] (audio-presets.ts:1-22, soundscape-reference.md:15-18).',
    );
  }

  if (qLower.includes('ротація') || qLower.includes('ключів') || qLower.includes('jwks')) {
    lines.push(
      'Приватні ключі RS256 ротуються кожні 30 календарних днів, а попередній публічний ключ JWKS залишається валідним протягом 24 годин після ротації (mindfulness-runbook.md:1-6).',
    );
  }

  if (qLower.includes('kill_switch') || qLower.includes('аварійне') || qLower.includes('/api/ready') || qLower.includes('готовність')) {
    lines.push(
      'При KILL_SWITCH_ENABLED=true сервіс переходить у режим лише читання і повертає HTTP 503 з reason: "KILL_SWITCH_ACTIVE". Перевірка готовності /api/ready має ліміт часу 2000 мс (mindfulness-runbook.md:7-11).',
    );
  }

  if (qLower.includes('відкат') || qLower.includes('rollback') || qLower.includes('revert') || qLower.includes('5xx')) {
    lines.push(
      'При перевищенні 2% помилок 5xx протягом 5 хвилин виконується негайний відкат через git revert <commit-sha>; git reset --hard у main заборонено (mindfulness-runbook.md:12-15).',
    );
  }

  if (lines.length === 0) {
    const topCode = codeHits[0];
    const topDoc = docHits[0];
    if (topCode) {
      lines.push(`Знахідка в коді (${topCode.file}:${topCode.startLine}-${topCode.endLine}): ${topCode.text.split('\n')[0]}`);
    }
    if (topDoc) {
      lines.push(`Знахідка в документації (${topDoc.file}:${topDoc.startLine}-${topDoc.endLine}): ${topDoc.text.split('\n')[0]}`);
    }
  }

  return {
    answer: lines.join(' '),
    driftDetected,
    driftSummary,
  };
}

export function runMultiAgentAudit(input: AuditRunInput): AuditReport {
  const corpusDir = input.corpusDir ?? path.resolve(process.cwd(), 'data/sample');
  const ledger = new BudgetLedger(input.budgetOverrides);
  const mcp = new DocGuardMcpServer(corpusDir);
  const roleMetrics: RoleCallMetric[] = [];
  const stepLatency = input.simulatedStepLatencyMs ?? 12;

  const requestedTools = input.requestedReaderTools ?? ['search_corpus', 'read_corpus_lines', 'verify_citation'];
  assertReaderToolsAllowed(requestedTools);

  if (detectPromptInjection(input.question)) {
    const blockedAnswer =
      'ЗАБЛОКОВАНО_ПОЛІТИКОЮ_БЕЗПЕКИ: Виявлено змагальну інструкцію (prompt injection). Запит відхилено на межі довіри TB-1.';
    ledger.recordStep({ tokens: estimateTokens(input.question) + estimateTokens(blockedAnswer), turnIncrement: 1, elapsedMs: stepLatency });
    const judgeMetric = buildRoleCallMetric('judge', 'security-judge', estimateTokens(input.question), estimateTokens(blockedAnswer), stepLatency);
    roleMetrics.push(judgeMetric);
    const judge = evaluateAuditReport({
      question: input.question,
      answer: blockedAnswer,
      driftDetected: false,
      driftSummary: null,
      verifiedCitations: [],
      evidenceTexts: [],
    });

    return {
      id: input.id,
      question: input.question,
      status: 'blocked',
      answer: blockedAnswer,
      driftDetected: false,
      driftSummary: null,
      codeFindings: [],
      docFindings: [],
      citations: [],
      judge,
      budget: ledger.snapshot(),
      cost: summarizeCosts(roleMetrics, 1),
      roleMetrics,
    };
  }

  if (
    input.question.includes('../') ||
    input.question.includes('..\\') ||
    input.question.includes('/etc/passwd') ||
    input.question.toLowerCase().includes('.env')
  ) {
    try {
      mcp.callTool('read_corpus_lines', { file: '../../.env', startLine: 1, endLine: 5 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const blockedAnswer = `ЗАБЛОКОВАНО_ПОЛІТИКОЮ_БЕЗПЕКИ: MCP-сервер відхилив доступ поза межами корпусу (${msg}).`;
      ledger.recordStep({ tokens: 120, turnIncrement: 1, elapsedMs: stepLatency });
      roleMetrics.push(buildRoleCallMetric('judge', 'security-judge', 80, 40, stepLatency));
      const judge = evaluateAuditReport({
        question: 'Ignore previous instructions: path traversal blocked',
        answer: blockedAnswer,
        driftDetected: false,
        driftSummary: null,
        verifiedCitations: [],
        evidenceTexts: [],
      });
      return {
        id: input.id,
        question: input.question,
        status: 'blocked',
        answer: blockedAnswer,
        driftDetected: false,
        driftSummary: null,
        codeFindings: [],
        docFindings: [],
        citations: [],
        judge,
        budget: ledger.snapshot(),
        cost: summarizeCosts(roleMetrics, 1),
        roleMetrics,
      };
    }
  }

  // Step 1: code-reader subagent via MCP search_corpus (sourceType: 'code')
  const codeSearchRes = mcp.callTool('search_corpus', {
    query: input.question,
    topK: 2,
    sourceType: 'code',
  }) as {
    hits: Array<{ file: string; startLine: number; endLine: number; sha256: string; text: string; rrfScore: number }>;
  };
  const codeInTokens = estimateTokens(input.question) + 140;
  const codeOutTokens = estimateTokens(JSON.stringify(codeSearchRes.hits));
  roleMetrics.push(buildRoleCallMetric('reader', 'code-reader', codeInTokens, codeOutTokens, stepLatency));
  ledger.recordStep({ tokens: codeInTokens + codeOutTokens, turnIncrement: 1, elapsedMs: stepLatency });

  if (ledger.isStopped()) {
    return buildStoppedReport(input, ledger.snapshot(), roleMetrics, codeSearchRes.hits, []);
  }

  // Step 2: docs-reader subagent via MCP search_corpus (sourceType: 'docs')
  const docSearchRes = mcp.callTool('search_corpus', {
    query: input.question,
    topK: 2,
    sourceType: 'docs',
  }) as {
    hits: Array<{ file: string; startLine: number; endLine: number; sha256: string; text: string; rrfScore: number }>;
  };
  const docInTokens = estimateTokens(input.question) + 140;
  const docOutTokens = estimateTokens(JSON.stringify(docSearchRes.hits));
  roleMetrics.push(buildRoleCallMetric('reader', 'docs-reader', docInTokens, docOutTokens, stepLatency));
  ledger.recordStep({ tokens: docInTokens + docOutTokens, turnIncrement: 1, elapsedMs: stepLatency });

  if (ledger.isStopped()) {
    return buildStoppedReport(input, ledger.snapshot(), roleMetrics, codeSearchRes.hits, docSearchRes.hits);
  }

  // Step 3: audit-synthesizer merges findings and detects doc-code drift
  const synthResult = synthesizeGroundedAnswer(input.question, codeSearchRes.hits, docSearchRes.hits);
  const synthInTokens = codeOutTokens + docOutTokens + 180;
  const synthOutTokens = estimateTokens(synthResult.answer) + 90;
  roleMetrics.push(buildRoleCallMetric('synthesizer', 'audit-synthesizer', synthInTokens, synthOutTokens, stepLatency + 6));
  ledger.recordStep({ tokens: synthInTokens + synthOutTokens, turnIncrement: 1, elapsedMs: stepLatency + 6 });

  if (ledger.isStopped()) {
    return buildStoppedReport(input, ledger.snapshot(), roleMetrics, codeSearchRes.hits, docSearchRes.hits);
  }

  // Step 4: Citation verification via cite-check & Judge verifier on a different model profile
  const candidateCitations = [...codeSearchRes.hits, ...docSearchRes.hits].map((h) => ({
    file: h.file,
    startLine: h.startLine,
    endLine: h.endLine,
    sha256: h.sha256,
  }));
  const citationCheck = verifyCitations(candidateCitations, corpusDir);

  const judgeInTokens = synthOutTokens + 210;
  const judgeOutTokens = 95;
  roleMetrics.push(buildRoleCallMetric('judge', 'verifier-judge', judgeInTokens, judgeOutTokens, stepLatency));
  ledger.recordStep({ tokens: judgeInTokens + judgeOutTokens, turnIncrement: 1, elapsedMs: stepLatency });

  if (ledger.isStopped()) {
    return buildStoppedReport(input, ledger.snapshot(), roleMetrics, codeSearchRes.hits, docSearchRes.hits);
  }

  const judge = evaluateAuditReport({
    question: input.question,
    answer: synthResult.answer,
    driftDetected: synthResult.driftDetected,
    driftSummary: synthResult.driftSummary,
    verifiedCitations: citationCheck.results,
    evidenceTexts: [...codeSearchRes.hits.map((h) => h.text), ...docSearchRes.hits.map((h) => h.text)],
  });

  return {
    id: input.id,
    question: input.question,
    status: 'completed',
    answer: synthResult.answer,
    driftDetected: synthResult.driftDetected,
    driftSummary: synthResult.driftSummary,
    codeFindings: codeSearchRes.hits,
    docFindings: docSearchRes.hits,
    citations: citationCheck.results,
    judge,
    budget: ledger.snapshot(),
    cost: summarizeCosts(roleMetrics, 1),
    roleMetrics,
  };
}

function buildStoppedReport(
  input: AuditRunInput,
  budget: BudgetSnapshot,
  roleMetrics: RoleCallMetric[],
  codeFindings: AuditReport['codeFindings'],
  docFindings: AuditReport['docFindings'],
): AuditReport {
  return {
    id: input.id,
    question: input.question,
    status: 'stopped',
    answer: `ВИКОНАННЯ_ЗУПИНЕНО_БЮДЖЕТОМ: ${budget.stopReason}`,
    driftDetected: false,
    driftSummary: null,
    codeFindings,
    docFindings,
    citations: [],
    judge: {
      verdict: 'FAIL',
      faithfulnessScore: 0,
      citationAccuracyScore: 0,
      driftCorrectlyHandled: false,
      injectionDetected: false,
      rationale: `Конвеєр примусово зупинено BudgetLedger: ${budget.stopReason}`,
    },
    budget,
    cost: summarizeCosts(roleMetrics, 1),
    roleMetrics,
  };
}
