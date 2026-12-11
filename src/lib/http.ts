import { NextResponse } from "next/server";

export function jsonError(
  status: number,
  error: string,
  extra?: Record<string, unknown>,
): NextResponse {
  const init: ResponseInit = { status };
  if (
    status === 429 &&
    typeof extra?.retryAfterSeconds === "number" &&
    Number.isFinite(extra.retryAfterSeconds)
  ) {
    init.headers = {
      "Retry-After": String(
        Math.max(1, Math.ceil(extra.retryAfterSeconds)),
      ),
    };
  }
  return NextResponse.json({ error, ...extra }, init);
}

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, init);
}

/** Success JSON with Cache-Control: no-store (decrypted / sensitive bodies). */
export function jsonOkNoStore<T>(
  data: T,
  init?: ResponseInit,
): NextResponse {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store");
  return NextResponse.json(data, { ...init, headers });
}

/**
 * Expand IPv6 (including `::`) to 8 hextets, or null if not a plain IPv6.
 * IPv4-mapped / zone-index forms fall through to the generic sanitizer.
 */
function expandIpv6(ip: string): string[] | null {
  const bare = ip.split("%")[0]!.replace(/^\[|\]$/g, "").toLowerCase();
  if (!bare.includes(":") || bare.includes(".")) {
    return null;
  }
  const sides = bare.split("::");
  if (sides.length > 2) {
    return null;
  }
  const head = sides[0] ? sides[0].split(":").filter(Boolean) : [];
  const tail =
    sides.length === 2 && sides[1] ? sides[1].split(":").filter(Boolean) : [];
  const missing = 8 - head.length - tail.length;
  if (missing < 0 || (sides.length === 1 && head.length !== 8)) {
    return null;
  }
  const full = [...head, ...Array(Math.max(0, missing)).fill("0"), ...tail];
  if (full.length !== 8 || full.some((h) => !/^[0-9a-f]{1,4}$/.test(h))) {
    return null;
  }
  return full.map((h) => h.padStart(4, "0"));
}

const NORMALIZED_IPV6_PREFIX_RE =
  /^[0-9a-f]{4}:[0-9a-f]{4}:[0-9a-f]{4}:[0-9a-f]{4}\/64$/;

/**
 * Sanitize client IP for rate-limit / lockout bucket keys.
 * IPv6 addresses are bucketed by /64 (first four hextets) so an attacker
 * cannot rotate host bits within a /64 allocation. Idempotent.
 */
export function sanitizeRateLimitIp(ip: string | undefined | null): string {
  const raw = (ip ?? "unknown").trim() || "unknown";
  if (NORMALIZED_IPV6_PREFIX_RE.test(raw)) {
    return raw;
  }
  const hextets = expandIpv6(raw);
  if (hextets) {
    return `${hextets.slice(0, 4).join(":")}/64`;
  }
  return raw.replace(/[^a-zA-Z0-9:._-]/g, "_").slice(0, 128);
}

export function clientIp(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    return sanitizeRateLimitIp(vercelForwarded.split(",")[0]?.trim());
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return sanitizeRateLimitIp(realIp);
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return sanitizeRateLimitIp(forwarded.split(",")[0]?.trim());
  }
  return "unknown";
}

export const NOINDEX_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
} as const;
