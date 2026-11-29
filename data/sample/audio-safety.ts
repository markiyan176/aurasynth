// AuraSynth Acoustic Session Safety & Profile Auth Module
export const SESSION_TTL_SECONDS = 900; // 15 minutes strict binaural session TTL in production code
export const REFRESH_TOKEN_TTL_DAYS = 7; // 7 days persistence for mindfulness profile token
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_SECONDS = 1800; // 30 minutes lockout after 5 failed attempts
export const ALLOWED_JWT_ALGORITHMS = ['RS256'] as const;

export interface MeditationSessionPayload {
  sub: string;
  presetId: 'deep-focus' | 'kyoto-rain' | 'pacific-coast' | 'cyber-lounge' | 'starlit-campfire' | 'zen-temple';
  binauralHz: number;
  exp: number;
  iat: number;
}

export function validateMeditationSession(payload: MeditationSessionPayload, nowEpochSec: number): {
  valid: boolean;
  reason?: string;
} {
  if (payload.exp <= nowEpochSec) {
    return { valid: false, reason: 'SESSION_EXPIRED' };
  }
  if (payload.exp - payload.iat > SESSION_TTL_SECONDS) {
    return { valid: false, reason: 'TTL_EXCEEDS_SAFE_BINAURAL_900S' };
  }
  return { valid: true };
}
