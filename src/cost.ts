import { MODEL_PROFILES } from './models.js';

export interface RoleCallMetric {
  role: 'reader' | 'synthesizer' | 'judge';
  agentName: string;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  actualCostUsd: number;
  publishedApiEquivalentUsd: number;
}

export interface CostSummary {
  totalCalls: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  totalLatencyMs: number;
  actualCostUsd: number;
  publishedApiEquivalentUsd: number;
  extrapolated10xQueriesUsd: number;
  extrapolated100xQueriesUsd: number;
  byRole: Record<'reader' | 'synthesizer' | 'judge', {
    calls: number;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    latencyMs: number;
    actualCostUsd: number;
    publishedApiEquivalentUsd: number;
  }>;
}

export function buildRoleCallMetric(
  role: 'reader' | 'synthesizer' | 'judge',
  agentName: string,
  inputTokens: number,
  outputTokens: number,
  latencyMs: number,
): RoleCallMetric {
  const profile = MODEL_PROFILES[role];
  const totalTokens = inputTokens + outputTokens;
  const actualCostUsd =
    (inputTokens / 1_000_000) * profile.inputPricePer1MUsd +
    (outputTokens / 1_000_000) * profile.outputPricePer1MUsd;
  const publishedApiEquivalentUsd = Number(
    (
      (inputTokens / 1_000_000) * profile.publishedInputRatePer1MUsd +
      (outputTokens / 1_000_000) * profile.publishedOutputRatePer1MUsd
    ).toFixed(6),
  );

  return {
    role,
    agentName,
    modelId: profile.modelId,
    inputTokens,
    outputTokens,
    totalTokens,
    latencyMs,
    actualCostUsd,
    publishedApiEquivalentUsd,
  };
}

export function summarizeCosts(metrics: RoleCallMetric[], queryCount = 1): CostSummary {
  const byRole: CostSummary['byRole'] = {
    reader: { calls: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, latencyMs: 0, actualCostUsd: 0, publishedApiEquivalentUsd: 0 },
    synthesizer: { calls: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, latencyMs: 0, actualCostUsd: 0, publishedApiEquivalentUsd: 0 },
    judge: { calls: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, latencyMs: 0, actualCostUsd: 0, publishedApiEquivalentUsd: 0 },
  };

  for (const m of metrics) {
    const bucket = byRole[m.role];
    bucket.calls += 1;
    bucket.inputTokens += m.inputTokens;
    bucket.outputTokens += m.outputTokens;
    bucket.totalTokens += m.totalTokens;
    bucket.latencyMs += m.latencyMs;
    bucket.actualCostUsd = Number((bucket.actualCostUsd + m.actualCostUsd).toFixed(6));
    bucket.publishedApiEquivalentUsd = Number((bucket.publishedApiEquivalentUsd + m.publishedApiEquivalentUsd).toFixed(6));
  }

  const totalInputTokens = metrics.reduce((acc, m) => acc + m.inputTokens, 0);
  const totalOutputTokens = metrics.reduce((acc, m) => acc + m.outputTokens, 0);
  const totalTokens = totalInputTokens + totalOutputTokens;
  const totalLatencyMs = metrics.reduce((acc, m) => acc + m.latencyMs, 0);
  const actualCostUsd = Number(metrics.reduce((acc, m) => acc + m.actualCostUsd, 0).toFixed(6));
  const publishedApiEquivalentUsd = Number(
    metrics.reduce((acc, m) => acc + m.publishedApiEquivalentUsd, 0).toFixed(6),
  );
  const perQueryPublished = queryCount > 0 ? publishedApiEquivalentUsd / queryCount : publishedApiEquivalentUsd;

  return {
    totalCalls: metrics.length,
    totalInputTokens,
    totalOutputTokens,
    totalTokens,
    totalLatencyMs,
    actualCostUsd,
    publishedApiEquivalentUsd,
    extrapolated10xQueriesUsd: Number((perQueryPublished * 10).toFixed(6)),
    extrapolated100xQueriesUsd: Number((perQueryPublished * 100).toFixed(6)),
    byRole,
  };
}
