import type { PolicyEffect } from "./enums.js";

export const POLICY_FIELDS = [
  "agentType",
  "actionType",
  "resourceType",
  "resourceIdentifier",
  "path",
  "commandCategory",
  "branch",
  "tool",
  "environment",
] as const;

export type PolicyField = (typeof POLICY_FIELDS)[number];

export const POLICY_OPERATORS = [
  "EQUALS",
  "NOT_EQUALS",
  "IN",
  "STARTS_WITH",
  "MATCHES",
] as const;

export type PolicyOperator = (typeof POLICY_OPERATORS)[number];

export const POLICY_SCOPES = ["ORGANIZATION", "PROJECT"] as const;

export type PolicyScope = (typeof POLICY_SCOPES)[number];

export const POLICY_VERSION_STATUSES = ["DRAFT", "PUBLISHED"] as const;

export type PolicyVersionStatus = (typeof POLICY_VERSION_STATUSES)[number];

export type PolicyCondition = {
  field: PolicyField;
  operator: PolicyOperator;
  value: string | readonly string[];
};

export type PolicyRule = {
  id: string;
  name: string;
  effect: PolicyEffect;
  priority: number;
  enabled: boolean;
  conditions: readonly PolicyCondition[];
};

export type Policy = {
  id: string;
  organizationId: string;
  name: string;
} & (
  | {
      scope: "ORGANIZATION";
      projectId?: never;
    }
  | {
      scope: "PROJECT";
      projectId: string;
    }
);

export type PolicyVersion = {
  id: string;
  policyId: string;
  version: number;
  status: PolicyVersionStatus;
  rules: readonly PolicyRule[];
};

export type PolicySnapshot = {
  revisionId: string;
  policies: readonly {
    policy: Policy;
    version: PolicyVersion;
  }[];
};
