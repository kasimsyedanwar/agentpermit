import type { ActionIntent } from "./action.js";
import type { PolicyEffect } from "./enums.js";

export const GRANT_BASES = ["NONE", "POLICY", "APPROVAL"] as const;

export type GrantBasis = (typeof GRANT_BASES)[number];

export type AuthorizationRequest = {
  clientRequestId: string;
  agentSessionId: string;
  action: ActionIntent;
  approvalRef?: string;
};

export type PolicyEvaluation = {
  effect: PolicyEffect;
  reasonCode: string;
  revisionId: string;
  matchedRuleIds: readonly string[];
  winningRuleId?: string;
};

export type AuthorizationReceipt = {
  authorizationRequestId: string;
  policyRevisionId: string;
  policyEffect: PolicyEffect;
  decision: PolicyEffect;
  grantBasis: GrantBasis;
  executionAuthorized: boolean;
  reasonCode: string;
  matchedRuleIds: readonly string[];
  winningRuleId?: string;
  approvalRef?: string;
};

export type AuthorizationResponse = {
  data: AuthorizationReceipt;
};
