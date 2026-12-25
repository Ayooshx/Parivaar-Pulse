import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Only same-site paths, to prevent open redirects. */
export const safeNext = (v: unknown) =>
  typeof v === "string" && /^\/(?![/\\])[\w\-/]*$/.test(v) ? v : "/dashboard";

export async function requireUser(next = "/dashboard") {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, userId: data.claims.sub };
}

export async function requireProfile(next = "/dashboard") {
  const session = await requireUser(next);
  const { data, error } = await session.supabase.from("profiles").select().eq("id", session.userId).maybeSingle();
  if (error) throw error;
  if (!data) redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  return { ...session, profile: data };
}
