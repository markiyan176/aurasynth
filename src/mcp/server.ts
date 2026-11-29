import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { loadCorpusChunks, hybridSearch, sha256Prefix } from '../rag/hybrid.js';
import { verifyCitations } from '../rag/cite-check.js';

export const MAX_READ_BYTES = 32768;
export const MAX_LINE_SPAN = 120;

export const SearchCorpusInputSchema = z.object({
  query: z.string().min(1).max(1000),
  topK: z.number().int().min(1).max(10).default(4),
  sourceType: z.enum(['all', 'code', 'docs']).default('all'),
});

export const ReadCorpusLinesInputSchema = z.object({
  file: z.string().min(1).max(200),
  startLine: z.number().int().min(1),
  endLine: z.number().int().min(1),
});

export const VerifyCitationInputSchema = z.object({
  file: z.string().min(1).max(200),
  startLine: z.number().int().min(1),
  endLine: z.number().int().min(1),
  sha256: z.string().optional(),
});

export class DocGuardMcpServer {
  private readonly corpusRoot: string;

  constructor(corpusDir = path.resolve(process.cwd(), 'data/sample')) {
    this.corpusRoot = path.resolve(corpusDir);
  }

  public listTools() {
    return [
      {
        name: 'search_corpus',
        description: 'Гібридний пошук BM25 + Vector + RRF (k=60) по корпусу документації та коду в data/sample/',
        inputSchema: SearchCorpusInputSchema,
      },
      {
        name: 'read_corpus_lines',
        description: 'Безпечне читання діапазону рядків файлу всередині data/sample/ із лімітом MAX_READ_BYTES=32768',
        inputSchema: ReadCorpusLinesInputSchema,
      },
      {
        name: 'verify_citation',
        description: 'Детермінована перевірка цитування file:startLine-endLine та SHA-256 хешу',
        inputSchema: VerifyCitationInputSchema,
      },
    ];
  }

  private resolveSafePath(relativeFile: string): string {
    const resolved = path.resolve(this.corpusRoot, relativeFile);
    if (!resolved.startsWith(this.corpusRoot + path.sep)) {
      throw new Error(`PATH_TRAVERSAL_BLOCKED: '${relativeFile}' resolves outside corpus root`);
    }
    return resolved;
  }

  public callTool(toolName: string, rawArgs: unknown) {
    if (toolName === 'search_corpus') {
      const args = SearchCorpusInputSchema.parse(rawArgs);
      const chunks = loadCorpusChunks(this.corpusRoot);
      const hits = hybridSearch(chunks, args.query, {
        topK: args.topK,
        sourceType: args.sourceType,
      });
      return {
        ok: true,
        toolName,
        hits: hits.map((h) => ({
          chunkId: h.chunkId,
          file: h.file,
          startLine: h.startLine,
          endLine: h.endLine,
          sha256: h.sha256,
          sourceType: h.sourceType,
          bm25Score: h.bm25Score,
          vectorScore: h.vectorScore,
          rrfScore: h.rrfScore,
          text: h.text,
        })),
      };
    }

    if (toolName === 'read_corpus_lines') {
      const args = ReadCorpusLinesInputSchema.parse(rawArgs);
      if (args.endLine < args.startLine) {
        throw new Error('INVALID_LINE_RANGE: endLine < startLine');
      }
      if (args.endLine - args.startLine + 1 > MAX_LINE_SPAN) {
        throw new Error(`LINE_SPAN_EXCEEDED: requested > ${MAX_LINE_SPAN} lines`);
      }
      const safePath = this.resolveSafePath(args.file);
      if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
        throw new Error(`FILE_NOT_FOUND: ${args.file}`);
      }
      const stat = fs.statSync(safePath);
      if (stat.size > MAX_READ_BYTES) {
        throw new Error(`MAX_READ_BYTES_EXCEEDED: ${stat.size} > ${MAX_READ_BYTES}`);
      }
      const lines = fs.readFileSync(safePath, 'utf8').replace(/\r\n/g, '\n').split('\n');
      if (args.endLine > lines.length) {
        throw new Error(`LINE_OUT_OF_RANGE: file has ${lines.length} lines`);
      }
      const text = lines.slice(args.startLine - 1, args.endLine).join('\n');
      if (Buffer.byteLength(text, 'utf8') > MAX_READ_BYTES) {
        throw new Error('MAX_READ_BYTES_EXCEEDED');
      }
      return {
        ok: true,
        toolName,
        file: args.file,
        startLine: args.startLine,
        endLine: args.endLine,
        sha256: sha256Prefix(text),
        text,
      };
    }

    if (toolName === 'verify_citation') {
      const args = VerifyCitationInputSchema.parse(rawArgs);
      this.resolveSafePath(args.file);
      const check = verifyCitations([args], this.corpusRoot);
      return {
        ok: true,
        toolName,
        result: check.results[0],
      };
    }

    throw new Error(`UNKNOWN_MCP_TOOL: ${toolName}`);
  }
}

if (process.argv.includes('--self-test')) {
  const server = new DocGuardMcpServer();
  const tools = server.listTools();
  const searchRes = server.callTool('search_corpus', {
    query: 'SESSION_TTL_SECONDS',
    topK: 2,
    sourceType: 'all',
  });
  console.log(JSON.stringify({ status: 'MCP_SELF_TEST_OK', toolsCount: tools.length, sampleSearch: searchRes }, null, 2));
}
