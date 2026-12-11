import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  checkRateLimit,
  type RateLimitResult,
} from "@/lib/rate-limit";

export const DB_RATE_RPC_TIMEOUT_MS = 1500;

type DbRateLimitRow = {
  allowed?: boolean;
  remaining?: number;
  retry_after_seconds?: number;
};

/**
 * Parse `rate_limit_check` jsonb into a RateLimitResult.
 * Shared by owner/register limiters and agent dual-window limiters.
 */
export function parseDbRateLimitResult(
  data: unknown,
  fallbackRetryAfterSeconds: number,
): RateLimitResult | null {
  if (!data || typeof data !== "object") {
    return null;
  }
  const row = data as DbRateLimitRow;
  if (typeof row.allowed !== "boolean") {
    return null;
  }
  return {
    allowed: row.allowed,
    remaining:
      typeof row.remaining === "number" && Number.isFinite(row.remaining)
        ? Math.max(0, row.remaining)
        : 0,
    retryAfterSeconds:
      typeof row.retry_after_seconds === "number" &&
      Number.isFinite(row.retry_after_seconds)
        ? Math.max(1, Math.ceil(row.retry_after_seconds))
        : fallbackRetryAfterSeconds,
  };
}

/**
 * Invoke `rate_limit_check` with a timeout.
 * Returns `"error"` on RPC failure / timeout / unexpected shape (never throws).
 */
export async function invokeRateLimitCheck(
  supabase: SupabaseClient,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult | "error"> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), DB_RATE_RPC_TIMEOUT_MS);
  try {
    const builder = supabase.rpc("rate_limit_check", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    }) as {
      abortSignal?: (signal: AbortSignal) => PromiseLike<{
        data: unknown;
        error: unknown;
      }>;
    } & PromiseLike<{ data: unknown; error: unknown }>;

    const { data, error } =
      typeof builder.abortSignal === "function"
        ? await builder.abortSignal(ac.signal)
        : await builder;
    if (error) {
      return "error";
    }
    return parseDbRateLimitResult(data, windowSeconds) ?? "error";
  } catch {
    return "error";
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Cross-instance limiter via `rate_limit_check`.
 * On RPC failure or timeout, falls back to the in-process Map (never fail-open).
 */
export async function checkDbRateLimit(
  supabase: SupabaseClient,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const result = await invokeRateLimitCheck(
    supabase,
    key,
    limit,
    windowSeconds,
  );
  if (result === "error") {
    console.warn(
      "rate_limit_check rpc unavailable; falling back to in-process limiter",
    );
    return checkRateLimit(key, limit, windowSeconds * 1000);
  }
  return result;
}
