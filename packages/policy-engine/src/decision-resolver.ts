import type {
  PolicyEffect,
  PolicyRule,
  PolicyScope,
} from "@agentpermit/shared";

export type MatchedRule = {
  rule: PolicyRule;
  scope: PolicyScope;
};

const effectRank: Record<PolicyEffect, number> = {
  DENY: 3,
  REQUIRE_APPROVAL: 2,
  ALLOW: 1,
};

const scopeRank: Record<PolicyScope, number> = {
  PROJECT: 2,
  ORGANIZATION: 1,
};

function compareRules(a: MatchedRule, b: MatchedRule): number {
  const effectDifference =
    effectRank[b.rule.effect] - effectRank[a.rule.effect];

  if (effectDifference !== 0) {
    return effectDifference;
  }

  const scopeDifference = scopeRank[b.scope] - scopeRank[a.scope];

  if (scopeDifference !== 0) {
    return scopeDifference;
  }

  const priorityDifference = b.rule.priority - a.rule.priority;

  if (priorityDifference !== 0) {
    return priorityDifference;
  }

  if (a.rule.id < b.rule.id) {
    return -1;
  }

  if (a.rule.id > b.rule.id) {
    return 1;
  }

  return 0;
}

export function resolveDecision(
  matchedRules: readonly MatchedRule[],
): MatchedRule | undefined {
  return [...matchedRules].sort(compareRules)[0];
}
