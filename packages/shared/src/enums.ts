export const AGENT_TYPES = ["CLAUDE_CODE", "CURSOR", "CODEX"] as const;

export type AgentType = (typeof AGENT_TYPES)[number];

export const POLICY_EFFECTS = ["ALLOW", "DENY", "REQUIRE_APPROVAL"] as const;

export type PolicyEffect = (typeof POLICY_EFFECTS)[number];

export const ENVIRONMENTS = ["development", "staging", "production"] as const;

export type Environment = (typeof ENVIRONMENTS)[number];

export const ACTION_TYPES = [
  "READ_FILE",
  "WRITE_FILE",
  "CREATE_FILE",
  "DELETE_FILE",
  "SHELL_EXECUTE",
  "GIT_STATUS",
  "GIT_ADD",
  "GIT_COMMIT",
  "GIT_PUSH",
  "GIT_FORCE_PUSH",
  "MCP_TOOL_CALL",
  "AWS_CLOUDWATCH_READ",
] as const;

export type ActionType = (typeof ACTION_TYPES)[number];

export const RESOURCE_TYPES = [
  "FILE",
  "COMMAND",
  "GIT_BRANCH",
  "MCP_TOOL",
  "AWS_LOG_GROUP",
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const COMMAND_CATEGORIES = [
  "TEST",
  "BUILD",
  "LINT",
  "PACKAGE_INSTALL",
  "OTHER",
  "UNKNOWN",
] as const;

export type CommandCategory = (typeof COMMAND_CATEGORIES)[number];

export const USER_STATUSES = ["ACTIVE", "SUSPENDED", "DISABLED"] as const;

export type UserStatus = (typeof USER_STATUSES)[number];

export const ORGANIZATION_STATUSES = [
  "ACTIVE",
  "SUSPENDED",
  "ARCHIVED",
] as const;

export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export const PROJECT_STATUSES = ["ACTIVE", "SUSPENDED", "ARCHIVED"] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const MEMBERSHIP_STATUSES = ["ACTIVE", "REVOKED"] as const;

export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export const MEMBERSHIP_ROLES = ["OWNER", "ADMIN", "MEMBER"] as const;

export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];

export const INTEGRATION_STATUSES = ["ENABLED", "DISABLED", "REVOKED"] as const;

export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];

export const SESSION_STATUSES = ["ACTIVE", "ENDED", "REVOKED"] as const;

export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const APPROVAL_STATUSES = [
  "PENDING",
  "APPROVED",
  "DENIED",
  "EXPIRED",
  "CANCELLED",
  "REVOKED",
  "CONSUMED",
] as const;

export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];
