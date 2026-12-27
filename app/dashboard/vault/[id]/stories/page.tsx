import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { requireProfile } from "@/lib/auth";
import { avatarUrls } from "@/lib/avatars";
import { isLanguage, LANGUAGES } from "@/lib/languages";
import { STORY_KINDS } from "@/lib/stories/categories";

type Query = { by?: string; language?: string; kind?: string };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const { supabase, profile } = await requireProfile();
  const all = await supabase.from("memories").select().eq("family_id", id).not("story_category", "is", null).order("created_at", { ascending: false });
  if (all.error) throw all.error;
  const people = await supabase.from("profiles").select("id, display_name, avatar_path").in("id", [...new Set(all.data.map((m) => m.uploaded_by))]);
  if (people.error) throw people.error;
  const photos = await avatarUrls(supabase, people.data);
  const audio = await supabase.from("narrations").select("memory_id").in("memory_id", all.data.map((m) => m.id));
  const name = (user: string) => people.data.find((p) => p.id === user)?.display_name ?? "Former member";
  const items = all.data.filter((m) => (!q.by || m.uploaded_by === q.by) && (!q.language || m.language === q.language) && (!q.kind || m.story_category === q.kind));
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: profile.timezone });
  const select = (field: string, label: string, value: string | undefined, options: string[][]) => (
    <label>{label}<select name={field} defaultValue={value ?? ""} className="field"><option value="">All</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="rounded-3xl border border-amber-200 bg-amber-50 p-6">
        <h1 className="text-4xl font-semibold">Stories That Stay</h1>
        <p className="mt-1">Every family has stories worth remembering. Let us help you preserve yours.</p>
        <Link href={`/dashboard/vault/${id}/stories/new`} className="btn mt-3">🎙 Start Sharing Your Story</Link>
      </header>
      <h2 className="text-2xl font-semibold">Our Family Stories</h2>
      {!!all.data.length && (
        <form className="flex flex-wrap items-end gap-2">
          {select("by", "Storyteller", q.by, people.data.map((p) => [p.id, p.display_name]))}
          {select("language", "Language", q.language, Object.entries(LANGUAGES))}
          {select("kind", "Category", q.kind, Object.entries(STORY_KINDS))}
          <button className="btn">Show</button>
        </form>
      )}
      {!items.length && <p>{all.data.length ? "No stories match." : "Every family has a thousand stories. Let’s preserve the first one."}</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((m) => (
          <li key={m.id}>
            <Link href={`/dashboard/vault/${id}/${m.id}`} className="card block h-full">
              <div className="flex items-center gap-3"><Avatar name={name(m.uploaded_by)} url={photos.get(m.uploaded_by)} /><span>{name(m.uploaded_by)}</span></div>
              <p className="mt-3 font-serif text-2xl">{m.title}</p>
              <p className="text-sm text-stone-600">{STORY_KINDS[m.story_category!]} · {isLanguage(m.language) && LANGUAGES[m.language]} · {date.format(new Date(m.created_at))}</p>
              <p className="text-sm">{audio.data?.some((a) => a.memory_id === m.id) ? "Audio available" : "No audio yet"}{m.status !== "saved" && " · Needs review"}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
