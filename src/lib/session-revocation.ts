import "server-only";

import { getServiceClient } from "@/lib/supabase/server";

/**
 * Positive ("not revoked") cache TTL per instance.
 * Revocation takes effect within up to about 10 seconds across instances
 * (sensitive write routes may bypass this cache via `{ bypassCache: true }`).
 */
export const SESSION_NOT_REVOKED_CACHE_TTL_MS = 10_000;

export type SessionRevocationCheck =
  | { status: "active" }
  | { status: "revoked" }
  | { status: "unavailable" };

/** jti → expiresAt for confirmed-active sessions on this instance only. */
const notRevokedUntil = new Map<string, number>();

function pruneNotRevokedCache(now: number): void {
  for (const [jti, expiresAt] of notRevokedUntil) {
    if (expiresAt <= now) {
      notRevokedUntil.delete(jti);
    }
  }
}

function rememberNotRevoked(jti: string, now: number = Date.now()): void {
  pruneNotRevokedCache(now);
  notRevokedUntil.set(jti, now + SESSION_NOT_REVOKED_CACHE_TTL_MS);
}

/** Drop a cached active entry (logout / confirmed revoke on this instance). */
export function invalidateSessionJtiCache(jti: string): void {
  notRevokedUntil.delete(jti);
}

/** 测试用：清空本实例 not-revoked 缓存。 */
export function resetSessionJtiCache(): void {
  notRevokedUntil.clear();
}

/**
 * Revocation lookup for session jti.
 * - `active`: confirmed not in revoked_sessions (may be served from short TTL cache)
 * - `revoked`: confirmed present in revoked_sessions (never cached as active)
 * - `unavailable`: DB/table error — callers must not treat this as logout
 */
export async function checkSessionJtiRevocation(
  jti: string,
  now: number = Date.now(),
  options?: { bypassCache?: boolean },
): Promise<SessionRevocationCheck> {
  if (!options?.bypassCache) {
    const cachedUntil = notRevokedUntil.get(jti);
    if (cachedUntil !== undefined) {
      if (cachedUntil > now) {
        return { status: "active" };
      }
      notRevokedUntil.delete(jti);
    }
  }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { status: "active" };
  }
  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from("revoked_sessions")
      .select("jti")
      .eq("jti", jti)
      .maybeSingle();
    if (error) {
      const code = (error as { code?: string }).code;
      // During simultaneous code + migration rollout, if revoked_sessions does not
      // exist yet (Postgres 42P01 / PostgREST PGRST205), avoid locking the owner
      // out of the entire site until the migration finishes.
      if (code === "42P01" || code === "PGRST205") {
        console.error(
          "[auth] revoked_sessions table missing; skipping revocation check until migration applies",
          { code },
        );
        rememberNotRevoked(jti, now);
        return { status: "active" };
      }
      console.error("[auth] revoked_sessions lookup failed", { code });
      return { status: "unavailable" };
    }
    if (data) {
      invalidateSessionJtiCache(jti);
      return { status: "revoked" };
    }
    rememberNotRevoked(jti, now);
    return { status: "active" };
  } catch (err) {
    console.error("[auth] revoked_sessions lookup threw", {
      name: err instanceof Error ? err.name : "unknown",
    });
    return { status: "unavailable" };
  }
}

/**
 * True only when the jti is confirmed revoked.
 * DB blips return false — callers that need fail-closed should use
 * {@link checkSessionJtiRevocation} and handle `unavailable` themselves.
 */
export async function isSessionJtiRevoked(jti: string): Promise<boolean> {
  const check = await checkSessionJtiRevocation(jti);
  return check.status === "revoked";
}
