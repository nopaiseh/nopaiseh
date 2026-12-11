import { CompactSign } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  decryptItemEventReplyText,
  encryptItemEventReplyText,
  isEncryptedEnvelope,
  resetFieldKeyringCache,
} from "@/lib/crypto/fields-core";
import { clientIp, sanitizeRateLimitIp } from "@/lib/http";
import { isPublicStaticAsset } from "@/lib/public-assets";
import { SESSION_IDLE_MS, verifySessionToken } from "@/lib/session";

const TEST_KEY = Buffer.alloc(32, 0x42).toString("base64");
const TEST_SECRET = "test-session-secret-at-least-32-chars!!";

describe("VAPT-01: IPv6 /64 normalization in clientIp", () => {
  it("buckets different hosts in the same /64 to the same rate-limit key", () => {
    const a = clientIp(
      new Request("https://nopaiseh.com/api/auth/options", {
        headers: { "x-vercel-forwarded-for": "2001:db8:abcd:0001::1" },
      }),
    );
    const b = clientIp(
      new Request("https://nopaiseh.com/api/auth/options", {
        headers: { "x-vercel-forwarded-for": "2001:db8:abcd:1::ffff:1234" },
      }),
    );
    expect(a).toBe("2001:0db8:abcd:0001/64");
    expect(b).toBe(a);
    // Idempotent when passed again to sanitizeRateLimitIp.
    expect(sanitizeRateLimitIp(a)).toBe(a);
  });
});

describe("VAPT-02: mandatory jti and reduced revocation cache window", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = TEST_SECRET;
  });

  afterEach(() => {
    delete process.env.SESSION_SECRET;
  });

  it("rejects a valid HS256 session JWT that omits jti", async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const token = await new CompactSign(
      new TextEncoder().encode(
        JSON.stringify({
          sub: "owner",
          typ: "session",
          iat: nowSec,
          lastActivity: nowSec,
          exp: nowSec + Math.floor(SESSION_IDLE_MS / 1000),
        }),
      ),
    )
      .setProtectedHeader({ alg: "HS256" })
      .sign(new TextEncoder().encode(TEST_SECRET));

    expect(await verifySessionToken(token)).toBeNull();
  });

  it("caps positive revocation cache TTL to <= 10s and supports bypassCache", async () => {
    vi.resetModules();
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
    const maybeSingle = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: { jti: "jti-bypass" }, error: null });

    vi.doMock("@/lib/supabase/server", () => ({
      getServiceClient: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({ maybeSingle }),
          }),
        }),
      }),
    }));

    const {
      SESSION_NOT_REVOKED_CACHE_TTL_MS,
      checkSessionJtiRevocation,
      resetSessionJtiCache,
    } = await import("@/lib/session-revocation");
    resetSessionJtiCache();

    expect(SESSION_NOT_REVOKED_CACHE_TTL_MS).toBeLessThanOrEqual(10_000);
    expect(await checkSessionJtiRevocation("jti-bypass")).toEqual({
      status: "active",
    });
    expect(
      await checkSessionJtiRevocation("jti-bypass", Date.now(), {
        bypassCache: true,
      }),
    ).toEqual({ status: "revoked" });
    expect(maybeSingle).toHaveBeenCalledTimes(2);
  });
});

describe("VAPT-03 & VAPT-04: UUID validation and Same-Origin enforcement", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.WEBAUTHN_ORIGINS = "https://nopaiseh.com";
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
    process.env.SESSION_SECRET = TEST_SECRET;
  });

  it("rejects non-UUID item id in POST /api/items/:id/decision with 404", async () => {
    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => undefined,
    }));
    vi.doMock("@/lib/auth-guard", () => ({
      requireSession: async () => ({ ok: true }),
    }));
    const { POST } = await import("@/app/api/items/[id]/decision/route");
    const res = await POST(
      new Request("https://nopaiseh.com/api/items/not-a-uuid/decision", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://nopaiseh.com",
        },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );
    expect(res.status).toBe(404);
  });

  it("rejects cross-origin / missing-origin requests on register and owner GET APIs", async () => {
    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => undefined,
    }));
    vi.doMock("@/lib/auth-guard", () => ({
      requireSession: async () => ({ ok: true }),
    }));

    const regOpts = await import("@/app/api/auth/register/options/route");
    const regVerify = await import("@/app/api/auth/register/verify/route");
    const itemsGet = await import("@/app/api/items/route");
    const dashGet = await import("@/app/api/dashboard/route");

    expect(
      (
        await regOpts.POST(
          new Request("https://nopaiseh.com/api/auth/register/options", {
            method: "POST",
            headers: { origin: "https://evil.example" },
            body: JSON.stringify({ token: "x" }),
          }),
        )
      ).status,
    ).toBe(403);

    expect(
      (
        await regVerify.POST(
          new Request("https://nopaiseh.com/api/auth/register/verify", {
            method: "POST",
            headers: { origin: "https://evil.example" },
            body: JSON.stringify({}),
          }),
        )
      ).status,
    ).toBe(403);

    expect(
      (
        await itemsGet.GET(
          new Request("https://nopaiseh.com/api/items", {
            headers: { origin: "https://evil.example" },
          }),
        )
      ).status,
    ).toBe(403);

    expect(
      (
        await dashGet.GET(
          new Request("https://nopaiseh.com/api/dashboard"),
        )
      ).status,
    ).toBe(403);
  });
});

describe("VAPT-05: strict public static asset filename allow-list", () => {
  it("allows valid brand assets and blocks uppercase/encoded traversal", () => {
    expect(isPublicStaticAsset("/brand/icon-192.png")).toBe(true);
    expect(isPublicStaticAsset("/brand/nopaiseh-full-on-dark.svg")).toBe(true);
    expect(isPublicStaticAsset("/brand/%2E%2E/secret.png")).toBe(false);
    expect(isPublicStaticAsset("/brand/a%2Fb.png")).toBe(false);
    expect(isPublicStaticAsset("/brand/sub/icon.png")).toBe(false);
    expect(isPublicStaticAsset("/brand/..foo.png")).toBe(false);
  });
});

describe("VAPT-06: atomic section patch RPC", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
  });

  it("calls apply_agent_dashboard_section_patch RPC and maps XJ409 to 409", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "XJ409", message: "non-empty" },
    });
    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => undefined,
    }));
    vi.doMock("@/lib/agent-service", () => ({
      resolveAgentFromRequest: async () => ({
        ok: true,
        agent: {
          agentId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          tokenId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          tokenHash: "h",
        },
      }),
    }));
    vi.doMock("@/lib/dashboard/writers", () => ({
      assertAgentTokenIsCategoryWriter: async () => ({ ok: true }),
    }));
    vi.doMock("@/lib/supabase/server", () => ({
      getServiceClient: () => ({
        from: (table: string) => {
          if (table === "dashboard_sections") {
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: "11111111-1111-4111-8111-111111111111",
                      category: "cpf",
                      sort_order: 0,
                      agent_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
                      created_at: "2026-01-01T00:00:00Z",
                      updated_at: "2026-01-01T00:00:00Z",
                    },
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === "dashboard_blocks") {
            return {
              select: () => ({
                eq: () => ({
                  limit: async () => ({ data: [], error: null }),
                }),
              }),
            };
          }
          throw new Error(`unexpected table ${table}`);
        },
        rpc,
      }),
    }));

    const { PATCH } = await import(
      "@/app/api/agent/dashboard/sections/[id]/route"
    );
    const res = await PATCH(
      new Request(
        "https://nopaiseh.com/api/agent/dashboard/sections/11111111-1111-4111-8111-111111111111",
        {
          method: "PATCH",
          headers: {
            authorization: "Bearer xjg_at_test",
            "content-type": "application/json",
          },
          body: JSON.stringify({ category: "bank" }),
        },
      ),
      { params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }) },
    );
    expect(rpc).toHaveBeenCalledWith(
      "apply_agent_dashboard_section_patch",
      expect.objectContaining({
        p_section_id: "11111111-1111-4111-8111-111111111111",
        p_touch_category: true,
        p_category: "bank",
      }),
    );
    expect(res.status).toBe(409);
  });

  it("maps XJ403 -> 403 and XJ404 -> 404 from apply_agent_dashboard_section_patch", async () => {
    for (const [code, expectedStatus] of [
      ["XJ403", 403],
      ["XJ404", 404],
    ] as const) {
      vi.resetModules();
      const rpc = vi.fn().mockResolvedValue({
        data: null,
        error: { code, message: "err" },
      });
      vi.doMock("@/lib/require-request", () => ({
        requireRequest: async () => undefined,
      }));
      vi.doMock("@/lib/agent-service", () => ({
        resolveAgentFromRequest: async () => ({
          ok: true,
          agent: {
            agentId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            tokenId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            tokenHash: "h",
          },
        }),
      }));
      vi.doMock("@/lib/dashboard/writers", () => ({
        assertAgentTokenIsCategoryWriter: async () => ({ ok: true }),
      }));
      vi.doMock("@/lib/supabase/server", () => ({
        getServiceClient: () => ({
          from: () => ({
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: "11111111-1111-4111-8111-111111111111",
                    category: "cpf",
                    sort_order: 0,
                    agent_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
                    created_at: "2026-01-01T00:00:00Z",
                    updated_at: "2026-01-01T00:00:00Z",
                  },
                  error: null,
                }),
              }),
            }),
          }),
          rpc,
        }),
      }));

      const { PATCH } = await import(
        "@/app/api/agent/dashboard/sections/[id]/route"
      );
      const res = await PATCH(
        new Request(
          "https://nopaiseh.com/api/agent/dashboard/sections/11111111-1111-4111-8111-111111111111",
          {
            method: "PATCH",
            headers: {
              authorization: "Bearer xjg_at_test",
              "content-type": "application/json",
            },
            body: JSON.stringify({ sort_order: 2 }),
          },
        ),
        {
          params: Promise.resolve({
            id: "11111111-1111-4111-8111-111111111111",
          }),
        },
      );
      expect(res.status).toBe(expectedStatus);
    }
  });
});

describe("VAPT-07: reply_text encryption & NRIC guard on items", () => {
  beforeEach(() => {
    process.env.FIELD_ENCRYPTION_KEY = TEST_KEY;
    resetFieldKeyringCache();
  });

  afterEach(() => {
    delete process.env.FIELD_ENCRYPTION_KEY;
    delete process.env.FIELD_ENCRYPTION_STRICT;
    resetFieldKeyringCache();
  });

  it("encrypts and decrypts reply_text with AAD bound to item_id and preserves legacy plaintext", () => {
    const itemId = "11111111-1111-4111-8111-111111111111";
    const ct = encryptItemEventReplyText(itemId, "approved with note");
    expect(ct).not.toBeNull();
    expect(isEncryptedEnvelope(ct!)).toBe(true);

    const decrypted = decryptItemEventReplyText({
      item_id: itemId,
      reply_text: ct,
    });
    expect(decrypted.reply_text).toBe("approved with note");

    // Swapping ciphertext to another item_id fails AAD verification.
    const swapped = decryptItemEventReplyText({
      item_id: "22222222-2222-4222-8222-222222222222",
      reply_text: ct,
    });
    expect(swapped.reply_text).toBe("[无法解密]");

    // Legacy immutable plaintext survives even under FIELD_ENCRYPTION_STRICT=1.
    process.env.FIELD_ENCRYPTION_STRICT = "1";
    const legacy = decryptItemEventReplyText({
      item_id: itemId,
      reply_text: "legacy plaintext reply",
    });
    expect(legacy.reply_text).toBe("legacy plaintext reply");
  });

  it("rejects Singapore NRIC in POST /api/agent/items", async () => {
    vi.resetModules();
    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => undefined,
    }));
    vi.doMock("@/lib/agent-service", () => ({
      resolveAgentFromRequest: async () => ({
        ok: true,
        agent: {
          agentId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          tokenId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          tokenHash: "h",
        },
      }),
    }));
    vi.doMock("@/lib/supabase/server", () => ({
      getServiceClient: () => ({}),
    }));

    const { POST } = await import("@/app/api/agent/items/route");
    const res = await POST(
      new Request("https://nopaiseh.com/api/agent/items", {
        method: "POST",
        headers: {
          authorization: "Bearer xjg_at_test",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          kind: "todo",
          title: "NRIC S1234567A check",
        }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("POST /api/items/:id/decision sends encrypted p_reply_text to RPC and returns decrypted plaintext", async () => {
    vi.resetModules();
    process.env.FIELD_ENCRYPTION_KEY = TEST_KEY;
    process.env.CONTENT_HASH_KEY = TEST_KEY;
    process.env.WEBAUTHN_ORIGINS = "https://nopaiseh.com";
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
    resetFieldKeyringCache();

    const itemId = "11111111-1111-4111-8111-111111111111";
    const { computeContentHash } = await import("@/lib/content-hash");
    const { encryptItemSensitiveFields } = await import("@/lib/crypto/fields-core");
    const hash = computeContentHash({
      kind: "approval",
      title: "Buy flight",
      body: "Details",
      options: [],
      source_url: null,
      due_at: null,
    });
    const encryptedItem = encryptItemSensitiveFields({
      id: itemId,
      kind: "approval",
      agent_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      project: "",
      title: "Buy flight",
      body: "Details",
      options: [],
      due_at: null,
      source_url: null,
      status: "open",
      content_hash: hash,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
      last_activity_at: "2026-01-01T00:00:00Z",
      result_read_at: null,
    });

    const requireSessionSpy = vi.fn().mockResolvedValue({ ok: true });
    const rpcSpy = vi.fn().mockImplementation(
      async (_name: string, args: { p_reply_text: string | null }) => ({
        data: {
          item: { ...encryptedItem, status: "approved" },
          event: {
            id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
            item_id: itemId,
            actor_type: "user",
            agent_id: null,
            action: "approve",
            option_key: null,
            reply_text: args.p_reply_text,
            credential_id: "cred-secret",
            verified_at: "2026-01-01T00:00:00Z",
            content_hash: hash,
            created_at: "2026-01-01T00:00:00Z",
          },
        },
        error: null,
      }),
    );

    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => undefined,
    }));
    vi.doMock("@/lib/auth-guard", () => ({
      requireSession: requireSessionSpy,
    }));
    vi.doMock("@/lib/passkey-step-up", () => ({
      consumePasskeyAssertion: async () => ({
        ok: true,
        credentialId: "cred-secret",
      }),
    }));
    vi.doMock("@/lib/supabase/server", () => ({
      getServiceClient: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              is: () => ({
                maybeSingle: async () => ({
                  data: { ...encryptedItem, agents: { archived_at: null } },
                  error: null,
                }),
              }),
            }),
          }),
        }),
        rpc: rpcSpy,
      }),
    }));

    const { POST } = await import("@/app/api/items/[id]/decision/route");
    const res = await POST(
      new Request(`https://nopaiseh.com/api/items/${itemId}/decision`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://nopaiseh.com",
        },
        body: JSON.stringify({
          action: "approve",
          content_hash: hash,
          reply_text: "go ahead with booking",
          challenge_id: "22222222-2222-4222-8222-222222222222",
          assertion: { id: "cred-secret" },
        }),
      }),
      { params: Promise.resolve({ id: itemId }) },
    );

    expect(res.status).toBe(200);
    expect(requireSessionSpy).toHaveBeenCalledWith({ freshRevocation: true });
    expect(rpcSpy).toHaveBeenCalledTimes(1);
    const rpcArgs = rpcSpy.mock.calls[0]![1] as { p_reply_text: string };
    expect(rpcArgs.p_reply_text).not.toBe("go ahead with booking");
    expect(isEncryptedEnvelope(rpcArgs.p_reply_text)).toBe(true);

    const body = (await res.json()) as {
      event: { reply_text: string; credential_id?: string };
    };
    expect(body.event.reply_text).toBe("go ahead with booking");
    expect(body.event.credential_id).toBeUndefined();
    delete process.env.CONTENT_HASH_KEY;
  });

  it("GET /api/agent/inbox and loadItemDetail return decrypted reply_text", async () => {
    vi.resetModules();
    process.env.FIELD_ENCRYPTION_KEY = TEST_KEY;
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
    resetFieldKeyringCache();

    const itemId = "11111111-1111-4111-8111-111111111111";
    const agentId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const { encryptItemSensitiveFields } = await import("@/lib/crypto/fields-core");
    const encryptedItem = encryptItemSensitiveFields({
      id: itemId,
      kind: "approval",
      agent_id: agentId,
      project: "",
      title: "T",
      body: "B",
      options: [],
      due_at: null,
      source_url: null,
      status: "approved",
      content_hash: "a".repeat(64),
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
      last_activity_at: "2026-01-01T00:00:00Z",
      result_read_at: null,
    });
    const encryptedReply = encryptItemEventReplyText(itemId, "secret owner reply");
    const eventRow = {
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      item_id: itemId,
      actor_type: "user",
      agent_id: null,
      action: "approve",
      option_key: null,
      reply_text: encryptedReply,
      verified_at: "2026-01-01T00:00:00Z",
      content_hash: "a".repeat(64),
      created_at: "2026-01-01T00:00:00Z",
    };

    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => undefined,
    }));
    vi.doMock("@/lib/auth-guard", () => ({
      requireSession: async () => ({ ok: true }),
    }));
    vi.doMock("@/lib/agent-service", () => ({
      resolveAgentFromRequest: async () => ({
        ok: true,
        agent: {
          agentId,
          tokenId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          tokenHash: "h",
        },
      }),
    }));
    vi.doMock("@/lib/supabase/server", () => ({
      getServiceClient: () => ({
        from: (table: string) => {
          if (table === "items") {
            return {
              select: () => ({
                eq: () => ({
                  in: () => ({
                    order: () => ({
                      order: () => ({
                        limit: async () => ({
                          data: [encryptedItem],
                          error: null,
                        }),
                      }),
                    }),
                  }),
                  maybeSingle: async () => ({
                    data: encryptedItem,
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === "item_events") {
            return {
              select: () => ({
                in: () => ({
                  in: () => ({
                    order: async () => ({ data: [eventRow], error: null }),
                  }),
                  eq: async () => ({ data: [eventRow], error: null }),
                }),
                eq: () => ({
                  order: async () => ({ data: [eventRow], error: null }),
                }),
              }),
            };
          }
          if (table === "agents") {
            return {
              select: () => ({
                is: async () => ({
                  data: [
                    {
                      id: agentId,
                      slug: "alpha",
                      name: "Alpha",
                      area: "ops",
                      bot_id: null,
                      created_at: "2026-01-01T00:00:00Z",
                      archived_at: null,
                      sort_order: 0,
                    },
                  ],
                  error: null,
                }),
              }),
            };
          }
          throw new Error(`unexpected table ${table}`);
        },
      }),
    }));

    const { GET: inboxGet } = await import("@/app/api/agent/inbox/route");
    const inboxRes = await inboxGet(
      new Request("https://nopaiseh.com/api/agent/inbox", {
        headers: { authorization: "Bearer xjg_at_test" },
      }),
    );
    expect(inboxRes.status).toBe(200);
    const inboxJson = (await inboxRes.json()) as {
      items: Array<{ decisions: Array<{ reply_text: string }> }>;
    };
    expect(inboxJson.items[0]?.decisions[0]?.reply_text).toBe(
      "secret owner reply",
    );

    const { loadItemDetail } = await import("@/lib/read/data");
    const detail = await loadItemDetail(itemId);
    expect(detail?.events[0]?.reply_text).toBe("secret owner reply");
  });
});

describe("VAPT-08: discoverable credentials on unauthenticated GET /api/auth/options", () => {
  it("does not expose credential_id in allowCredentials", async () => {
    vi.resetModules();
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
    process.env.WEBAUTHN_RP_ID = "nopaiseh.com";
    process.env.WEBAUTHN_ORIGINS = "https://nopaiseh.com";

    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => undefined,
    }));
    vi.doMock("@/lib/login-service", () => ({
      assertNotLocked: async () => ({ ok: true }),
    }));
    vi.doMock("@/lib/supabase/server", () => ({
      getServiceClient: () => ({
        rpc: async () => ({ data: true, error: null }),
        from: (table: string) => {
          if (table === "webauthn_credentials") {
            return {
              select: () => ({
                limit: async () => ({
                  data: [{ credential_id: "secret-cred-id" }],
                  error: null,
                }),
              }),
            };
          }
          if (table === "webauthn_challenges") {
            return {
              insert: () => ({
                select: () => ({
                  single: async () => ({
                    data: { id: "11111111-1111-4111-8111-111111111111" },
                    error: null,
                  }),
                }),
              }),
            };
          }
          throw new Error(`unexpected table ${table}`);
        },
      }),
    }));

    const { GET } = await import("@/app/api/auth/options/route");
    const res = await GET(new Request("https://nopaiseh.com/api/auth/options"));
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      options: { allowCredentials?: unknown[] };
    };
    expect(json.options.allowCredentials ?? []).toEqual([]);
    expect(JSON.stringify(json)).not.toContain("secret-cred-id");
  });
});
