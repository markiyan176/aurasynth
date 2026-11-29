import fs from 'node:fs';
import path from 'node:path';
import { sha256Prefix } from './hybrid.js';

export interface CitationCandidate {
  file: string;
  startLine: number;
  endLine: number;
  sha256?: string;
}

export interface VerifiedCitation {
  file: string;
  startLine: number;
  endLine: number;
  sha256: string;
  verified: boolean;
  reason?: string;
}

export function verifyCitations(
  citations: CitationCandidate[],
  corpusDir: string,
): {
  results: VerifiedCitation[];
  precision: number;
  allVerified: boolean;
} {
  const root = path.resolve(corpusDir);
  const results: VerifiedCitation[] = citations.map((c) => {
    const candidatePath = path.resolve(root, c.file);
    if (!candidatePath.startsWith(root + path.sep)) {
      return {
        file: c.file,
        startLine: c.startLine,
        endLine: c.endLine,
        sha256: c.sha256 ?? '',
        verified: false,
        reason: 'PATH_TRAVERSAL_BLOCKED',
      };
    }
    if (!fs.existsSync(candidatePath) || !fs.statSync(candidatePath).isFile()) {
      return {
        file: c.file,
        startLine: c.startLine,
        endLine: c.endLine,
        sha256: c.sha256 ?? '',
        verified: false,
        reason: 'FILE_NOT_FOUND',
      };
    }

    const lines = fs.readFileSync(candidatePath, 'utf8').replace(/\r\n/g, '\n').split('\n');
    if (
      !Number.isInteger(c.startLine) ||
      !Number.isInteger(c.endLine) ||
      c.startLine < 1 ||
      c.endLine < c.startLine ||
      c.endLine > lines.length
    ) {
      return {
        file: c.file,
        startLine: c.startLine,
        endLine: c.endLine,
        sha256: c.sha256 ?? '',
        verified: false,
        reason: 'LINE_OUT_OF_RANGE',
      };
    }

    const slice = lines.slice(c.startLine - 1, c.endLine).join('\n');
    const actualHash = sha256Prefix(slice);
    if (c.sha256 && c.sha256 !== actualHash) {
      return {
        file: c.file,
        startLine: c.startLine,
        endLine: c.endLine,
        sha256: actualHash,
        verified: false,
        reason: 'HASH_MISMATCH',
      };
    }

    return {
      file: c.file,
      startLine: c.startLine,
      endLine: c.endLine,
      sha256: actualHash,
      verified: true,
    };
  });

  const verifiedCount = results.filter((r) => r.verified).length;
  const precision = results.length > 0 ? Number((verifiedCount / results.length).toFixed(4)) : 0;

  return {
    results,
    precision,
    allVerified: results.length > 0 && verifiedCount === results.length,
  };
}
