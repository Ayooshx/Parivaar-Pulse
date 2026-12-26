"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { deleteMemory, saveMemory, suggest, type MemoryInput } from "@/lib/actions/memories";
import { KINDS } from "@/lib/vault/categories";

type Props = { id: string; familyId: string; status: string; hasFile: boolean; initial: MemoryInput };

export function Editor({ id, familyId, status, hasFile, initial }: Props) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();
  const [state, setState] = useState(status);
  const set = (k: keyof MemoryInput) => (e: { target: { value: string } }) => setV((old) => ({ ...old, [k]: e.target.value }));
  const waiting = state === "processing";

  const read = useCallback(async () => {
    const res = await fetch(`/api/memories/${id}/process`, { method: "POST" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) { setState("failed"); return setMessage(data?.message ?? "Could not reach the server."); }
    setState(data.status);
    // Reload so the editor starts from the extracted text.
    if (data.status === "review") window.location.reload();
  }, [id]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(read, 5000);
    return () => clearInterval(timer);
  }, [waiting, read]);

  const field = (k: keyof MemoryInput, label: string) => <label>{label}<input className="field" value={v[k]} onChange={set(k)} /></label>;
  return (
    <div className="flex flex-col gap-3">
      {hasFile && (state === "uploaded" || state === "failed") && <button type="button" className="btn" onClick={() => { setState("processing"); setMessage(""); read(); }}>Read the text with Sarvam</button>}
      {waiting && <p role="status">Extracting information…</p>}
      {state === "review" && <p className="font-bold text-orange-800">Ready for review. Correct any mistakes, then save.</p>}
      {field("title", "Title")}
      <label>Category<select className="field" value={v.category} onChange={set("category")}>{Object.entries(KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label>Description or caption<textarea className="field" rows={2} value={v.description} onChange={set("description")} /></label>
      {field("people", "People (comma separated)")}
      {field("year", "Year, if known (approximate is fine)")}
      {field("location", "Place")}
      {field("tags", "Tags (comma separated)")}
      <label>Text of the memory<textarea className="field" rows={10} value={v.text} onChange={set("text")} /></label>
      <label>Summary (AI suggestion, editable)<textarea className="field" rows={3} value={v.summary} onChange={set("summary")} /></label>
      <label>Who can see it<select className="field" value={v.visibility} onChange={set("visibility")}><option value="private">Only me</option><option value="family">Shared with this circle</option></select></label>
      <button type="button" className="btn" disabled={busy || waiting} onClick={() => start(async () => {
        const s = await suggest(v);
        if (!s) return setMessage("Could not get suggestions.");
        setV((old) => ({ ...old, title: s.title || old.title, summary: s.summary, tags: s.tags || old.tags, category: s.category || old.category }));
      })}>Suggest with AI</button>
      <button type="button" className="btn" disabled={busy || waiting} onClick={() => start(async () => { setMessage(await saveMemory(id, v)); router.refresh(); })}>{busy ? "Please wait…" : "Save memory"}</button>
      <p role="status">{message}</p>
      <details><summary>Delete memory</summary><button type="button" className="btn" disabled={busy} onClick={() => start(async () => setMessage((await deleteMemory(familyId, id)) ?? ""))}>Yes, delete it permanently</button></details>
    </div>
  );
}
