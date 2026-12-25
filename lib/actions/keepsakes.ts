"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES } from "@/lib/keepsakes";
import type { State } from "./index";

export async function saveKeepsake(familyId: string, id: string | null, messageId: string | null, _: State, f: FormData): Promise<State> {
  const { supabase, userId } = await requireProfile();
  const text = (k: string) => String(f.get(k) ?? "").trim();
  const title = text("title");
  const category = text("category");
  const visibility = text("visibility");
  const content = text("text_content");
  if (!title || !Object.hasOwn(CATEGORIES, category) || (visibility !== "private" && visibility !== "family"))
    return { error: "Add a title and choose a category and visibility." };
  if ((f.has("text_content") || (!id && !messageId)) && !content) return { error: "Write something to keep." };
  const values = {
    title, category, visibility: visibility as "private" | "family", description: text("description") || null,
    ...(f.has("text_content") ? { text_content: content } : {}),
  };
  const { data, error } = id
    ? await supabase.from("keepsakes").update(values).eq("id", id).select("id")
    : await supabase.from("keepsakes").insert({ ...values, family_id: familyId, saved_by: userId, voice_message_id: messageId }).select("id");
  if (error?.code === "23505") return { error: "You have already saved this message." };
  if (error || !data?.length) return { error: "Could not save. Check your input and permissions." };
  revalidatePath(`/dashboard/keepsakes/${familyId}`, "layout");
  if (!id) redirect(`/dashboard/keepsakes/${familyId}/${data[0].id}`);
  return { message: "Saved." };
}

export async function removeKeepsake(familyId: string, id: string): Promise<State> {
  const { supabase } = await requireProfile();
  const { data, error } = await supabase.from("keepsakes").delete().eq("id", id).select("id");
  if (error || !data?.length) return { error: "Could not remove this keepsake." };
  redirect(`/dashboard/keepsakes/${familyId}`);
}
