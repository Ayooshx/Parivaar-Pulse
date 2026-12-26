import { answer } from "@/lib/assistant/run";
import { isLanguage } from "@/lib/languages";
import { SarvamError } from "@/lib/sarvam/request";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;
const reply = (status: number, message: string) => Response.json({ message }, { status });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return reply(401, "Please sign in again.");
  const userId = auth.claims.sub;
  const body = await request.json().catch(() => null);
  const history = Array.isArray(body?.messages)
    ? body.messages.slice(-8).filter((m: { role?: unknown; content?: unknown }) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string")
        .map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    : [];
  if (typeof body?.circleId !== "string" || !isLanguage(body.language) || history.at(-1)?.role !== "user") return reply(400, "Ask a question first.");

  const [members, profile] = await Promise.all([
    supabase.from("family_members").select("user_id").eq("family_id", body.circleId),
    supabase.from("profiles").select("timezone").eq("id", userId).maybeSingle(),
  ]);
  const ids = members.data?.map((m) => m.user_id) ?? [];
  if (!ids.includes(userId) || !profile.data) return reply(403, "You do not have access to this circle.");
  const people = await supabase.from("profiles").select("id, display_name").in("id", ids);
  if (people.error) return reply(500, "Could not load your circle.");

  const links = new Set<string>();
  try {
    const text = await answer({ supabase, userId, circleId: body.circleId, language: body.language, timezone: profile.data.timezone, links,
      members: people.data.map((p) => ({ id: p.id, name: p.display_name })) }, history);
    return Response.json({ reply: text, links: [...links].slice(0, 3) });
  } catch (error) {
    console.error("Assistant failed", error instanceof Error ? error.message : "unknown");
    return reply(502, error instanceof SarvamError && error.status === 429 ? "Saathi is busy. Try again in a minute." : "Saathi is unavailable right now. The rest of the app still works.");
  }
}
