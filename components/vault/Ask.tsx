"use client";
import Link from "next/link";
import { useState } from "react";

type Reply = { answer?: string; message?: string; sources?: { n: number; id: string; title: string }[] };
const IDEAS = ["What family recipes do we have?", "What stories do we have about our childhood home?", "How did our family celebrate Diwali?"];

export function Ask({ familyId }: { familyId: string }) {
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<Reply>();
  const [busy, setBusy] = useState(false);

  async function run(q: string) {
    if (!q.trim() || busy) return;
    setQuestion(q); setBusy(true); setReply(undefined);
    const res = await fetch("/api/memories/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ familyId, question: q }) }).catch(() => null);
    setReply((await res?.json().catch(() => null)) ?? { message: "Could not reach the server." });
    setBusy(false);
  }

  return (
    <section className="card">
      <h2 className="text-2xl font-semibold">Ask Your Family Memories</h2>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); run(question); }}>
        <input aria-label="Your question" className="field" value={question} maxLength={500} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask something about your family's memories..." />
        <button className="btn shrink-0" disabled={busy}>{busy ? "Searching…" : "Ask"}</button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2">{IDEAS.map((i) => <button key={i} type="button" className="min-h-11 rounded-full border border-orange-200 px-3 text-sm" onClick={() => run(i)}>{i}</button>)}</div>
      <div aria-live="polite">
        {reply && <p className="mt-3 whitespace-pre-wrap">{reply.answer ?? reply.message}</p>}
        {!!reply?.sources?.length && <><p className="mt-2 text-sm font-bold">AI answer. Check the sources:</p>{reply.sources.map((s) => <Link key={s.id} href={`/dashboard/vault/${familyId}/${s.id}`} className="block py-2 underline">[{s.n}] {s.title}</Link>)}</>}
      </div>
    </section>
  );
}
