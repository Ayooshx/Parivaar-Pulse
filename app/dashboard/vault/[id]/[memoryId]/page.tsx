import Link from "next/link";
import { notFound } from "next/navigation";
import { Recordings } from "@/components/stories/Recordings";
import { Narration } from "@/components/stories/Narration";
import { Editor } from "@/components/vault/Editor";
import { requireProfile } from "@/lib/auth";
import { KINDS } from "@/lib/vault/categories";

export default async function Page({ params }: { params: Promise<{ id: string; memoryId: string }> }) {
  const { id, memoryId } = await params;
  const { supabase, userId } = await requireProfile();
  const { data: m } = await supabase.from("memories").select().eq("id", memoryId).eq("family_id", id).maybeSingle();
  if (!m) notFound();
  const file = m.file_path ? (await supabase.storage.from("memories").createSignedUrl(m.file_path, 600)).data?.signedUrl : undefined;

  const told = m.story_category ? (await supabase.from("narrations").select().eq("memory_id", m.id)).data ?? [] : [];
  const audio = told.length ? (await supabase.storage.from("memories").createSignedUrls(told.map((n) => n.audio_path), 3600)).data : [];
  const narrations = told.map((n) => ({ language: n.language, text: n.text, url: audio?.find((a) => a.path === n.audio_path)?.signedUrl ?? undefined }));
  const voice = m.recordings.length ? (await supabase.storage.from("memories").createSignedUrls(m.recordings, 3600)).data : [];
  const voiceUrls = voice?.flatMap((v) => (v.signedUrl ? [v.signedUrl] : [])) ?? [];
  const own = await supabase.from("memory_chunks").select("embedding").eq("memory_id", m.id).eq("chunk_index", 0).maybeSingle();
  const near = own.data ? await supabase.rpc("match_memory_chunks", { fid: id, query: own.data.embedding, n: 20 }) : null;
  const nearIds = [...new Set(near?.data?.filter((c) => c.similarity > 0.55).map((c) => c.memory_id))];
  const others = await supabase.from("memories").select("id, title, year, people").eq("family_id", id).neq("id", m.id).limit(500);
  const related = (others.data ?? []).map((o) => {
    const shared = o.people.filter((p) => m.people.includes(p));
    const why = [shared.length && `also names ${shared.join(", ")}`, m.year && o.year === m.year && `same year`, m.links.includes(o.id) && "connected by you", nearIds.includes(o.id) && "similar content"].filter(Boolean).join(" · ");
    return { ...o, why };
  }).filter((o) => o.why).slice(0, 4);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href={`/dashboard/vault/${id}`} className="underline">Back to the vault</Link>
      <h1 className="text-3xl font-semibold break-words">{m.title}</h1>
      <p className="text-sm text-stone-600">{KINDS[m.category]} · {m.year ?? "Undated"}{m.location && ` · ${m.location}`} · {m.visibility === "family" ? "Shared with this circle" : "Only you can see this"}</p>
      {file && (m.mime?.startsWith("image/")
        // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
        ? <img src={file} alt={m.title} className="w-full rounded-2xl shadow" />
        : <a href={file} target="_blank" rel="noreferrer" className="btn">Open original PDF</a>)}
      {!!m.quotes.length && <blockquote className="card font-serif text-lg">{m.quotes.map((x) => <p key={x}>“{x}”</p>)}</blockquote>}
      {!!voiceUrls.length && <Recordings id={m.id} urls={voiceUrls} owner={m.uploaded_by === userId} shared={m.recordings_shared} />}
      {m.story_category && <Narration id={m.id} owner={m.uploaded_by === userId} saved={m.status === "saved"} original={m.language ?? "en-IN"} items={narrations} />}
      {m.uploaded_by === userId ? (
        <Editor id={m.id} familyId={id} status={m.status} hasFile={!!m.file_path} initial={{
          title: m.title, category: m.category, description: m.description ?? "", summary: m.summary ?? "", location: m.location ?? "",
          year: m.year?.toString() ?? "", people: m.people.join(", "), tags: m.tags.join(", "), visibility: m.visibility, text: m.extracted_text ?? "",
        }} />
      ) : (
        <article className="card">
          <p>{m.description}</p>
          {!!m.people.length && <p className="mt-2">People: {m.people.join(", ")}</p>}
          {!!m.tags.length && <p>Tags: {m.tags.join(", ")}</p>}
          {m.summary && <p className="mt-2"><strong>AI summary:</strong> {m.summary}</p>}
          <p className="mt-3 whitespace-pre-wrap">{m.extracted_text}</p>
        </article>
      )}
      {m.original_text && m.original_text !== m.extracted_text && <details><summary>Original words, before editing</summary><p className="whitespace-pre-wrap">{m.original_text}</p></details>}
      {!!related.length && (
        <section><h2 className="text-xl font-semibold">Related memories</h2>
          {related.map((r) => <Link key={r.id} href={`/dashboard/vault/${id}/${r.id}`} className="card mt-2 block">{r.title}<span className="block text-sm text-stone-600">{r.why}</span></Link>)}
        </section>
      )}
    </div>
  );
}
