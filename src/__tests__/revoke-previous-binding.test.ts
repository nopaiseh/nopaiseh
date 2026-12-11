import { beforeEach, describe, expect, it } from "vitest";
import {
  createAgentTokenStepUpBinding,
  verifyAgentTokenStepUpBinding,
} from "@/lib/agent-token-stepup";
import { computeCategoriesHash } from "@/lib/dashboard/categories-hash";

const SECRET = "test-session-secret-at-least-32-chars!!";
const AGENT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CHALLENGE_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("issue_agent_token binding includes revoke_previous", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = SECRET;
  });

  it("binds revoke_previous true and rejects a mismatched false", async () => {
    const categoriesHash = computeCategoriesHash([]);
    const binding = await createAgentTokenStepUpBinding({
      challengeId: CHALLENGE_ID,
      action: "issue_agent_token",
      agentId: AGENT_ID,
      categoriesHash,
      revokePrevious: true,
    });

    expect(
      await verifyAgentTokenStepUpBinding(binding, {
        challengeId: CHALLENGE_ID,
        action: "issue_agent_token",
        agentId: AGENT_ID,
        categoriesHash,
        revokePrevious: true,
      }),
    ).toBe(true);

    expect(
      await verifyAgentTokenStepUpBinding(binding, {
        challengeId: CHALLENGE_ID,
        action: "issue_agent_token",
        agentId: AGENT_ID,
        categoriesHash,
        revokePrevious: false,
      }),
    ).toBe(false);
  });

  it("binds revoke_previous false distinctly from true", async () => {
    const categoriesHash = computeCategoriesHash(["bank"]);
    const binding = await createAgentTokenStepUpBinding({
      challengeId: CHALLENGE_ID,
      action: "issue_agent_token",
      agentId: AGENT_ID,
      categoriesHash,
      revokePrevious: false,
    });

    expect(
      await verifyAgentTokenStepUpBinding(binding, {
        challengeId: CHALLENGE_ID,
        action: "issue_agent_token",
        agentId: AGENT_ID,
        categoriesHash,
        revokePrevious: false,
      }),
    ).toBe(true);

    expect(
      await verifyAgentTokenStepUpBinding(binding, {
        challengeId: CHALLENGE_ID,
        action: "issue_agent_token",
        agentId: AGENT_ID,
        categoriesHash,
        revokePrevious: true,
      }),
    ).toBe(false);
  });

  it("rejects a binding that omits revoke_previous when the route requires it", async () => {
    const categoriesHash = computeCategoriesHash([]);
    const binding = await createAgentTokenStepUpBinding({
      challengeId: CHALLENGE_ID,
      action: "issue_agent_token",
      agentId: AGENT_ID,
      categoriesHash,
      // omit revokePrevious
    });

    expect(
      await verifyAgentTokenStepUpBinding(binding, {
        challengeId: CHALLENGE_ID,
        action: "issue_agent_token",
        agentId: AGENT_ID,
        categoriesHash,
        revokePrevious: true,
      }),
    ).toBe(false);
  });
});
