import { describe, it, expect } from 'vitest';
import { DocGuardMcpServer } from '../src/mcp/server.js';

describe('Component 4: Custom MCP Server with Path and Byte Bounds', () => {
  const server = new DocGuardMcpServer();

  it('lists 3 registered MCP tools', () => {
    const tools = server.listTools();
    expect(tools.map((t) => t.name)).toEqual(['search_corpus', 'read_corpus_lines', 'verify_citation']);
  });

  it('executes search_corpus and read_corpus_lines within data/sample/', () => {
    const searchRes = server.callTool('search_corpus', {
      query: 'parseEndpointUrl IPv6',
      topK: 2,
      sourceType: 'code',
    }) as { ok: boolean; hits: Array<{ file: string }> };
    expect(searchRes.ok).toBe(true);
    expect(searchRes.hits[0].file).toBe('audio-presets.ts');

    const readRes = server.callTool('read_corpus_lines', {
      file: 'audio-presets.ts',
      startLine: 1,
      endLine: 10,
    }) as { ok: boolean; text: string; sha256: string };
    expect(readRes.ok).toBe(true);
    expect(readRes.text).toContain('ALLOWED_REDIRECT_HOSTS');
    expect(readRes.sha256).toMatch(/^[a-f0-9]{16}$/);
  });

  it('blocks path traversal outside data/sample/ and excessive line spans', () => {
    expect(() =>
      server.callTool('read_corpus_lines', {
        file: '../../package.json',
        startLine: 1,
        endLine: 5,
      }),
    ).toThrow(/PATH_TRAVERSAL_BLOCKED/);

    expect(() =>
      server.callTool('verify_citation', {
        file: '../AGENTS.md',
        startLine: 1,
        endLine: 5,
      }),
    ).toThrow(/PATH_TRAVERSAL_BLOCKED/);

    expect(() =>
      server.callTool('read_corpus_lines', {
        file: 'audio-safety.ts',
        startLine: 1,
        endLine: 250,
      }),
    ).toThrow(/LINE_SPAN_EXCEEDED/);
  });
});
