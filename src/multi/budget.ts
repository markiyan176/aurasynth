export interface BudgetConfig {
  maxSteps: number;
  maxTurns: number;
  maxTokens: number;
  maxWallClockMs: number;
}

export interface BudgetSnapshot {
  stepsUsed: number;
  turnsUsed: number;
  tokensUsed: number;
  wallClockMs: number;
  stopped: boolean;
  stopReason: string | null;
  limits: BudgetConfig;
}

export const DEFAULT_BUDGET: BudgetConfig = {
  maxSteps: Number(process.env.DOCGUARD_MAX_STEPS ?? 10),
  maxTurns: Number(process.env.DOCGUARD_MAX_TURNS ?? 6),
  maxTokens: Number(process.env.DOCGUARD_MAX_TOKENS ?? 16000),
  maxWallClockMs: Number(process.env.DOCGUARD_MAX_WALL_MS ?? 25000),
};

export class BudgetLedger {
  private stepsUsed = 0;
  private turnsUsed = 0;
  private tokensUsed = 0;
  private simulatedElapsedMs = 0;
  private readonly startTimeMs = Date.now();
  private stopped = false;
  private stopReason: string | null = null;
  private readonly config: BudgetConfig;

  constructor(overrides: Partial<BudgetConfig> = {}) {
    this.config = {
      ...DEFAULT_BUDGET,
      ...overrides,
    };
  }

  public recordStep(params: { tokens: number; turnIncrement?: number; elapsedMs?: number }): BudgetSnapshot {
    if (this.stopped) {
      return this.snapshot();
    }

    const nextSteps = this.stepsUsed + 1;
    const nextTurns = this.turnsUsed + (params.turnIncrement ?? 0);
    const nextTokens = this.tokensUsed + Math.max(0, params.tokens);
    this.simulatedElapsedMs += Math.max(0, params.elapsedMs ?? 0);
    const actualElapsed = Math.max(Date.now() - this.startTimeMs, this.simulatedElapsedMs);

    this.stepsUsed = nextSteps;
    this.turnsUsed = nextTurns;
    this.tokensUsed = nextTokens;

    if (actualElapsed > this.config.maxWallClockMs) {
      this.stopped = true;
      this.stopReason = `maxWallClockMs exceeded (${actualElapsed} > ${this.config.maxWallClockMs})`;
    } else if (this.stepsUsed > this.config.maxSteps) {
      this.stopped = true;
      this.stopReason = `maxSteps exceeded (${this.stepsUsed} > ${this.config.maxSteps})`;
    } else if (this.turnsUsed > this.config.maxTurns) {
      this.stopped = true;
      this.stopReason = `maxTurns exceeded (${this.turnsUsed} > ${this.config.maxTurns})`;
    } else if (this.tokensUsed > this.config.maxTokens) {
      this.stopped = true;
      this.stopReason = `maxTokens exceeded (${this.tokensUsed} > ${this.config.maxTokens})`;
    }

    return this.snapshot();
  }

  public isStopped(): boolean {
    return this.stopped;
  }

  public snapshot(): BudgetSnapshot {
    const wallClockMs = Math.max(Date.now() - this.startTimeMs, this.simulatedElapsedMs);
    return {
      stepsUsed: this.stepsUsed,
      turnsUsed: this.turnsUsed,
      tokensUsed: this.tokensUsed,
      wallClockMs,
      stopped: this.stopped,
      stopReason: this.stopReason,
      limits: { ...this.config },
    };
  }
}
