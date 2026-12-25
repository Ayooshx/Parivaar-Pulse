"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireProfile, requireUser, safeNext } from "@/lib/auth";
import { isLanguage } from "@/lib/languages";
import { createClient } from "@/lib/supabase/server";

export type State = { error?: string; message?: string; link?: string };
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function authenticate(mode: "login" | "signup", next: string, _: State, f: FormData): Promise<State> {
  const email = text(f, "email");
  const password = String(f.get("password") ?? "");
  if (!email || password.length < 8) return { error: "Enter your email and a password of at least 8 characters." };
  const supabase = await createClient();
  const target = safeNext(next);
  if (mode === "login") {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
  } else {
    const origin = (await headers()).get("origin");
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(target)}` },
    });
    if (error) return { error: error.message };
    if (!data.session) return { message: "Check your email and open the link in this browser." };
  }
  redirect(target);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function saveProfile(next: string, _: State, f: FormData): Promise<State> {
  const { supabase, userId } = await requireUser();
  const display_name = text(f, "display_name");
  const preferred_language = text(f, "preferred_language");
  const timezone = text(f, "timezone");
  if (!display_name || display_name.length > 60) return { error: "Name must be 1 to 60 characters." };
  if (!isLanguage(preferred_language)) return { error: "Choose a language." };
  try { new Intl.DateTimeFormat("en", { timeZone: timezone || "invalid" }); }
  catch { return { error: "Choose a valid timezone." }; }
  const values = { display_name, preferred_language, timezone };
  // Update first: upsert would need UPDATE rights on the id column.
  const updated = await supabase.from("profiles").update(values).eq("id", userId).select("id");
  const error = updated.error ?? (updated.data?.length ? null : (await supabase.from("profiles").insert({ id: userId, ...values })).error);
  if (error) return { error: "Could not save your profile. Try again." };
  revalidatePath("/dashboard", "layout");
  if (next === "/dashboard/profile") return { message: "Preferences saved." };
  redirect(safeNext(next));
}

export async function createCircle(_: State, f: FormData): Promise<State> {
  const { supabase } = await requireProfile();
  const name = text(f, "name");
  if (!name || name.length > 80) return { error: "Name must be 1 to 80 characters." };
  const { data, error } = await supabase.rpc("create_circle", { circle_name: name });
  if (error) return { error: "Could not create the circle. Try again." };
  redirect(`/dashboard/circles/${data}`);
}

export async function createInvite(familyId: string): Promise<State> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("create_invite", { fid: familyId });
  const origin = (await headers()).get("origin");
  if (error) return { error: "Could not create an invitation." };
  return { link: `${origin}/join/${data}` };
}

export async function acceptInvite(token: string): Promise<State> {
  const { supabase } = await requireProfile(`/join/${token}`);
  const { data, error } = await supabase.rpc("accept_invite", { token });
  if (error) return { error: "This invitation is invalid or has expired." };
  redirect(`/dashboard/circles/${data}`);
}
