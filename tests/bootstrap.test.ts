import { describe, expect, it } from "vitest";
import { AGENTPERMIT_NAME } from "../packages/shared/src/index.js";

describe("workspace bootstrap", () => {
  it("exposes the application name", () => {
    expect(AGENTPERMIT_NAME).toBe("AgentPermit");
  });
});
