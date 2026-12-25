"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { range } from "@/lib/time";
import type { State } from "./index";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const when = (f: FormData) => range(text(f, "date"), text(f, "start"), text(f, "end"), text(f, "timezone"));
const done = (familyId: string, failed: unknown, message = "Saved."): State => {
  if (failed) return { error: "Could not save. Check your input and permissions." };
  revalidatePath(`/dashboard/calendar/${familyId}`);
  return { message };
};

export async function saveSlot(familyId: string, id: string | null, _: State, f: FormData): Promise<State> {
  const { supabase, userId } = await requireProfile();
  const times = when(f);
  if (!times) return { error: "Enter a valid date, time and timezone." };
  const values = { ...times, timezone: text(f, "timezone"), note: text(f, "note") || null };
  const { data, error } = id
    ? await supabase.from("availability_slots").update(values).eq("id", id).select("id")
    : await supabase.from("availability_slots").insert({ ...values, family_id: familyId, user_id: userId }).select("id");
  return done(familyId, error || !data?.length);
}

export async function deleteSlot(familyId: string, id: string): Promise<State> {
  const { supabase } = await requireProfile();
  const { data, error } = await supabase.from("availability_slots").delete().eq("id", id).select("id");
  return done(familyId, error || !data?.length, "Deleted.");
}

export async function createMeetup(familyId: string, _: State, f: FormData): Promise<State> {
  const { supabase } = await requireProfile();
  const times = when(f);
  const title = text(f, "title");
  const link = text(f, "meeting_link");
  if (!times || !title) return { error: "Enter a title and a valid date and time." };
  if (link && !link.startsWith("https://")) return { error: "The meeting link must start with https://" };
  const { error } = await supabase.rpc("create_meetup", {
    fid: familyId, title, description: text(f, "description"), ...times, timezone: text(f, "timezone"),
    location: text(f, "location"), meeting_link: link || null, members: f.getAll("members").map(String),
  });
  return done(familyId, error, "Meetup created.");
}

export async function respond(familyId: string, meetupId: string, response: "going" | "maybe" | "not_going"): Promise<State> {
  const { supabase, userId } = await requireProfile();
  const { data, error } = await supabase.from("meetup_participants").update({ response }).eq("meetup_id", meetupId).eq("user_id", userId).select("id");
  return done(familyId, error || !data?.length);
}

export async function cancelMeetup(familyId: string, id: string): Promise<State> {
  const { supabase } = await requireProfile();
  const { data, error } = await supabase.from("meetups").update({ status: "cancelled" }).eq("id", id).select("id");
  return done(familyId, error || !data?.length, "Cancelled.");
}
