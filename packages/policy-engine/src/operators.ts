import { policyConditionSchema } from "@agentpermit/shared";
import type { PolicyCondition } from "@agentpermit/shared";
import { isValidGlobPattern, matchesGlob } from "./glob.js";

const MAX_OPERAND_LENGTH = 4096;
const MAX_LIST_SIZE = 50;

export function isValidOperand(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_OPERAND_LENGTH &&
    value.trim().length > 0
  );
}

export function equals(actual: unknown, expected: unknown): boolean {
  if (!isValidOperand(actual) || !isValidOperand(expected)) {
    return false;
  }

  return actual === expected;
}

export function notEquals(actual: unknown, expected: unknown): boolean {
  if (!isValidOperand(actual) || !isValidOperand(expected)) {
    return false;
  }

  return actual !== expected;
}

export function inList(actual: unknown, expected: unknown): boolean {
  if (
    !isValidOperand(actual) ||
    !Array.isArray(expected) ||
    expected.length === 0 ||
    expected.length > MAX_LIST_SIZE
  ) {
    return false;
  }

  for (const item of expected) {
    if (!isValidOperand(item)) {
      return false;
    }
  }

  return expected.includes(actual);
}

export function startsWith(actual: unknown, expected: unknown): boolean {
  if (!isValidOperand(actual) || !isValidOperand(expected)) {
    return false;
  }

  return actual.startsWith(expected);
}
export function matchesOperator(
  operator: unknown,
  actual: unknown,
  expected: unknown,
): boolean {
  switch (operator) {
    case "EQUALS":
      return equals(actual, expected);

    case "NOT_EQUALS":
      return notEquals(actual, expected);

    case "IN":
      return inList(actual, expected);

    case "STARTS_WITH":
      return startsWith(actual, expected);

    case "MATCHES":
      return matchesGlob(actual, expected);

    default:
      return false;
  }
}

export function isValidPolicyCondition(
  condition: unknown,
): condition is PolicyCondition {
  const result = policyConditionSchema.safeParse(condition);

  if (!result.success) {
    return false;
  }

  if (result.data.operator === "MATCHES") {
    return isValidGlobPattern(result.data.value);
  }

  return true;
}
