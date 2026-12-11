import "server-only";

import { getServiceClient } from "@/lib/supabase/server";

/**
 * Whether this session jti was recorded at logout (or equivalent revoke).
 * Used by requireSession and by proxy before sliding renewal.
 */
export async function isSessionJtiRevoked(jti: string): Promise<boolean> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return false;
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
        return false;
      }
      // Fail closed on other DB errors in production runtime.
      return process.env.NODE_ENV === "production";
    }
    return Boolean(data);
  } catch {
    return process.env.NODE_ENV === "production";
  }
}
