import { beforeEach, describe, expect, it, vi } from "vitest";

describe("session revocation not-revoked cache", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
  });

  it("caches active results briefly and never serves revoked from that cache", async () => {
    vi.useFakeTimers();
    const maybeSingle = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValue({
        data: { jti: "jti-1" },
        error: null,
      });

    vi.doMock("@/lib/supabase/server", () => ({
      getServiceClient: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle,
            }),
          }),
        }),
      }),
    }));

    const {
      checkSessionJtiRevocation,
      invalidateSessionJtiCache,
      resetSessionJtiCache,
      SESSION_NOT_REVOKED_CACHE_TTL_MS,
    } = await import("@/lib/session-revocation");
    resetSessionJtiCache();

    expect(await checkSessionJtiRevocation("jti-1")).toEqual({
      status: "active",
    });
    expect(maybeSingle).toHaveBeenCalledTimes(1);

    // Cache hit — no second DB call.
    expect(await checkSessionJtiRevocation("jti-1")).toEqual({
      status: "active",
    });
    expect(maybeSingle).toHaveBeenCalledTimes(1);

    invalidateSessionJtiCache("jti-1");
    expect(await checkSessionJtiRevocation("jti-1")).toEqual({
      status: "revoked",
    });
    expect(maybeSingle).toHaveBeenCalledTimes(2);

    // Revoked must not be remembered as active.
    expect(await checkSessionJtiRevocation("jti-1")).toEqual({
      status: "revoked",
    });
    expect(maybeSingle).toHaveBeenCalledTimes(3);

    vi.advanceTimersByTime(SESSION_NOT_REVOKED_CACHE_TTL_MS + 1);
    vi.useRealTimers();
  });
});
