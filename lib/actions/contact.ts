"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import type { State } from "./index";

export async function saveContact(_: State, f: FormData): Promise<State> {
  const { supabase, userId } = await requireProfile();
  const phone = String(f.get("phone") ?? "").replace(/[\s-]/g, "");
  const share = f.get("share") === "on";
  if (share && !/^\+[1-9]\d{7,14}$/.test(phone)) return { error: "Enter the number with country code, such as +91 98765 43210." };
  const { error } = share
    ? await supabase.from("contact_numbers").upsert({ user_id: userId, phone })
    : await supabase.from("contact_numbers").delete().eq("user_id", userId);
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/dashboard", "layout");
  return { message: share ? "Your circles can now call you." : "Your number is not stored or shared." };
}
