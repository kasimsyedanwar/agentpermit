import { describe, expect, it } from "vitest";
import {
  actionIntentSchema,
  authorizationRequestSchema,
  authorizationReceiptSchema,
  authorizationResponseSchema,
  trustedContextSchema,
  policyConditionSchema,
  policyRuleSchema,
  policySchema,
  policyVersionSchema,
  policySnapshotSchema,
  errorResponseSchema,
} from "../src/index.js";

const organizationId = "550e8400-e29b-41d4-a716-446655440001";
const projectId = "550e8400-e29b-41d4-a716-446655440002";
const userId = "550e8400-e29b-41d4-a716-446655440003";
const sessionId = "550e8400-e29b-41d4-a716-446655440004";
const policyId = "550e8400-e29b-41d4-a716-446655440005";
const versionId = "550e8400-e29b-41d4-a716-446655440006";
const ruleId = "550e8400-e29b-41d4-a716-446655440007";
const revisionId = "550e8400-e29b-41d4-a716-446655440008";
const requestId = "550e8400-e29b-41d4-a716-446655440009";
const approvalId = "550e8400-e29b-41d4-a716-446655440010";

const action = {
  type: "SHELL_EXECUTE",
  command: "pnpm test",
  commandCategory: "TEST",
} as const;

const request = {
  clientRequestId: "attempt-001",
  agentSessionId: sessionId,
  action,
};

const condition = {
  field: "commandCategory",
  operator: "EQUALS",
  value: "TEST",
} as const;

const rule = {
  id: ruleId,
  name: "Allow tests",
  effect: "ALLOW",
  priority: 100,
  enabled: true,
  conditions: [condition],
} as const;

const policy = {
  id: policyId,
  organizationId,
  name: "Development policy",
  scope: "ORGANIZATION",
} as const;

const version = {
  id: versionId,
  policyId,
  version: 1,
  status: "PUBLISHED",
  rules: [rule],
} as const;

const snapshot = {
  revisionId,
  policies: [{ policy, version }],
};

const receipt = {
  authorizationRequestId: requestId,
  policyRevisionId: revisionId,
  policyEffect: "ALLOW",
  decision: "ALLOW",
  grantBasis: "POLICY",
  executionAuthorized: true,
  reasonCode: "POLICY_MATCH",
  matchedRuleIds: [ruleId],
  winningRuleId: ruleId,
} as const;

describe("action intent", () => {
  it("accepts a supported shell action", () => {
    expect(actionIntentSchema.safeParse(action).success).toBe(true);
  });

  it.each([
    { type: "INVALID_ACTION" },
    { type: "READ_FILE", path: "   " },
    { type: "READ_FILE", admin: true },
    { type: "SHELL_EXECUTE", command: "x".repeat(8193) },
  ])("rejects invalid action: %j", (input) => {
    expect(actionIntentSchema.safeParse(input).success).toBe(false);
  });
});

describe("authorization request", () => {
  it("accepts a valid request", () => {
    expect(authorizationRequestSchema.safeParse(request).success).toBe(true);
  });

  it("rejects an invalid session ID", () => {
    expect(
      authorizationRequestSchema.safeParse({
        ...request,
        agentSessionId: "invalid",
      }).success,
    ).toBe(false);
  });

  it("rejects client-supplied organization identity", () => {
    expect(
      authorizationRequestSchema.safeParse({
        ...request,
        organizationId,
      }).success,
    ).toBe(false);
  });
});

describe("trusted context", () => {
  const context = {
    organizationId,
    projectId,
    userId,
    agentSessionId: sessionId,
    agentType: "CODEX",
    environment: "development",
    action,
  };

  it("accepts a structurally valid context", () => {
    expect(trustedContextSchema.safeParse(context).success).toBe(true);
  });

  it("rejects an unsupported environment", () => {
    expect(
      trustedContextSchema.safeParse({
        ...context,
        environment: "testing",
      }).success,
    ).toBe(false);
  });
});

describe("policy condition", () => {
  it.each([
    { field: "branch", operator: "IN", value: ["main", "master"] },
    condition,
    { field: "path", operator: "MATCHES", value: "src/**" },
  ])("accepts valid condition: %j", (input) => {
    expect(policyConditionSchema.safeParse(input).success).toBe(true);
  });

  it.each([
    { field: "branch", operator: "IN", value: "main" },
    { field: "environment", operator: "EQUALS", value: "testing" },
    { field: "agentType", operator: "STARTS_WITH", value: "CODE" },
    { field: "branch", operator: "IN", value: [] },
    { field: "path", operator: "MATCHES", value: "x".repeat(257) },
  ])("rejects invalid condition: %j", (input) => {
    expect(policyConditionSchema.safeParse(input).success).toBe(false);
  });
});

describe("policy rule", () => {
  it("accepts a valid rule", () => {
    expect(policyRuleSchema.safeParse(rule).success).toBe(true);
  });

  it("rejects empty conditions", () => {
    expect(
      policyRuleSchema.safeParse({
        ...rule,
        conditions: [],
      }).success,
    ).toBe(false);
  });

  it("rejects a negative priority", () => {
    expect(
      policyRuleSchema.safeParse({
        ...rule,
        priority: -1,
      }).success,
    ).toBe(false);
  });
});

describe("policy scope", () => {
  it("accepts an organization policy", () => {
    expect(policySchema.safeParse(policy).success).toBe(true);
  });

  it("accepts a project policy with a project ID", () => {
    expect(
      policySchema.safeParse({
        ...policy,
        scope: "PROJECT",
        projectId,
      }).success,
    ).toBe(true);
  });

  it("rejects a project policy without a project ID", () => {
    expect(
      policySchema.safeParse({
        ...policy,
        scope: "PROJECT",
      }).success,
    ).toBe(false);
  });

  it("rejects a project ID on an organization policy", () => {
    expect(
      policySchema.safeParse({
        ...policy,
        projectId,
      }).success,
    ).toBe(false);
  });
});

describe("policy version", () => {
  it("accepts a valid version", () => {
    expect(policyVersionSchema.safeParse(version).success).toBe(true);
  });

  it("rejects a non-positive version number", () => {
    expect(
      policyVersionSchema.safeParse({
        ...version,
        version: 0,
      }).success,
    ).toBe(false);
  });
});

describe("policy snapshot", () => {
  it("accepts a published policy snapshot", () => {
    expect(policySnapshotSchema.safeParse(snapshot).success).toBe(true);
  });

  it("rejects draft versions", () => {
    expect(
      policySnapshotSchema.safeParse({
        ...snapshot,
        policies: [
          {
            policy,
            version: { ...version, status: "DRAFT" },
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects versions belonging to another policy", () => {
    expect(
      policySnapshotSchema.safeParse({
        ...snapshot,
        policies: [
          {
            policy,
            version: { ...version, policyId: projectId },
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects duplicate policies", () => {
    expect(
      policySnapshotSchema.safeParse({
        ...snapshot,
        policies: [
          { policy, version },
          { policy, version },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("authorization receipt", () => {
  it("accepts a policy-based grant", () => {
    expect(authorizationReceiptSchema.safeParse(receipt).success).toBe(true);
  });

  it("accepts an approval-based grant", () => {
    expect(
      authorizationReceiptSchema.safeParse({
        ...receipt,
        policyEffect: "REQUIRE_APPROVAL",
        grantBasis: "APPROVAL",
        approvalRef: approvalId,
      }).success,
    ).toBe(true);
  });

  it("rejects an approval grant without an approval reference", () => {
    expect(
      authorizationReceiptSchema.safeParse({
        ...receipt,
        policyEffect: "REQUIRE_APPROVAL",
        grantBasis: "APPROVAL",
      }).success,
    ).toBe(false);
  });

  it("rejects overriding a policy denial", () => {
    expect(
      authorizationReceiptSchema.safeParse({
        ...receipt,
        policyEffect: "DENY",
      }).success,
    ).toBe(false);
  });

  it("rejects execution permission on a denied decision", () => {
    expect(
      authorizationReceiptSchema.safeParse({
        ...receipt,
        policyEffect: "DENY",
        decision: "DENY",
        grantBasis: "NONE",
      }).success,
    ).toBe(false);
  });

  it("accepts an existing receipt without new execution permission", () => {
    expect(
      authorizationReceiptSchema.safeParse({
        ...receipt,
        executionAuthorized: false,
      }).success,
    ).toBe(true);
  });

  it("rejects a winning rule outside the matched rules", () => {
    expect(
      authorizationReceiptSchema.safeParse({
        ...receipt,
        matchedRuleIds: [],
      }).success,
    ).toBe(false);
  });
});

describe("response envelopes", () => {
  it("accepts a valid authorization response", () => {
    expect(
      authorizationResponseSchema.safeParse({
        data: receipt,
      }).success,
    ).toBe(true);
  });

  it("accepts a valid error response", () => {
    expect(
      errorResponseSchema.safeParse({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request.",
          requestId,
        },
      }).success,
    ).toBe(true);
  });

  it("rejects an unsupported error code", () => {
    expect(
      errorResponseSchema.safeParse({
        error: {
          code: "UNKNOWN_ERROR",
          message: "Invalid request.",
          requestId,
        },
      }).success,
    ).toBe(false);
  });
});
