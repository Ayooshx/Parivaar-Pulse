import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { KeepsakeFields } from "@/components/KeepsakeFields";
import { saveKeepsake } from "@/lib/actions/keepsakes";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES } from "@/lib/keepsakes";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; category?: string }> }) {
  const [{ id }, { q = "", category = "" }] = await Promise.all([params, searchParams]);
  const { supabase, userId, profile } = await requireProfile();
  const circle = await supabase.from("families").select("name").eq("id", id).maybeSingle();
  if (!circle.data) notFound();
  // RLS returns family keepsakes plus the viewer's private ones.
  const all = await supabase.from("keepsakes").select().eq("family_id", id).order("created_at", { ascending: false }).limit(500);
  if (all.error) throw all.error;
  const needle = String(q).toLowerCase();
  const items = all.data.filter((k) => (!category || k.category === category) &&
    [k.title, k.description, k.text_content].some((v) => (v ?? "").toLowerCase().includes(needle)));
  const voiceIds = items.flatMap((k) => k.voice_message_id ?? []);
  const messages = await supabase.from("voice_messages").select("id, sender_id").in("id", voiceIds);
  if (messages.error) throw messages.error;
  const senders = new Map(messages.data.map((m) => [m.id, m.sender_id]));
  const people = await supabase.from("profiles").select("id, display_name").in("id", [...new Set([...items.map((k) => k.saved_by), ...senders.values()])]);
  if (people.error) throw people.error;
  const name = (user?: string) => (user === userId ? "You" : people.data.find((p) => p.id === user)?.display_name ?? "Former member");
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: profile.timezone });

  return (
    <>
      <h1 className="font-serif text-3xl break-words">{circle.data.name}: Keepsake Corner</h1>
      <form className="mt-4 flex flex-wrap items-end gap-2">
        <label>Search<input name="q" defaultValue={q} className="field" /></label>
        <label>Category<select name="category" defaultValue={category} className="field">
          <option value="">All</option>
          {Object.entries(CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <button className="btn">Filter</button>
      </form>
      {!items.length && <p className="mt-6">{all.data.length ? "No keepsakes match." : "Nothing saved yet. Write a note below, or save a voice message from the family feed."}</p>}
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {items.map((k) => (
          <li key={k.id}>
            <Link href={`/dashboard/keepsakes/${id}/${k.id}`} className="block h-full rounded-xl border border-amber-200 bg-amber-50 p-5 break-words shadow-sm hover:shadow-md focus-visible:outline-2">
              <p className="text-sm text-stone-600">{k.voice_message_id ? "Voice" : "Written"} · {CATEGORIES[k.category]} · {k.visibility === "family" ? "Family" : "Private"}</p>
              <h2 className="mt-2 font-serif text-xl">{k.title}</h2>
              {k.description && <p className="mt-1 line-clamp-3">{k.description}</p>}
              <p className="mt-3 text-sm text-stone-600">
                {k.voice_message_id && `From ${name(senders.get(k.voice_message_id))} · `}Saved by {name(k.saved_by)} · {date.format(new Date(k.created_at))}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      <h2 id="new" className="mt-10 font-serif text-2xl">Write a keepsake</h2>
      <ActionForm keepValues action={saveKeepsake.bind(null, id, null, null)} submit="Save keepsake">
        <KeepsakeFields written />
      </ActionForm>
    </>
  );
}
