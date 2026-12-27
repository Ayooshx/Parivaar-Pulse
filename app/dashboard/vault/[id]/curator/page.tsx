import Link from "next/link";
import { notFound } from "next/navigation";
import { CuratorButtons, Decide } from "@/components/stories/Curator";
import type { Result } from "@/lib/actions/curator";
import { requireProfile } from "@/lib/auth";
import { STORY_KINDS } from "@/lib/stories/categories";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile();
  if (!(await supabase.from("families").select("id").eq("id", id).maybeSingle()).data) notFound();
  const runs = await supabase.from("curations").select().eq("family_id", id).order("created_at", { ascending: false }).limit(24);
  const memories = await supabase.from("memories").select("id, title").eq("family_id", id);
  if (runs.error || memories.error) throw runs.error ?? memories.error;
  const latest = runs.data[0];
  const result = latest?.result as (Result & { failed?: boolean }) | null | undefined;
  const link = (m?: string) => <Link className="underline" href={`/dashboard/vault/${id}/${m}`}>{memories.data.find((x) => x.id === m)?.title ?? "a memory"}</Link>;
  const month = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: profile.timezone });
  // Newest digest of each month.
  const digests = new Map<string, string>();
  for (const run of runs.data) {
    const text = (run.result as Result | null)?.digest;
    const key = month.format(new Date(run.created_at));
    if (text && !digests.has(key)) digests.set(key, text);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href={`/dashboard/vault/${id}`} className="underline">Back to the vault</Link>
      <h1 className="text-3xl font-semibold">Family Story Curator</h1>
      <p>Suggests categories, tags, links and possible duplicates. Nothing changes until you approve it. Running it sends summaries of the memories you can see to a Sarvam agent.</p>
      <CuratorButtons familyId={id} running={latest && !latest.result ? latest.id : undefined} />
      {result?.failed && <p role="alert">The last run failed. Please try again.</p>}
      {result?.suggestions.map((s, i) => (
        <div key={`${s.memoryId}-${s.type}-${i}`} className="card">
          <p className="font-bold">
            {s.type === "category" && <>Move {link(s.memoryId)} to {STORY_KINDS[s.value ?? ""] ?? s.value}</>}
            {s.type === "tags" && <>Tag {link(s.memoryId)}: {s.value}</>}
            {s.type === "link" && <>Connect {link(s.memoryId)} with {link(s.otherId)}</>}
            {s.type === "duplicate" && <>Possible duplicate: {link(s.memoryId)} and {link(s.otherId)}</>}
          </p>
          <p className="text-sm">{s.reason}</p>
          <Decide id={latest.id} index={i} canApprove={s.type !== "duplicate"} />
        </div>
      ))}
      {result && !result.failed && !result.suggestions.length && <p>No suggestions waiting.</p>}
      <h2 className="text-2xl font-semibold">Monthly family digest</h2>
      {!digests.size && <p>Run the curator to create this month’s digest.</p>}
      {[...digests].map(([name, text]) => <article key={name} className="card"><h3 className="font-serif text-xl">{name}</h3><p className="whitespace-pre-wrap">{text}</p></article>)}
    </div>
  );
}
