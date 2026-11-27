import { trustedContextSchema } from "@agentpermit/shared";
import type { PolicyEvaluation } from "@agentpermit/shared";

import { validatePolicySnapshot } from "./snapshot-validator.js";
import { checkHardDeny } from "./hard-deny.js";
import { matchRule } from "./rule-matcher.js";
import { resolveDecision } from "./decision-resolver.js";
import type { MatchedRule } from "./decision-resolver.js";

import { checkActionSafety, getDefaultDecision } from "./default-decision.js";
import type { DecisionReasonCode } from "./default-decision.js";

export type EvaluationResult = Omit<
  PolicyEvaluation,
  "revisionId" | "reasonCode"
> & {
  revisionId: string | null;
  reasonCode: DecisionReasonCode;
};

function deny(
  reasonCode: DecisionReasonCode,
  revisionId: string | null = null,
): EvaluationResult {
  return {
    effect: "DENY",
    reasonCode,
    revisionId,
    matchedRuleIds: [],
  };
}

export function evaluatePolicy(
  context: unknown,
  snapshot: unknown,
  protectedIntegrationPaths: readonly string[],
): EvaluationResult {
  const contextResult = trustedContextSchema.safeParse(context);

  if (!contextResult.success) {
    return deny("INVALID_CONTEXT");
  }

  const trustedContext = contextResult.data;

  const validatedSnapshot = validatePolicySnapshot(snapshot, trustedContext);

  if (!validatedSnapshot) {
    return deny("INVALID_POLICY_SNAPSHOT");
  }

  const { revisionId, policies } = validatedSnapshot;

  const safetyReason = checkActionSafety(trustedContext.action);

  if (safetyReason) {
    return deny(safetyReason, revisionId);
  }

  const hardDenyReason = checkHardDeny(
    trustedContext,
    protectedIntegrationPaths,
  );

  if (hardDenyReason) {
    return deny(hardDenyReason, revisionId);
  }

  const matchedRules: MatchedRule[] = [];

  for (const { policy, version } of policies) {
    for (const rule of version.rules) {
      const result = matchRule(trustedContext, rule);

      if (result === "INVALID") {
        return deny("INVALID_POLICY_CONDITION", revisionId);
      }

      if (result === "MATCH") {
        matchedRules.push({
          rule,
          scope: policy.scope,
        });
      }
    }
  }

  const winner = resolveDecision(matchedRules);

  if (!winner) {
    return {
      ...getDefaultDecision(trustedContext.action),
      revisionId,
      matchedRuleIds: [],
    };
  }

  return {
    effect: winner.rule.effect,
    reasonCode: "POLICY_MATCH",
    revisionId,
    matchedRuleIds: matchedRules.map(({ rule }) => rule.id).sort(),
    winningRuleId: winner.rule.id,
  };
}
