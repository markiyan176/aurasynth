// AuraSynth Breathing Cadence Protocols & Session Telemetry Rate Limiter
export const BREATHING_CADENCES = {
  box: '4-4-4-4 (Inhale 4s, Hold 4s, Exhale 4s, Hold 4s)',
  relax_478: '4-7-8 (Inhale 4s, Hold 7s, Exhale 8s)',
  coherence: '5-5 (Inhale 5s, Exhale 5s)',
  energize: '2-1-2-1 (Inhale 2s, Hold 1s, Exhale 2s, Rest 1s)',
} as const;

export const RATE_LIMIT_RPM = 120; // 120 requests per minute per meditation workspace client
export const BURST_CAPACITY = 20;
export const RETRY_AFTER_SECONDS = 60;
export const PAYLOAD_MAX_BYTES = 1048576; // 1 MiB strict limit for ZenNotes sync payload

export function checkTelemetryRate(requestsInWindow: number, payloadBytes: number) {
  if (payloadBytes > PAYLOAD_MAX_BYTES) {
    return { allowed: false, statusCode: 413 as const, retryAfterSeconds: 0 };
  }
  if (requestsInWindow >= RATE_LIMIT_RPM) {
    return { allowed: false, statusCode: 429 as const, retryAfterSeconds: RETRY_AFTER_SECONDS };
  }
  return { allowed: true, statusCode: 200 as const, retryAfterSeconds: 0 };
}
