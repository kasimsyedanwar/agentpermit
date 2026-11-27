import { policySnapshotSchema } from "@agentpermit/shared";
import type { PolicySnapshot, TrustedContext } from "@agentpermit/shared";

import { isValidPolicyCondition } from "./operators.js";

export function validatePolicySnapshot(
  snapshot: unknown,
  context: TrustedContext,
): PolicySnapshot | undefined {
  const result = policySnapshotSchema.safeParse(snapshot);

  if (!result.success) {
    return undefined;
  }

  const ruleIds = new Set<string>();
  const versionIds = new Set<string>();

  for (const { policy, version } of result.data.policies) {
    if (policy.organizationId !== context.organizationId) {
      return undefined;
    }

    if (policy.scope === "PROJECT" && policy.projectId !== context.projectId) {
      return undefined;
    }

    if (versionIds.has(version.id)) {
      return undefined;
    }

    versionIds.add(version.id);

    for (const rule of version.rules) {
      if (ruleIds.has(rule.id)) {
        return undefined;
      }

      ruleIds.add(rule.id);

      for (const condition of rule.conditions) {
        if (!isValidPolicyCondition(condition)) {
          return undefined;
        }
      }
    }
  }

  return result.data;
}
