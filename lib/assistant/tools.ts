import "server-only";
import { CATEGORIES } from "@/lib/keepsakes";
import { commonTimes } from "@/lib/overlap";
import type { createClient } from "@/lib/supabase/server";
import { addDays, toUtc } from "@/lib/time";

/** circleId, userId and timezone come from the server, never from the model. */
export type Context = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  circleId: string; userId: string; timezone: string; language: string;
  members: { id: string; name: string }[]; links: Set<string>;
};
type Args = Record<string, unknown>;

const str = { type: "string" };
const date = { type: "string", description: "YYYY-MM-DD" };
const names = { type: "array", items: str, description: "Member names from the list. Empty means everyone." };
const tool = (name: string, description: string, properties: object, required: string[] = []) =>
  ({ type: "function", function: { name, description, parameters: { type: "object", properties, required } } });

export const TOOLS = [
  tool("get_member_availability", "Free slots one member has shared.", { member_name: str, start_date: date, end_date: date }, ["member_name", "start_date", "end_date"]),
  tool("find_common_availability", "Times when several members are all free.", { member_names: names, start_date: date, end_date: date, minimum_duration_minutes: { type: "integer" } }, ["start_date", "end_date"]),
  tool("get_upcoming_meetups", "Meetups with RSVPs. Omit dates for upcoming ones; give past dates to look back.", { start_date: date, end_date: date }),
  tool("get_family_updates", "Recent voice messages and family-shared keepsakes.", { member_name: str, days: { type: "integer" }, limit: { type: "integer" } }),
  tool("search_keepsakes", "Search saved memories. Leave search_query empty to list by category or person.", { search_query: str, category: { type: "string", enum: Object.keys(CATEGORIES) }, member_name: str }),
];

class ToolError extends Error {}
const text = (a: Args, k: string) => (typeof a[k] === "string" ? (a[k] as string).trim().slice(0, 100) : "");
const int = (v: unknown, fallback: number, max: number) => (Number.isInteger(v) ? Math.min(Math.max(v as number, 1), max) : fallback);
const day = (v: string) => {
  if (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v))) throw new ToolError("Dates must be YYYY-MM-DD.");
  return v;
};
function period(c: Context, a: Args) {
  const start = day(text(a, "start_date"));
  return { from: toUtc(start, "00:00", c.timezone).toISOString(), to: toUtc(addDays(day(text(a, "end_date") || start), 1), "00:00", c.timezone).toISOString() };
}
function member(c: Context, name: string) {
  const wanted = name.toLowerCase();
  if (["me", "i", "myself"].includes(wanted)) return c.members.find((m) => m.id === c.userId)!;
  const exact = c.members.filter((m) => m.name.toLowerCase() === wanted);
  const found = exact.length ? exact : c.members.filter((m) => wanted && m.name.toLowerCase().includes(wanted));
  if (found.length !== 1) throw new ToolError(`${found.length ? "Several members match" : "No member matches"} "${name}". Ask which of: ${c.members.map((m) => m.name).join(", ")}.`);
  return found[0];
}
const who = (c: Context, id: string) => c.members.find((m) => m.id === id)?.name ?? "Former member";
const when = (c: Context, v: string | number) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: c.timezone, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(v));
function rows<T>(res: { data: T[] | null; error: unknown }) {
  if (res.error) throw new Error("database error");
  return res.data ?? [];
}
const slotsIn = async (c: Context, from: string, to: string) =>
  rows(await c.supabase.from("availability_slots").select().eq("family_id", c.circleId).lt("starts_at", to).gt("ends_at", from).order("starts_at").limit(500));

const run: Record<string, (c: Context, a: Args) => Promise<unknown>> = {
  async get_member_availability(c, a) {
    const m = member(c, text(a, "member_name"));
    const { from, to } = period(c, a);
    const slots = (await slotsIn(c, from, to)).filter((s) => s.user_id === m.id);
    c.links.add(`/dashboard/calendar/${c.circleId}`);
    return { member: m.name, status: slots.length ? "shared" : "not_shared (unknown, not busy)", free: slots.map((s) => ({ from: when(c, s.starts_at), to: when(c, s.ends_at), note: s.note })) };
  },
  async find_common_availability(c, a) {
    const list = Array.isArray(a.member_names) ? a.member_names.filter((n): n is string => typeof n === "string") : [];
    const chosen = list.length ? list.map((n) => member(c, n)) : c.members;
    const { from, to } = period(c, a);
    const slots = await slotsIn(c, from, to);
    const times = commonTimes(slots, chosen.map((m) => m.id), Math.max(Date.parse(from), Date.now()), int(a.minimum_duration_minutes, 30, 720))
      .map(([x, y]) => [x, Math.min(y, Date.parse(to))]).filter(([x, y]) => y > x).slice(0, 5);
    c.links.add(`/dashboard/calendar/${c.circleId}`);
    return { checked: chosen.map((m) => m.name), not_shared: chosen.filter((m) => !slots.some((s) => s.user_id === m.id)).map((m) => m.name), common_times: times.map(([x, y]) => ({ from: when(c, x), to: when(c, y) })) };
  },
  async get_upcoming_meetups(c, a) {
    const range = text(a, "start_date") ? period(c, a) : null;
    let query = c.supabase.from("meetups").select().eq("family_id", c.circleId).gt("ends_at", range?.from ?? new Date().toISOString());
    if (range) query = query.lt("starts_at", range.to);
    const meetups = rows(await query.order("starts_at").limit(10));
    const replies = rows(await c.supabase.from("meetup_participants").select().in("meetup_id", meetups.map((m) => m.id)));
    c.links.add(`/dashboard/calendar/${c.circleId}`);
    return meetups.map((m) => ({ title: m.title, status: m.status, from: when(c, m.starts_at), to: when(c, m.ends_at), location: m.location, link: m.meeting_link,
      participants: replies.filter((r) => r.meetup_id === m.id).map((r) => `${who(c, r.user_id)}: ${r.response ?? "no reply"}`) }));
  },
  async get_family_updates(c, a) {
    const only = text(a, "member_name") ? member(c, text(a, "member_name")).id : null;
    const since = new Date(Date.now() - int(a.days, 14, 365) * 86_400_000).toISOString();
    const limit = int(a.limit, 5, 10);
    let q = c.supabase.from("voice_messages").select("id, sender_id, created_at, original_transcript").eq("family_id", c.circleId).gt("created_at", since);
    let k = c.supabase.from("keepsakes").select("title, saved_by, created_at").eq("family_id", c.circleId).eq("visibility", "family").gt("created_at", since);
    if (only) { q = q.eq("sender_id", only); k = k.eq("saved_by", only); }
    const messages = rows(await q.order("created_at", { ascending: false }).limit(limit));
    const translated = rows(await c.supabase.from("voice_translations").select("message_id, translated_text").eq("language", c.language).eq("status", "completed").in("message_id", messages.map((m) => m.id)));
    const shared = rows(await k.order("created_at", { ascending: false }).limit(limit));
    if (messages.length) c.links.add(`/dashboard/messages/${c.circleId}`);
    return {
      voice_messages: messages.map((m) => ({ from: who(c, m.sender_id), at: when(c, m.created_at), text: (translated.find((t) => t.message_id === m.id)?.translated_text ?? m.original_transcript)?.slice(0, 400) ?? "not transcribed yet; play it in the Family Feed" })),
      shared_keepsakes: shared.map((x) => ({ title: x.title, by: who(c, x.saved_by), at: when(c, x.created_at) })),
    };
  },
  async search_keepsakes(c, a) {
    const only = text(a, "member_name") ? member(c, text(a, "member_name")).id : null;
    const category = text(a, "category");
    // Row-level security returns family keepsakes and only the caller's own private ones.
    const all = rows(await c.supabase.from("keepsakes").select().eq("family_id", c.circleId).order("created_at", { ascending: false }).limit(200));
    const voice = rows(await c.supabase.from("voice_messages").select("id, sender_id, original_transcript").in("id", all.flatMap((k) => k.voice_message_id ?? [])));
    const needle = text(a, "search_query").toLowerCase();
    return all.map((k) => ({ k, v: voice.find((v) => v.id === k.voice_message_id) }))
      .filter(({ k, v }) => (!category || k.category === category) && (!only || k.saved_by === only || v?.sender_id === only) &&
        [k.title, k.description, k.text_content, v?.original_transcript].join(" ").toLowerCase().includes(needle))
      .slice(0, 5).map(({ k, v }) => {
        c.links.add(`/dashboard/keepsakes/${c.circleId}/${k.id}`);
        return { title: k.title, description: k.description, category: CATEGORIES[k.category], saved: when(c, k.created_at), saved_by: who(c, k.saved_by), voice_from: v ? who(c, v.sender_id) : null, content: (k.text_content ?? v?.original_transcript)?.slice(0, 500) };
      });
  },
};

export async function execute(c: Context, name: string, rawArguments: string) {
  if (!Object.hasOwn(run, name)) return { error: "Unknown tool." };
  try {
    const args: unknown = JSON.parse(rawArguments || "{}");
    if (!args || typeof args !== "object") return { error: "Invalid arguments." };
    // Membership is re-checked on every execution.
    const still = await c.supabase.from("family_members").select("id").eq("family_id", c.circleId).eq("user_id", c.userId).maybeSingle();
    if (!still.data) return { error: "Not a member of this circle." };
    return await run[name](c, args as Args);
  } catch (error) {
    return { error: error instanceof ToolError ? error.message : "That information could not be loaded." };
  }
}
