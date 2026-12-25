"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { isLanguage } from "@/lib/languages";

export async function sendMessage(familyId: string, path: string, original: string) {
  const { supabase, userId } = await requireProfile();
  const valid = isLanguage(original) &&
    new RegExp(`^${familyId}/${userId}/[0-9a-f-]{36}\\.(webm|m4a|ogg)$`).test(path);
  if (!valid) return { error: "Invalid message." };
  // RLS checks membership and that the file exists.
  const { error } = await supabase.from("voice_messages").insert({
    family_id: familyId, sender_id: userId, original_audio_path: path,
    original_language: original,
  });
  if (error) return { error: "Could not send the message. Try again." };
  revalidatePath(`/dashboard/messages/${familyId}`);
  return {};
}
