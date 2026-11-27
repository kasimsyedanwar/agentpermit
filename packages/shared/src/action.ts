import type {
  ActionType,
  AgentType,
  CommandCategory,
  Environment,
  ResourceType,
} from "./enums.js";

export type ActionIntent = {
  type: ActionType;
  resourceType?: ResourceType;
  resourceIdentifier?: string;
  path?: string;
  command?: string;
  commandCategory?: CommandCategory;
  branch?: string;
  tool?: string;
  args?: unknown;
};

export type TrustedContext = {
  organizationId: string;
  projectId: string;
  userId: string;
  agentSessionId: string;
  agentType: AgentType;
  environment: Environment;
  action: ActionIntent;
};
