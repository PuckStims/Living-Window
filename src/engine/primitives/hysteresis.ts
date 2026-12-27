export interface HysteresisInput<TState extends string> {
  currentState: TState;
  currentScore: number;
  challengerState: TState;
  challengerScore: number;
  nowMs: number;
  commitmentUntilMs: number;
  naturalBreak: boolean;
  criticalOverride: boolean;
  switchMargin: number;
  cooldowns: Partial<Record<TState, number>>;
}

export interface HysteresisDecision<TState extends string> {
  shouldSwitch: boolean;
  nextState: TState;
  reason: string;
}

/**
 * Enforces state commitment windows, cooldowns, and entry/exit hysteresis margins
 * so the resident never ping-pongs between near-tied activities.
 */
export function evaluateHysteresis<TState extends string>(
  input: HysteresisInput<TState>,
): HysteresisDecision<TState> {
  const {
    currentState,
    currentScore,
    challengerState,
    challengerScore,
    nowMs,
    commitmentUntilMs,
    naturalBreak,
    criticalOverride,
    switchMargin,
    cooldowns,
  } = input;

  if (challengerState === currentState) {
    return {
      shouldSwitch: false,
      nextState: currentState,
      reason: 'Continuing current activity',
    };
  }

  if (criticalOverride) {
    return {
      shouldSwitch: true,
      nextState: challengerState,
      reason: 'Critical safety need override',
    };
  }

  if (naturalBreak) {
    return {
      shouldSwitch: true,
      nextState: challengerState,
      reason: 'Natural activity break completed',
    };
  }

  if (nowMs < commitmentUntilMs) {
    return {
      shouldSwitch: false,
      nextState: currentState,
      reason: 'Within activity commitment window',
    };
  }

  const cooldownUntil = cooldowns[challengerState] ?? 0;
  if (cooldownUntil > nowMs) {
    return {
      shouldSwitch: false,
      nextState: currentState,
      reason: 'Top challenger is on cooldown',
    };
  }

  if (challengerScore >= currentScore + switchMargin) {
    return {
      shouldSwitch: true,
      nextState: challengerState,
      reason: 'Challenger exceeded hysteresis margin',
    };
  }

  return {
    shouldSwitch: false,
    nextState: currentState,
    reason: 'Challenger did not beat hysteresis margin',
  };
}
