export type PredicateOperator =
  | 'eq'
  | 'ne'
  | 'lt'
  | 'le'
  | 'gt'
  | 'ge'
  | 'in'
  | 'truthy';

export interface RulePredicate {
  field: string;
  op: PredicateOperator;
  operand?: unknown;
}

export interface ContextualRule {
  id: string;
  description: string;
  enabled?: boolean;
  guards: readonly RulePredicate[];
  blockOutdoor?: boolean;
  targetStates?: readonly string[];
  scoreBonus?: number;
  overridePriority?: number;
}

export interface RuleTrace {
  ruleId: string;
  status: 'matched' | 'unmatched';
  reason: string;
  description: string;
}

export interface RuleEvaluationResult {
  blocked: boolean;
  blockOutdoor: boolean;
  overridePriority?: number;
  overrideTarget?: string;
  scoreBonuses: Record<string, number>;
  traces: RuleTrace[];
}

function evaluatePredicate(
  predicate: RulePredicate,
  context: Record<string, unknown>,
): boolean {
  const value = context[predicate.field];
  if (predicate.op === 'truthy') {
    return Boolean(value);
  }
  if (value === undefined || value === null) {
    return false;
  }
  switch (predicate.op) {
    case 'eq':
      return value === predicate.operand;
    case 'ne':
      return value !== predicate.operand;
    case 'in':
      return (
        Array.isArray(predicate.operand) && predicate.operand.includes(value)
      );
    case 'lt':
      return (
        typeof value === 'number' &&
        typeof predicate.operand === 'number' &&
        value < predicate.operand
      );
    case 'le':
      return (
        typeof value === 'number' &&
        typeof predicate.operand === 'number' &&
        value <= predicate.operand
      );
    case 'gt':
      return (
        typeof value === 'number' &&
        typeof predicate.operand === 'number' &&
        value > predicate.operand
      );
    case 'ge':
      return (
        typeof value === 'number' &&
        typeof predicate.operand === 'number' &&
        value >= predicate.operand
      );
  }
}

/**
 * Evaluates declarative contextual rules against a context map and returns
 * outdoor blocks, score bonuses, overrides, and inspectable rule traces.
 */
export function evaluateContextualRules(
  rules: readonly ContextualRule[],
  context: Record<string, unknown>,
): RuleEvaluationResult {
  const traces: RuleTrace[] = [];
  const scoreBonuses: Record<string, number> = {};
  let blockOutdoor = false;
  let overridePriority: number | undefined;
  let overrideTarget: string | undefined;

  for (const rule of rules) {
    if (rule.enabled === false) {
      traces.push({
        ruleId: rule.id,
        status: 'unmatched',
        reason: 'disabled',
        description: rule.description,
      });
      continue;
    }

    const allMatched = rule.guards.every((g) => evaluatePredicate(g, context));
    if (!allMatched) {
      traces.push({
        ruleId: rule.id,
        status: 'unmatched',
        reason: 'guard_false',
        description: rule.description,
      });
      continue;
    }

    traces.push({
      ruleId: rule.id,
      status: 'matched',
      reason: 'matched',
      description: rule.description,
    });

    if (rule.blockOutdoor) {
      blockOutdoor = true;
    }

    if (rule.targetStates && typeof rule.scoreBonus === 'number') {
      for (const state of rule.targetStates) {
        scoreBonuses[state] = (scoreBonuses[state] ?? 0) + rule.scoreBonus;
      }
    }

    if (
      typeof rule.overridePriority === 'number' &&
      rule.targetStates &&
      rule.targetStates.length > 0 &&
      (overridePriority === undefined || rule.overridePriority > overridePriority)
    ) {
      overridePriority = rule.overridePriority;
      overrideTarget = rule.targetStates[0];
    }
  }

  return {
    blocked: blockOutdoor,
    blockOutdoor,
    overridePriority,
    overrideTarget,
    scoreBonuses,
    traces,
  };
}
