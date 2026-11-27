import type { TrustedContext } from "@agentpermit/shared";

import { isValidGlobInput } from "./glob.js";
import { isValidOperand } from "./operators.js";

const PROTECTED_BRANCHES = ["main", "master"];

export type HardDenyReason =
  | "PROTECTED_BRANCH_FORCE_PUSH"
  | "PROTECTED_INTEGRATION_CONFIG"
  | "INVALID_ACTION"
  | "INVALID_PROTECTION_CONFIG";

export function checkHardDeny(
  context: TrustedContext,
  protectedIntegrationPaths: readonly string[],
): HardDenyReason | undefined {
  const { action } = context;

  if (
    !Array.isArray(protectedIntegrationPaths) ||
    protectedIntegrationPaths.length > 100
  ) {
    return "INVALID_PROTECTION_CONFIG";
  }

  for (const path of protectedIntegrationPaths) {
    if (!isValidGlobInput(path)) {
      return "INVALID_PROTECTION_CONFIG";
    }
  }

  if (action.type === "GIT_FORCE_PUSH") {
    if (!isValidOperand(action.branch)) {
      return "INVALID_ACTION";
    }

    if (PROTECTED_BRANCHES.includes(action.branch)) {
      return "PROTECTED_BRANCH_FORCE_PUSH";
    }
  }

  if (
    action.type === "WRITE_FILE" ||
    action.type === "CREATE_FILE" ||
    action.type === "DELETE_FILE"
  ) {
    const path = action.path;

    if (path === undefined || !isValidGlobInput(path)) {
      return "INVALID_ACTION";
    }

    const isProtected = protectedIntegrationPaths.some(
      (protectedPath) =>
        path === protectedPath || protectedPath.startsWith(`${path}/`),
    );

    if (isProtected) {
      return "PROTECTED_INTEGRATION_CONFIG";
    }
  }

  return undefined;
}
