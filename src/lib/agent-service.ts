import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  authenticateAgentToken,
  extractBearerToken,
  type AuthenticatedAgent,
} from "@/lib/agent-auth";
import { hashAgentToken } from "@/lib/crypto";
import { invokeRateLimitCheck } from "@/lib/db-rate-limit";
import { sanitizeRateLimitIp } from "@/lib/http";
import {
  checkRateLimit,
  peekRateLimit,
  type RateLimitResult,
} from "@/lib/rate-limit";

export { sanitizeRateLimitIp };

/** Shared with DB `rate_limit_check` and the in-process invalid precheck. */
export const AGENT_RATE_LIMIT_PER_MINUTE = 60;
export const AGENT_RATE_WINDOW_SECONDS = 60;
export const AGENT_RATE_LIMIT_PER_DAY = 1000;
export const AGENT_RATE_DAY_WINDOW_SECONDS = 86_400;
/** Prefix for unknown / revoked / otherwise invalid bearer tokens (IP-scoped). */
export const AGENT_INVALID_RATE_KEY_PREFIX = "agent:invalid";

function fallbackInProcess(key: string): RateLimitResult {
  return checkRateLimit(
    key,
    AGENT_RATE_LIMIT_PER_MINUTE,
    AGENT_RATE_WINDOW_SECONDS * 1000,
  );
}

/** Per-caller invalid-token bucket (never a shared global invalid key). */
export function agentInvalidRateKey(clientIp?: string | null): string {
  return `${AGENT_INVALID_RATE_KEY_PREFIX}:${sanitizeRateLimitIp(clientIp)}`;
}

function peekInvalidMemory(
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  return peekRateLimit(
    key,
    AGENT_RATE_LIMIT_PER_MINUTE,
    AGENT_RATE_WINDOW_SECONDS * 1000,
    now,
  );
}

function bumpInvalidMemory(
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  return checkRateLimit(
    key,
    AGENT_RATE_LIMIT_PER_MINUTE,
    AGENT_RATE_WINDOW_SECONDS * 1000,
    now,
  );
}

/**
 * Cross-instance limiter via `rate_limit_check`.
 * On RPC failure or timeout, falls back to the in-process Map (never fail-open),
 * unless `memoryFallback` is provided (used when the invalid bucket was already bumped).
 */
async function checkAgentRateLimit(
  supabase: SupabaseClient,
  key: string,
  memoryFallback?: RateLimitResult,
): Promise<RateLimitResult> {
  const fallbackOrMemory = (): RateLimitResult => {
    console.warn(
      "agent rate limit rpc unavailable; falling back to in-process limiter",
    );
    return memoryFallback ?? fallbackInProcess(key);
  };

  // Distinct keys per window avoid primary-key collision at UTC 00:00:00–00:00:59
  // where floor(epoch/60)*60 === floor(epoch/86400)*86400.
  const minute = await invokeRateLimitCheck(
    supabase,
    `${key}:1m`,
    AGENT_RATE_LIMIT_PER_MINUTE,
    AGENT_RATE_WINDOW_SECONDS,
  );
  if (minute === "error") {
    return fallbackOrMemory();
  }
  if (!minute.allowed) {
    return minute;
  }

  const day = await invokeRateLimitCheck(
    supabase,
    `${key}:1d`,
    AGENT_RATE_LIMIT_PER_DAY,
    AGENT_RATE_DAY_WINDOW_SECONDS,
  );
  if (day === "error") {
    return fallbackOrMemory();
  }
  if (!day.allowed) {
    return day;
  }

  return {
    allowed: true,
    remaining: Math.min(minute.remaining, day.remaining),
    retryAfterSeconds: minute.retryAfterSeconds,
  };
}

export async function resolveAgentFromRequest(
  supabase: SupabaseClient,
  authorizationHeader: string | null,
  clientIp?: string | null,
): Promise<
  | { ok: true; agent: AuthenticatedAgent }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const raw = extractBearerToken(authorizationHeader);
  if (!raw) {
    return { ok: false, status: 401, error: "missing bearer token" };
  }

  const tokenHash = hashAgentToken(raw);
  const now = Date.now();
  const invalidKey = agentInvalidRateKey(clientIp);

  // Cheap in-process per-IP precheck before the token-table lookup: when this
  // instance already knows the IP's invalid bucket is exhausted, skip the DB
  // round-trip. Valid tokens from other IPs (or after the window) are unaffected.
  const peeked = peekInvalidMemory(invalidKey, now);
  if (!peeked.allowed) {
    return {
      ok: false,
      status: 429,
      error: "rate limit exceeded",
      retryAfterSeconds: peeked.retryAfterSeconds,
    };
  }

  const { data, error } = await supabase
    .from("agent_tokens")
    .select("id, agent_id, token_hash, revoked_at, agents!inner(archived_at)")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error) {
    return { ok: false, status: 500, error: "token lookup failed" };
  }

  // Fail closed: only a plain object with archived_at === null is active.
  // Arrays / missing / unexpected shapes → reject (treat as invalid token).
  const agentsJoin = data
    ? (
        data as {
          agents?:
            | { archived_at?: string | null }
            | { archived_at?: string | null }[]
            | null;
        }
      ).agents
    : null;
  const agentActive =
    !!agentsJoin &&
    !Array.isArray(agentsJoin) &&
    typeof agentsJoin === "object" &&
    agentsJoin.archived_at === null;

  const agent =
    data && agentActive
      ? authenticateAgentToken(raw, [
          {
            id: data.id,
            agent_id: data.agent_id,
            token_hash: data.token_hash,
            revoked_at: data.revoked_at,
          },
        ])
      : null;

  if (!agent) {
    // Bump the local per-IP invalid bucket (feeds the next request's precheck),
    // then the DB RPC. Pass the bump result as RPC fallback so we do not
    // double-increment the same in-process key.
    const memoryRate = bumpInvalidMemory(invalidKey, now);
    const rate = await checkAgentRateLimit(supabase, invalidKey, memoryRate);
    if (!rate.allowed) {
      return {
        ok: false,
        status: 429,
        error: "rate limit exceeded",
        retryAfterSeconds: rate.retryAfterSeconds,
      };
    }
    return {
      ok: false,
      status: 401,
      error: "invalid token",
    };
  }

  const rate = await checkAgentRateLimit(supabase, `agent:${tokenHash}`);
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: "rate limit exceeded",
      retryAfterSeconds: rate.retryAfterSeconds,
    };
  }

  return { ok: true, agent };
}
