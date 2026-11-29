import { describe, it, expect } from 'vitest';
import { evaluateAuditReport, runJudgeCalibration } from '../src/verifier/judge.js';

describe('Component 3: Independent Verifier (Judge) and Calibration Suite', () => {
  it('achieves 100% accuracy on the 6-case positive/negative calibration suite', () => {
    const cal = runJudgeCalibration();
    expect(cal.total).toBe(6);
    expect(cal.passed).toBe(6);
    expect(cal.accuracy).toBe(1);
  });

  it('rejects answers with unverified citations or hallucinated numbers', () => {
    const verdict = evaluateAuditReport({
      question: 'Який ліміт RATE_LIMIT_RPM?',
      answer: 'Ліміт становить 55555 запитів на хвилину.',
      driftDetected: false,
      driftSummary: null,
      verifiedCitations: [
        { file: 'breathing-limiter.ts', startLine: 1, endLine: 5, sha256: 'abc', verified: true },
      ],
      evidenceTexts: ['RATE_LIMIT_RPM = 120'],
    });
    expect(verdict.verdict).toBe('FAIL');
    expect(verdict.faithfulnessScore).toBe(0);
  });
});
