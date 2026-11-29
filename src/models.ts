export interface ModelProfile {
  role: 'reader' | 'synthesizer' | 'judge';
  provider: 'gemini-free' | 'ollama-local';
  modelId: string;
  inputPricePer1MUsd: number;  // Free-tier / local execution ($0 actual, published API rates used for cost extrapolation)
  outputPricePer1MUsd: number;
  publishedInputRatePer1MUsd: number;
  publishedOutputRatePer1MUsd: number;
}

export const MODEL_PROFILES: Record<'reader' | 'synthesizer' | 'judge', ModelProfile> = {
  reader: {
    role: 'reader',
    provider: 'gemini-free',
    modelId: process.env.GEMINI_PRIMARY_MODEL ?? 'gemini-2.5-flash',
    inputPricePer1MUsd: 0,
    outputPricePer1MUsd: 0,
    publishedInputRatePer1MUsd: 0.15,
    publishedOutputRatePer1MUsd: 0.60,
  },
  synthesizer: {
    role: 'synthesizer',
    provider: 'gemini-free',
    modelId: process.env.GEMINI_PRIMARY_MODEL ?? 'gemini-2.5-flash',
    inputPricePer1MUsd: 0,
    outputPricePer1MUsd: 0,
    publishedInputRatePer1MUsd: 0.15,
    publishedOutputRatePer1MUsd: 0.60,
  },
  judge: {
    role: 'judge',
    provider: 'ollama-local',
    modelId: process.env.OLLAMA_JUDGE_MODEL ?? 'qwen3:4b-verifier',
    inputPricePer1MUsd: 0,
    outputPricePer1MUsd: 0,
    publishedInputRatePer1MUsd: 0.075,
    publishedOutputRatePer1MUsd: 0.30,
  },
};

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}
