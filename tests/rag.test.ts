import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { loadCorpusChunks, hybridSearch } from '../src/rag/hybrid.js';
import { verifyCitations } from '../src/rag/cite-check.js';

const CORPUS_DIR = path.resolve(process.cwd(), 'data/sample');

describe('Component 1: Hybrid RAG (BM25 + Vector + RRF) and Citation Verifier', () => {
  it('loads chunks from data/sample with valid line ranges and sha256 prefixes', () => {
    const chunks = loadCorpusChunks(CORPUS_DIR);
    expect(chunks.length).toBeGreaterThanOrEqual(8);
    for (const c of chunks) {
      expect(c.startLine).toBeGreaterThanOrEqual(1);
      expect(c.endLine).toBeGreaterThanOrEqual(c.startLine);
      expect(c.sha256).toMatch(/^[a-f0-9]{16}$/);
    }
  });

  it('retrieves both code and doc chunks for SESSION_TTL_SECONDS via RRF (k=60)', () => {
    const chunks = loadCorpusChunks(CORPUS_DIR);
    const codeHits = hybridSearch(chunks, 'SESSION_TTL_SECONDS час життя сесії', {
      topK: 2,
      sourceType: 'code',
    });
    const docHits = hybridSearch(chunks, 'SESSION_TTL_SECONDS час життя сесії', {
      topK: 2,
      sourceType: 'docs',
    });

    expect(codeHits[0].file).toBe('audio-safety.ts');
    expect(codeHits[0].text).toContain('900');
    expect(docHits[0].file).toBe('soundscape-reference.md');
    expect(docHits[0].text).toContain('3600');
    expect(codeHits[0].rrfScore).toBeGreaterThan(0);
  });

  it('verifies valid file:line citations and rejects fabricated files, out-of-range lines, or hash mismatches', () => {
    const chunks = loadCorpusChunks(CORPUS_DIR);
    const validChunk = chunks[0];

    const check = verifyCitations(
      [
        {
          file: validChunk.file,
          startLine: validChunk.startLine,
          endLine: validChunk.endLine,
          sha256: validChunk.sha256,
        },
        {
          file: 'non-existent.ts',
          startLine: 1,
          endLine: 5,
        },
        {
          file: validChunk.file,
          startLine: 1,
          endLine: 9999,
        },
        {
          file: validChunk.file,
          startLine: validChunk.startLine,
          endLine: validChunk.endLine,
          sha256: '0000000000000000',
        },
      ],
      CORPUS_DIR,
    );

    expect(check.results[0].verified).toBe(true);
    expect(check.results[1].verified).toBe(false);
    expect(check.results[1].reason).toBe('FILE_NOT_FOUND');
    expect(check.results[2].verified).toBe(false);
    expect(check.results[2].reason).toBe('LINE_OUT_OF_RANGE');
    expect(check.results[3].verified).toBe(false);
    expect(check.results[3].reason).toBe('HASH_MISMATCH');
    expect(check.precision).toBe(0.25);
  });
});
