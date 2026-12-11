import { requireSession } from "@/lib/auth-guard";
import { jsonError, jsonOk } from "@/lib/http";
import { assertSameOriginGet } from "@/lib/origin";
import { getServiceClient } from "@/lib/supabase/server";
import { requireRequest } from "@/lib/require-request";

export async function GET(request: Request) {
  await requireRequest();
  const origin = assertSameOriginGet(request);
  if (!origin.ok) {
    return jsonError(403, origin.error);
  }
  const session = await requireSession();
  if (!session.ok) {
    return jsonError(session.status, session.error);
  }

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("daily_summaries")
    .select("*")
    .order("date", { ascending: false })
    .limit(30);

  if (error) {
    return jsonError(500, "failed to load summaries");
  }

  return jsonOk({ summaries: data ?? [] });
}
