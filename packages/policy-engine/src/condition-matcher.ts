import type { PolicyField, TrustedContext } from "@agentpermit/shared";

import {
  isValidOperand,
  isValidPolicyCondition,
  matchesOperator,
} from "./operators.js";

import { isValidGlobInput } from "./glob.js";

export type ConditionMatchResult = "MATCH" | "NO_MATCH" | "INVALID";

function getFieldValue(
  context: TrustedContext,
  field: PolicyField,
): string | undefined {
  const values: Record<PolicyField, string | undefined> = {
    agentType: context.agentType,
    actionType: context.action.type,
    resourceType: context.action.resourceType,
    resourceIdentifier: context.action.resourceIdentifier,
    path: context.action.path,
    commandCategory: context.action.commandCategory,
    branch: context.action.branch,
    tool: context.action.tool,
    environment: context.environment,
  };

  return values[field];
}

export function matchCondition(
  context: TrustedContext,
  condition: unknown,
): ConditionMatchResult {
  if (!isValidPolicyCondition(condition)) {
    return "INVALID";
  }

  const actual = getFieldValue(context, condition.field);

  if (actual === undefined) {
    return "NO_MATCH";
  }

  if (!isValidOperand(actual)) {
    return "INVALID";
  }

  if (condition.operator === "MATCHES" && !isValidGlobInput(actual)) {
    return "INVALID";
  }

  return matchesOperator(condition.operator, actual, condition.value)
    ? "MATCH"
    : "NO_MATCH";
}
