"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LanguageSelect } from "@/components/LanguageSelect";
import { narrate, regenerate } from "@/lib/actions/stories";

type Props = { id: string; owner: boolean; saved: boolean; original: string; items: { language: string; text: string; url?: string }[] };

export function Narration({ id, owner, saved, original, items }: Props) {
  const router = useRouter();
  const [language, setLanguage] = useState(original);
  const [speed, setSpeed] = useState(1);
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();
  const item = items.find((i) => i.language === language);
  const run = (job: () => Promise<string>, reload = false) => start(async () => {
    const result = await job();
    setMessage(result);
    // A rewrite changes the editor's starting values, so reload the page.
    if (!result) { if (reload) window.location.reload(); else router.refresh(); }
  });

  return (
    <section className="card">
      <h2 className="text-xl font-semibold">Listen to this story</h2>
      <label className="block">Language<LanguageSelect className="field" value={language} onChange={(e) => { setLanguage(e.target.value); setMessage(""); }} /></label>
      {item?.url ? (
        <>
          <audio key={item.url} controls src={item.url} className="mt-3 w-full" ref={(el) => { if (el) el.playbackRate = speed; }} />
          <label className="block">Speed<select className="field" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{[0.75, 1, 1.25, 1.5].map((s) => <option key={s} value={s}>{s}×</option>)}</select></label>
          {language !== original && <p className="mt-2 whitespace-pre-wrap">{item.text}</p>}
        </>
      ) : <p className="mt-2 text-sm">No narration in this language yet.</p>}
      <p className="mt-2 text-sm">Read by a Sarvam AI voice, not by the storyteller.</p>
      {owner && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn" disabled={busy || !saved} onClick={() => run(() => narrate(id, language))}>{busy ? "Please wait…" : item ? "Regenerate narration" : "▶ Create narration"}</button>
          <button type="button" className="min-h-11 underline" disabled={busy} onClick={() => run(() => regenerate(id), true)}>Rewrite the story from my words</button>
        </div>
      )}
      {!saved && <p className="text-sm">Review and save the story before creating narration.</p>}
      <p role="status">{message}</p>
    </section>
  );
}
