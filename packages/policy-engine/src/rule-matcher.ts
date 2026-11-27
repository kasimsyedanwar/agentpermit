import { policyRuleSchema } from "@agentpermit/shared";
import type { TrustedContext } from "@agentpermit/shared";

import { matchCondition } from "./condition-matcher.js";

export type RuleMatchResult = "MATCH" | "NO_MATCH" | "INVALID";

export function matchRule(
  context: TrustedContext,
  rule: unknown,
): RuleMatchResult {
  const result = policyRuleSchema.safeParse(rule);

  if (!result.success) {
    return "INVALID";
  }

  if (!result.data.enabled) {
    return "NO_MATCH";
  }

  let allConditionsMatch = true;

  for (const condition of result.data.conditions) {
    const conditionResult = matchCondition(context, condition);

    if (conditionResult === "INVALID") {
      return "INVALID";
    }

    if (conditionResult === "NO_MATCH") {
      allConditionsMatch = false;
    }
  }

  return allConditionsMatch ? "MATCH" : "NO_MATCH";
}
