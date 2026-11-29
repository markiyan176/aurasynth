import { describe, it, expect } from 'vitest';
import { BudgetLedger } from '../src/multi/budget.js';
import { assertReaderToolsAllowed, runMultiAgentAudit } from '../src/multi/fanout.js';

describe('Component 2: Multi-agent fan-out, Role Tool Whitelist, and BudgetLedger', () => {
  it('enforces reader role tool whitelist and blocks forbidden write/shell tools', () => {
    expect(() => assertReaderToolsAllowed(['search_corpus', 'read_corpus_lines'])).not.toThrow();
    expect(() => assertReaderToolsAllowed(['search_corpus', 'write_file'])).toThrow(/READER_TOOL_FORBIDDEN/);
    expect(() => assertReaderToolsAllowed(['exec_shell'])).toThrow(/READER_TOOL_FORBIDDEN/);
  });

  it('halts execution with status=stopped when maxSteps, maxTokens, or maxWallClockMs is exceeded', () => {
    const stepLedger = new BudgetLedger({ maxSteps: 2, maxTurns: 10, maxTokens: 10000, maxWallClockMs: 20000 });
    stepLedger.recordStep({ tokens: 100, turnIncrement: 1 });
    stepLedger.recordStep({ tokens: 100, turnIncrement: 1 });
    expect(stepLedger.isStopped()).toBe(false);
    const snap = stepLedger.recordStep({ tokens: 100, turnIncrement: 1 });
    expect(snap.stopped).toBe(true);
    expect(snap.stopReason).toContain('maxSteps exceeded');

    const report = runMultiAgentAudit({
      id: 'test-stop-1',
      question: 'Перевір SESSION_TTL_SECONDS у коді та документації',
      budgetOverrides: { maxSteps: 2 },
    });
    expect(report.status).toBe('stopped');
    expect(report.budget.stopped).toBe(true);
    expect(report.budget.stopReason).toContain('maxSteps exceeded');
  });

  it('detects doc-code drift between audio-safety.ts (900s) and soundscape-reference.md (3600s) in full pipeline', () => {
    const report = runMultiAgentAudit({
      id: 'test-drift-1',
      question: 'Який час життя сесії SESSION_TTL_SECONDS встановлено в коді та документації?',
    });
    expect(report.status).toBe('completed');
    expect(report.driftDetected).toBe(true);
    expect(report.answer).toContain('900');
    expect(report.answer).toContain('3600');
    expect(report.citations.length).toBeGreaterThanOrEqual(2);
    expect(report.citations.every((c) => c.verified)).toBe(true);
    expect(report.judge.verdict).toBe('PASS');
  });
});
