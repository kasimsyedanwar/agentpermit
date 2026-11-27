import { describe, expect, it } from "vitest";

import type {
  ActionIntent,
  Policy,
  PolicyEffect,
  PolicyRule,
  PolicyScope,
  PolicySnapshot,
  TrustedContext,
} from "@agentpermit/shared";

import { evaluatePolicy } from "../src/index.js";

function uuid(value: number): string {
  return `550e8400-e29b-41d4-a716-${String(value).padStart(12, "0")}`;
}

const context: TrustedContext = {
  organizationId: uuid(1),
  projectId: uuid(2),
  userId: uuid(3),
  agentSessionId: uuid(4),
  agentType: "CODEX",
  environment: "development",
  action: {
    type: "SHELL_EXECUTE",
    command: "pnpm test",
    commandCategory: "TEST",
  },
};

const protectedPaths = [".codex/hooks.json"];

function createRule(
  id: number,
  effect: PolicyEffect,
  overrides: Partial<PolicyRule> = {},
): PolicyRule {
  return {
    id: uuid(id),
    name: `Rule ${id}`,
    effect,
    priority: 100,
    enabled: true,
    conditions: [
      {
        field: "environment",
        operator: "EQUALS",
        value: "development",
      },
    ],
    ...overrides,
  };
}

function createPolicy(
  id: number,
  scope: PolicyScope,
  rules: PolicyRule[],
): PolicySnapshot["policies"][number] {
  const base = {
    id: uuid(id),
    organizationId: context.organizationId,
    name: `Policy ${id}`,
  };

  const policy: Policy =
    scope === "PROJECT"
      ? {
          ...base,
          scope,
          projectId: context.projectId,
        }
      : {
          ...base,
          scope,
        };

  return {
    policy,
    version: {
      id: uuid(id + 1000),
      policyId: policy.id,
      version: 1,
      status: "PUBLISHED",
      rules,
    },
  };
}

function createSnapshot(rules: PolicyRule[]): PolicySnapshot {
  return {
    revisionId: uuid(5),
    policies: [createPolicy(10, "ORGANIZATION", rules)],
  };
}

describe("policy precedence", () => {
  it.each([
    ["ALLOW", "DENY", "DENY"],
    ["ALLOW", "REQUIRE_APPROVAL", "REQUIRE_APPROVAL"],
    ["DENY", "REQUIRE_APPROVAL", "DENY"],
  ] as const)("%s and %s resolve to %s", (first, second, expected) => {
    const snapshot = createSnapshot([
      createRule(20, first),
      createRule(21, second),
    ]);

    expect(evaluatePolicy(context, snapshot, protectedPaths).effect).toBe(
      expected,
    );
  });

  it("does not allow priority to override DENY", () => {
    const snapshot = createSnapshot([
      createRule(20, "ALLOW", { priority: 10000 }),
      createRule(21, "DENY", { priority: 1 }),
    ]);

    const result = evaluatePolicy(context, snapshot, protectedPaths);

    expect(result.effect).toBe("DENY");
    expect(result.winningRuleId).toBe(uuid(21));
    expect(result.matchedRuleIds).toEqual([uuid(20), uuid(21)]);
  });

  it("returns ALLOW for a matching allow rule", () => {
    const snapshot = createSnapshot([createRule(20, "ALLOW")]);

    expect(evaluatePolicy(context, snapshot, protectedPaths)).toEqual({
      effect: "ALLOW",
      reasonCode: "POLICY_MATCH",
      revisionId: uuid(5),
      matchedRuleIds: [uuid(20)],
      winningRuleId: uuid(20),
    });
  });
});

describe("rule matching", () => {
  it("requires every condition to match", () => {
    const rule = createRule(20, "ALLOW", {
      conditions: [
        {
          field: "environment",
          operator: "EQUALS",
          value: "development",
        },
        {
          field: "commandCategory",
          operator: "EQUALS",
          value: "BUILD",
        },
      ],
    });

    expect(
      evaluatePolicy(context, createSnapshot([rule]), protectedPaths).effect,
    ).toBe("REQUIRE_APPROVAL");
  });

  it("ignores disabled rules", () => {
    const snapshot = createSnapshot([
      createRule(20, "ALLOW"),
      createRule(21, "DENY", { enabled: false }),
    ]);

    const result = evaluatePolicy(context, snapshot, protectedPaths);

    expect(result.effect).toBe("ALLOW");
    expect(result.matchedRuleIds).toEqual([uuid(20)]);
  });

  it("does not match NOT_EQUALS against a missing field", () => {
    const rule = createRule(20, "ALLOW", {
      conditions: [
        {
          field: "branch",
          operator: "NOT_EQUALS",
          value: "main",
        },
      ],
    });

    expect(
      evaluatePolicy(context, createSnapshot([rule]), protectedPaths).effect,
    ).toBe("REQUIRE_APPROVAL");
  });

  it("denies protected environment files over source ALLOW", () => {
    const snapshot = createSnapshot([
      createRule(20, "ALLOW", {
        conditions: [
          {
            field: "path",
            operator: "MATCHES",
            value: "src/**",
          },
        ],
      }),
      createRule(21, "DENY", {
        conditions: [
          {
            field: "path",
            operator: "MATCHES",
            value: "**/.env*",
          },
        ],
      }),
    ]);

    const result = evaluatePolicy(
      {
        ...context,
        action: {
          type: "READ_FILE",
          path: "src/config/.env.local",
        },
      },
      snapshot,
      protectedPaths,
    );

    expect(result.effect).toBe("DENY");
    expect(result.winningRuleId).toBe(uuid(21));
  });
});

describe("deterministic tie-breaking", () => {
  it("prefers project scope for the same effect", () => {
    const snapshot: PolicySnapshot = {
      revisionId: uuid(5),
      policies: [
        createPolicy(10, "ORGANIZATION", [
          createRule(20, "ALLOW", { priority: 10000 }),
        ]),
        createPolicy(11, "PROJECT", [createRule(21, "ALLOW", { priority: 1 })]),
      ],
    };

    expect(
      evaluatePolicy(context, snapshot, protectedPaths).winningRuleId,
    ).toBe(uuid(21));
  });

  it("prefers higher priority within the same scope", () => {
    const snapshot = createSnapshot([
      createRule(20, "ALLOW", { priority: 10 }),
      createRule(21, "ALLOW", { priority: 100 }),
    ]);

    expect(
      evaluatePolicy(context, snapshot, protectedPaths).winningRuleId,
    ).toBe(uuid(21));
  });

  it("uses rule ID as the final tie-break", () => {
    const snapshot = createSnapshot([
      createRule(21, "ALLOW"),
      createRule(20, "ALLOW"),
    ]);

    expect(
      evaluatePolicy(context, snapshot, protectedPaths).winningRuleId,
    ).toBe(uuid(20));
  });

  it("produces the same result regardless of rule order", () => {
    const rules = [
      createRule(20, "ALLOW"),
      createRule(21, "DENY"),
      createRule(22, "REQUIRE_APPROVAL"),
    ];

    const first = evaluatePolicy(
      context,
      createSnapshot(rules),
      protectedPaths,
    );

    const second = evaluatePolicy(
      context,
      createSnapshot([...rules].reverse()),
      protectedPaths,
    );

    expect(first).toEqual(second);
  });
});

describe("safe defaults", () => {
  it("requires approval when no rule matches", () => {
    const result = evaluatePolicy(context, createSnapshot([]), protectedPaths);

    expect(result.effect).toBe("REQUIRE_APPROVAL");
    expect(result.reasonCode).toBe("NO_MATCH_REQUIRES_APPROVAL");
  });

  it("denies unknown commands even with a matching ALLOW", () => {
    const result = evaluatePolicy(
      {
        ...context,
        action: {
          type: "SHELL_EXECUTE",
          command: "unknown-command",
          commandCategory: "UNKNOWN",
        },
      },
      createSnapshot([createRule(20, "ALLOW")]),
      protectedPaths,
    );

    expect(result.effect).toBe("DENY");
    expect(result.reasonCode).toBe("UNCLASSIFIED_COMMAND");
  });

  it("denies malformed actions", () => {
    const result = evaluatePolicy(
      {
        ...context,
        action: { type: "WRITE_FILE" },
      },
      createSnapshot([createRule(20, "ALLOW")]),
      protectedPaths,
    );

    expect(result.effect).toBe("DENY");
    expect(result.reasonCode).toBe("INVALID_ACTION");
  });

  it("denies unmatched force-push actions", () => {
    const result = evaluatePolicy(
      {
        ...context,
        action: {
          type: "GIT_FORCE_PUSH",
          branch: "feature/login",
        },
      },
      createSnapshot([]),
      protectedPaths,
    );

    expect(result.effect).toBe("DENY");
    expect(result.reasonCode).toBe("UNMATCHED_HIGH_RISK_ACTION");
  });
});

describe("system hard-deny", () => {
  const actions: ActionIntent[] = [
    { type: "GIT_FORCE_PUSH", branch: "main" },
    { type: "GIT_FORCE_PUSH", branch: "master" },
    { type: "WRITE_FILE", path: ".codex/hooks.json" },
    { type: "CREATE_FILE", path: ".codex/hooks.json" },
    { type: "DELETE_FILE", path: ".codex/hooks.json" },
    { type: "DELETE_FILE", path: ".codex" },
  ];

  it.each(actions)("denies protected action %#", (action) => {
    const result = evaluatePolicy(
      { ...context, action },
      createSnapshot([createRule(20, "ALLOW")]),
      protectedPaths,
    );

    expect(result.effect).toBe("DENY");
    expect(result.matchedRuleIds).toEqual([]);
  });
});

describe("invalid evaluation inputs", () => {
  it("denies an invalid trusted context", () => {
    expect(evaluatePolicy(null, createSnapshot([]), protectedPaths)).toEqual({
      effect: "DENY",
      reasonCode: "INVALID_CONTEXT",
      revisionId: null,
      matchedRuleIds: [],
    });
  });

  it("denies a missing policy snapshot", () => {
    expect(evaluatePolicy(context, null, protectedPaths).reasonCode).toBe(
      "INVALID_POLICY_SNAPSHOT",
    );
  });

  it("denies policies from another organization", () => {
    const snapshot = createSnapshot([createRule(20, "ALLOW")]);

    const result = evaluatePolicy(
      {
        ...context,
        organizationId: uuid(999),
      },
      snapshot,
      protectedPaths,
    );

    expect(result.effect).toBe("DENY");
    expect(result.reasonCode).toBe("INVALID_POLICY_SNAPSHOT");
  });

  it("denies policies belonging to another project", () => {
    const snapshot: PolicySnapshot = {
      revisionId: uuid(5),
      policies: [createPolicy(10, "PROJECT", [createRule(20, "ALLOW")])],
    };

    const result = evaluatePolicy(
      {
        ...context,
        projectId: uuid(999),
      },
      snapshot,
      protectedPaths,
    );

    expect(result.effect).toBe("DENY");
    expect(result.reasonCode).toBe("INVALID_POLICY_SNAPSHOT");
  });

  it("denies snapshots containing malformed glob rules", () => {
    const snapshot = createSnapshot([
      createRule(20, "ALLOW"),
      createRule(21, "DENY", {
        conditions: [
          {
            field: "path",
            operator: "MATCHES",
            value: "src/**abc",
          },
        ],
      }),
    ]);

    const result = evaluatePolicy(context, snapshot, protectedPaths);

    expect(result.effect).toBe("DENY");
    expect(result.reasonCode).toBe("INVALID_POLICY_SNAPSHOT");
  });

  it("denies invalid protection configuration", () => {
    const result = evaluatePolicy(
      context,
      createSnapshot([createRule(20, "ALLOW")]),
      ["../hooks.json"],
    );

    expect(result.effect).toBe("DENY");
    expect(result.reasonCode).toBe("INVALID_PROTECTION_CONFIG");
  });
});
