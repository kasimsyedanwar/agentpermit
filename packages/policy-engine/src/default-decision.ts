import type { ActionIntent, PolicyEvaluation } from "@agentpermit/shared";

import { isValidGlobInput } from "./glob.js";
import { isValidOperand } from "./operators.js";
import type { HardDenyReason } from "./hard-deny.js";

export type ActionSafetyReason = "INVALID_ACTION" | "UNCLASSIFIED_COMMAND";

export type DecisionReasonCode =
  | HardDenyReason
  | ActionSafetyReason
  | "INVALID_CONTEXT"
  | "INVALID_POLICY_SNAPSHOT"
  | "INVALID_POLICY_CONDITION"
  | "POLICY_MATCH"
  | "NO_MATCH_REQUIRES_APPROVAL"
  | "UNMATCHED_HIGH_RISK_ACTION";

type DefaultDecision = Pick<PolicyEvaluation, "effect"> & {
  reasonCode: DecisionReasonCode;
};

export function checkActionSafety(
  action: ActionIntent,
): ActionSafetyReason | undefined {
  switch (action.type) {
    case "READ_FILE":
    case "WRITE_FILE":
    case "CREATE_FILE":
    case "DELETE_FILE":
      return isValidGlobInput(action.path) ? undefined : "INVALID_ACTION";

    case "SHELL_EXECUTE":
      if (!isValidOperand(action.command)) {
        return "INVALID_ACTION";
      }

      if (
        !action.commandCategory ||
        action.commandCategory === "UNKNOWN" ||
        action.commandCategory === "OTHER"
      ) {
        return "UNCLASSIFIED_COMMAND";
      }

      return undefined;

    case "GIT_PUSH":
    case "GIT_FORCE_PUSH":
      return isValidOperand(action.branch) ? undefined : "INVALID_ACTION";

    case "GIT_STATUS":
    case "GIT_ADD":
    case "GIT_COMMIT":
      return undefined;

    case "MCP_TOOL_CALL":
      return isValidOperand(action.tool) ? undefined : "INVALID_ACTION";

    case "AWS_CLOUDWATCH_READ":
      return isValidOperand(action.resourceIdentifier)
        ? undefined
        : "INVALID_ACTION";

    default:
      return "INVALID_ACTION";
  }
}

export function getDefaultDecision(action: ActionIntent): DefaultDecision {
  const safetyReason = checkActionSafety(action);

  if (safetyReason) {
    return {
      effect: "DENY",
      reasonCode: safetyReason,
    };
  }

  if (action.type === "GIT_FORCE_PUSH") {
    return {
      effect: "DENY",
      reasonCode: "UNMATCHED_HIGH_RISK_ACTION",
    };
  }

  return {
    effect: "REQUIRE_APPROVAL",
    reasonCode: "NO_MATCH_REQUIRES_APPROVAL",
  };
}
