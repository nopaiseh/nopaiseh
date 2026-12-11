import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeJwt } from "jose";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  verifySessionToken,
} from "@/lib/session";

const SECRET = "test-session-secret-at-least-32-chars!!";
const ORIGIN = "https://nopaiseh.com";

describe("revoked session must never renew", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.SESSION_SECRET = SECRET;
    process.env.WEBAUTHN_ORIGINS = ORIGIN;
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
  });

  function mockCookies(token: string | undefined) {
    vi.doMock("next/headers", () => ({
      cookies: async () => ({
        get: (name: string) =>
          name === SESSION_COOKIE_NAME && token
            ? { value: token }
            : undefined,
      }),
    }));
  }

  function mockRevocation(
    status: "active" | "revoked" | "unavailable",
  ) {
    vi.doMock("@/lib/session-revocation", () => ({
      checkSessionJtiRevocation: async () => ({ status }),
      isSessionJtiRevoked: async () => status === "revoked",
      invalidateSessionJtiCache: () => {},
      resetSessionJtiCache: () => {},
    }));
  }

  it("POST /api/auth/session rejects a revoked jti and does not set a renewed cookie", async () => {
    const token = await createSessionToken();
    const jti = decodeJwt(token).jti;
    expect(typeof jti).toBe("string");

    mockCookies(token);
    mockRevocation("revoked");
    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => {},
    }));

    const { POST } = await import("@/app/api/auth/session/route");
    const res = await POST(
      new Request("https://nopaiseh.com/api/auth/session", {
        method: "POST",
        headers: { origin: ORIGIN },
      }),
    );
    expect(res.status).toBe(401);

    const setCookie = res.headers.getSetCookie?.() ?? [];
    expect(
      setCookie.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`)) ||
        Boolean(res.headers.get("set-cookie")?.includes(SESSION_COOKIE_NAME)),
    ).toBe(false);
  });

  it("GET /api/auth/session rejects a revoked jti", async () => {
    const token = await createSessionToken();
    mockCookies(token);
    mockRevocation("revoked");
    vi.doMock("@/lib/require-request", () => ({
      requireRequest: async () => {},
    }));

    const { GET } = await import("@/app/api/auth/session/route");
    const res = await GET(
      new Request("https://nopaiseh.com/api/auth/session", {
        method: "GET",
        headers: { origin: ORIGIN },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("proxy does not renew a revoked session and clears the cookie", async () => {
    const token = await createSessionToken();
    expect(await verifySessionToken(token)).not.toBeNull();

    mockRevocation("revoked");
    const { proxy } = await import("@/proxy");
    const nextRequest = {
      nextUrl: new URL("http://localhost/pending"),
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE_NAME ? { value: token } : undefined,
      },
      url: "http://localhost/pending",
      headers: new Headers(),
    } as unknown as import("next/server").NextRequest;

    const res = await proxy(nextRequest);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/login");

    const setCookie = res.headers.getSetCookie?.() ?? [];
    const cookieLine =
      setCookie.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`)) ??
      res.headers.get("set-cookie") ??
      "";
    expect(cookieLine).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(cookieLine.toLowerCase()).toMatch(/max-age=0/);
  });

  it("proxy still renews a live (non-revoked) session", async () => {
    const token = await createSessionToken();
    mockRevocation("active");
    const { proxy } = await import("@/proxy");
    const nextRequest = {
      nextUrl: new URL("http://localhost/pending"),
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE_NAME ? { value: token } : undefined,
      },
      url: "http://localhost/pending",
      headers: new Headers(),
    } as unknown as import("next/server").NextRequest;

    const res = await proxy(nextRequest);
    expect(res.status).toBe(200);
    const setCookie = res.headers.getSetCookie?.() ?? [];
    expect(
      setCookie.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`)) ||
        Boolean(res.headers.get("set-cookie")?.includes(SESSION_COOKIE_NAME)),
    ).toBe(true);
  });

  it("proxy skips renewal on revocation check failure without clearing the cookie", async () => {
    const token = await createSessionToken();
    mockRevocation("unavailable");
    const { proxy } = await import("@/proxy");
    const nextRequest = {
      nextUrl: new URL("http://localhost/pending"),
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE_NAME ? { value: token } : undefined,
      },
      url: "http://localhost/pending",
      headers: new Headers(),
    } as unknown as import("next/server").NextRequest;

    const res = await proxy(nextRequest);
    // Request is allowed through (not logged out on a DB blip)...
    expect(res.status).toBe(200);
    // ...but the session cookie must not be cleared or renewed.
    const setCookie = res.headers.getSetCookie?.() ?? [];
    expect(
      setCookie.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`)) ||
        Boolean(res.headers.get("set-cookie")?.includes(SESSION_COOKIE_NAME)),
    ).toBe(false);
  });
});
