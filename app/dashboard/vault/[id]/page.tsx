import Link from "next/link";
import { notFound } from "next/navigation";
import { Ask } from "@/components/vault/Ask";
import { Upload } from "@/components/vault/Upload";
import { requireProfile } from "@/lib/auth";
import { KINDS } from "@/lib/vault/categories";

type Query = { view?: string; category?: string; person?: string; year?: string; place?: string };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const { supabase, userId } = await requireProfile();
  const circle = await supabase.from("families").select("name").eq("id", id).maybeSingle();
  if (!circle.data) notFound();
  const all = await supabase.from("memories").select().eq("family_id", id).order("created_at", { ascending: false }).limit(500);
  if (all.error) throw all.error;
  const has = (value: string | null | undefined, part?: string) => !part || (value ?? "").toLowerCase().includes(part.toLowerCase());
  const items = all.data.filter((m) => (!q.category || m.category === q.category) && has(m.people.join(" "), q.person) && has(m.location, q.place) &&
    (!q.year || (!!m.year && String(m.year).startsWith(q.year.replace(/0s$/, "")))));
  const view = q.view ?? "timeline";
  if (view === "timeline") items.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
  const images = items.filter((m) => m.mime?.startsWith("image/")).map((m) => m.file_path!);
  const signed = images.length ? await supabase.storage.from("memories").createSignedUrls(images, 600) : null;
  const url = (path: string | null) => signed?.data?.find((s) => s.path === path)?.signedUrl ?? undefined;
  const count = (...kinds: string[]) => all.data.filter((m) => kinds.includes(m.category)).length;

  return (
    <div className="flex flex-col gap-6">
      <header className="rounded-3xl border border-amber-200 bg-amber-50 p-6 [background-image:radial-gradient(#e8a33d33_2px,transparent_2px)] [background-size:22px_22px]">
        <p className="text-sm font-bold text-orange-800">{circle.data.name}</p>
        <h1 className="text-4xl font-semibold">Family Memory Vault</h1>
        <p className="mt-1">Photographs, letters, recipes and stories, kept for the next generation.</p>
        <a href="#upload" className="btn mt-3">Upload memory</a>
        <Link href={`/dashboard/vault/${id}/stories`} className="btn mt-3 ml-2">Stories That Stay</Link>
        <Link href={`/dashboard/vault/${id}/curator`} className="ml-2 inline-flex min-h-11 items-center underline">Story Curator</Link>
      </header>
      <dl className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
        {[["Memories", all.data.length], ["Photographs", count("photos")], ["Documents", count("documents", "letters")], ["Stories", count("stories")], ["Recipes", count("recipes")]].map(([label, n]) => (
          <div key={label} className="card !p-3"><dd className="font-serif text-3xl">{n}</dd><dt className="text-sm">{label}</dt></div>
        ))}
      </dl>
      <Ask familyId={id} />
      <nav aria-label="Collections" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Link href="?" className="card !p-3">All collections</Link>
        {Object.entries(KINDS).map(([k, label]) => <Link key={k} href={`?category=${k}`} aria-current={q.category === k ? "true" : undefined} className={`card !p-3 font-serif ${q.category === k ? "!bg-orange-100" : ""}`}>{label} ({count(k)})</Link>)}
      </nav>
      <form className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="category" value={q.category ?? ""} />
        <label>Person<input name="person" defaultValue={q.person} className="field" /></label>
        <label>Year or decade<input name="year" defaultValue={q.year} placeholder="1980s" className="field" /></label>
        <label>Place<input name="place" defaultValue={q.place} className="field" /></label>
        <label>View<select name="view" defaultValue={view} className="field"><option value="timeline">Timeline</option><option value="gallery">Gallery</option><option value="list">Recently added</option></select></label>
        <button className="btn">Show</button>
      </form>
      {!items.length && <p>{all.data.length ? "No memories match." : "The vault is empty. Add your first family memory below."}</p>}
      <ul className={view === "gallery" ? "grid grid-cols-2 gap-3 md:grid-cols-3" : "flex flex-col gap-3 border-l-4 border-orange-200 pl-4"}>
        {items.map((m) => (
          <li key={m.id}>
            {view === "timeline" && <p className="font-serif text-lg text-orange-800">{m.year ?? "Undated"}</p>}
            <Link href={`/dashboard/vault/${id}/${m.id}`} className="card block shadow-sm hover:shadow-md">
              {url(m.file_path) && (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                <img src={url(m.file_path)} alt={m.title} className="mb-2 max-h-56 w-full rounded-xl object-cover" />
              )}
              <p className="font-serif text-xl">{m.title}</p>
              <p className="text-sm text-stone-600">{KINDS[m.category]} · {m.year ?? "Undated"} · {m.visibility === "family" ? "Shared" : "Only me"}{m.status !== "saved" && " · Needs review"}</p>
              {(m.summary || m.description) && <p className="line-clamp-2">{m.summary || m.description}</p>}
            </Link>
          </li>
        ))}
      </ul>
      <Upload familyId={id} userId={userId} />
    </div>
  );
}
