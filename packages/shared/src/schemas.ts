import { z } from "zod";

import type { ActionIntent, TrustedContext } from "./action.js";

import { GRANT_BASES } from "./authorization.js";
import type {
  AuthorizationRequest,
  AuthorizationReceipt,
  AuthorizationResponse,
} from "./authorization.js";

import {
  ACTION_TYPES,
  AGENT_TYPES,
  COMMAND_CATEGORIES,
  ENVIRONMENTS,
  POLICY_EFFECTS,
  RESOURCE_TYPES,
} from "./enums.js";

import { ERROR_CODES } from "./errors.js";
import type { ErrorResponse } from "./errors.js";

import {
  POLICY_FIELDS,
  POLICY_OPERATORS,
  POLICY_VERSION_STATUSES,
} from "./policy.js";

import type {
  Policy,
  PolicyCondition,
  PolicyField,
  PolicyRule,
  PolicySnapshot,
  PolicyVersion,
} from "./policy.js";

const boundedText = (maxLength: number) =>
  z
    .string()
    .min(1)
    .max(maxLength)
    .refine((value) => value.trim().length > 0);

export const actionIntentSchema = z.strictObject({
  type: z.enum(ACTION_TYPES),
  resourceType: z.enum(RESOURCE_TYPES).exactOptional(),
  resourceIdentifier: boundedText(512).exactOptional(),
  path: boundedText(4096).exactOptional(),
  command: boundedText(8192).exactOptional(),
  commandCategory: z.enum(COMMAND_CATEGORIES).exactOptional(),
  branch: boundedText(255).exactOptional(),
  tool: boundedText(256).exactOptional(),
  args: z.unknown().optional(),
}) satisfies z.ZodType<ActionIntent>;

export const authorizationRequestSchema = z.strictObject({
  clientRequestId: boundedText(128),
  agentSessionId: z.uuid(),
  action: actionIntentSchema,
  approvalRef: z.uuid().exactOptional(),
}) satisfies z.ZodType<AuthorizationRequest>;

export const trustedContextSchema = z.strictObject({
  organizationId: z.uuid(),
  projectId: z.uuid(),
  userId: z.uuid(),
  agentSessionId: z.uuid(),
  agentType: z.enum(AGENT_TYPES),
  environment: z.enum(ENVIRONMENTS),
  action: actionIntentSchema,
}) satisfies z.ZodType<TrustedContext>;

const enumFieldValues: Partial<Record<PolicyField, readonly string[]>> = {
  agentType: AGENT_TYPES,
  actionType: ACTION_TYPES,
  resourceType: RESOURCE_TYPES,
  commandCategory: COMMAND_CATEGORIES,
  environment: ENVIRONMENTS,
};

export const policyConditionSchema = z
  .strictObject({
    field: z.enum(POLICY_FIELDS),
    operator: z.enum(POLICY_OPERATORS),
    value: z.union([
      boundedText(4096),
      z.array(boundedText(4096)).min(1).max(50),
    ]),
  })
  .superRefine((condition, ctx) => {
    const { field, operator, value } = condition;

    if ((operator === "IN") !== Array.isArray(value)) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "IN requires an array; other operators require a string.",
      });
      return;
    }

    const allowedValues = enumFieldValues[field];

    if (allowedValues) {
      if (operator === "STARTS_WITH" || operator === "MATCHES") {
        ctx.addIssue({
          code: "custom",
          path: ["operator"],
          message: "Pattern operators are not supported for enum fields.",
        });
        return;
      }

      const values = Array.isArray(value) ? value : [value];

      if (values.some((item) => !allowedValues.includes(item))) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: `Invalid value for ${field}.`,
        });
      }
    }

    if (
      operator === "MATCHES" &&
      typeof value === "string" &&
      value.length > 256
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Glob pattern exceeds the maximum length.",
      });
    }
  }) satisfies z.ZodType<PolicyCondition>;
export const policyRuleSchema = z.strictObject({
  id: z.uuid(),
  name: boundedText(128),
  effect: z.enum(POLICY_EFFECTS),
  priority: z.number().int().min(0).max(10000),
  enabled: z.boolean(),
  conditions: z.array(policyConditionSchema).min(1).max(20),
}) satisfies z.ZodType<PolicyRule>;

export const policySchema = z.discriminatedUnion("scope", [
  z.strictObject({
    id: z.uuid(),
    organizationId: z.uuid(),
    name: boundedText(128),
    scope: z.literal("ORGANIZATION"),
  }),
  z.strictObject({
    id: z.uuid(),
    organizationId: z.uuid(),
    name: boundedText(128),
    scope: z.literal("PROJECT"),
    projectId: z.uuid(),
  }),
]) satisfies z.ZodType<Policy>;

export const policyVersionSchema = z.strictObject({
  id: z.uuid(),
  policyId: z.uuid(),
  version: z.number().int().positive(),
  status: z.enum(POLICY_VERSION_STATUSES),
  rules: z.array(policyRuleSchema).max(100),
}) satisfies z.ZodType<PolicyVersion>;

export const policySnapshotSchema = z
  .strictObject({
    revisionId: z.uuid(),
    policies: z
      .array(
        z.strictObject({
          policy: policySchema,
          version: policyVersionSchema,
        }),
      )
      .max(100),
  })
  .superRefine((snapshot, ctx) => {
    const policyIds = new Set<string>();

    snapshot.policies.forEach(({ policy, version }, index) => {
      if (
        version.policyId !== policy.id ||
        version.status !== "PUBLISHED" ||
        policyIds.has(policy.id)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["policies", index],
          message: "Invalid policy revision item.",
        });
      }

      policyIds.add(policy.id);
    });
  }) satisfies z.ZodType<PolicySnapshot>;

export const authorizationReceiptSchema = z
  .strictObject({
    authorizationRequestId: z.uuid(),
    policyRevisionId: z.uuid(),
    policyEffect: z.enum(POLICY_EFFECTS),
    decision: z.enum(POLICY_EFFECTS),
    grantBasis: z.enum(GRANT_BASES),
    executionAuthorized: z.boolean(),
    reasonCode: boundedText(128),
    matchedRuleIds: z.array(z.uuid()).max(10000),
    winningRuleId: z.uuid().exactOptional(),
    approvalRef: z.uuid().exactOptional(),
  })
  .superRefine((receipt, ctx) => {
    if (receipt.decision !== "ALLOW" && receipt.executionAuthorized) {
      ctx.addIssue({
        code: "custom",
        path: ["executionAuthorized"],
        message: "Only ALLOW decisions can authorize execution.",
      });
    }

    if (receipt.decision === "ALLOW") {
      const validPolicyGrant =
        receipt.policyEffect === "ALLOW" && receipt.grantBasis === "POLICY";

      const validApprovalGrant =
        receipt.policyEffect === "REQUIRE_APPROVAL" &&
        receipt.grantBasis === "APPROVAL" &&
        receipt.approvalRef !== undefined;

      if (!validPolicyGrant && !validApprovalGrant) {
        ctx.addIssue({
          code: "custom",
          path: ["grantBasis"],
          message: "ALLOW requires a valid grant basis.",
        });
      }
    } else if (receipt.grantBasis !== "NONE") {
      ctx.addIssue({
        code: "custom",
        path: ["grantBasis"],
        message: "Non-ALLOW decisions cannot contain a grant.",
      });
    }

    if (receipt.policyEffect === "DENY" && receipt.decision !== "DENY") {
      ctx.addIssue({
        code: "custom",
        path: ["decision"],
        message: "A policy denial cannot be overridden.",
      });
    }

    if (
      receipt.winningRuleId &&
      !receipt.matchedRuleIds.includes(receipt.winningRuleId)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["winningRuleId"],
        message: "Winning rule must belong to matched rules.",
      });
    }
  }) satisfies z.ZodType<AuthorizationReceipt>;

export const authorizationResponseSchema = z.strictObject({
  data: authorizationReceiptSchema,
}) satisfies z.ZodType<AuthorizationResponse>;

export const errorResponseSchema = z.strictObject({
  error: z.strictObject({
    code: z.enum(ERROR_CODES),
    message: boundedText(512),
    requestId: boundedText(128),
  }),
}) satisfies z.ZodType<ErrorResponse>;
