import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ApiError } from "@/types/api";

const fail = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiError, { status });

/** Scaffold: rejects anonymous callers, then reports 501 until implemented. */
export async function notImplemented() {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims) return fail(401, "unauthorized", "Sign in required");
    return fail(501, "not_implemented", "Not implemented yet");
  } catch (error) {
    console.error(error);
    return fail(500, "server_error", "Something went wrong");
  }
}
