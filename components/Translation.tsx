"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LanguageSelect } from "@/components/LanguageSelect";

type Result = { language: string; status: string; text: string | null; url: string | null };

export function Translation({ id, preferred, results }: { id: string; preferred: string; results: Result[] }) {
  const router = useRouter();
  const [language, setLanguage] = useState(preferred);
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState("");
  const result = results.find((r) => r.language === language);
  const busy = sending || refreshing;

  async function run() {
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/messages/${id}/process`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language }),
      });
      if (!res.ok) setError((await res.json()).message);
    } catch {
      setError("Could not reach the server. Please retry.");
    }
    setSending(false);
    startRefresh(() => router.refresh());
  }

  return (
    <div className="mt-3 border-t border-orange-100 pt-3">
      <label className="block max-w-xs text-sm">Hear it in<LanguageSelect value={language} onChange={(e) => { setLanguage(e.target.value); setError(""); }} disabled={busy} className="field" /></label>
      {result?.status === "completed" ? (
        <>
          <p className="mt-2 break-words font-semibold">{result.text}</p>
          {result.url
            ? <audio key={result.url} controls preload="none" src={result.url} aria-label="Translated audio" className="mt-2 w-full" />
            : <p className="mt-1 text-sm">This is the spoken language. Play the original recording.</p>}
        </>
      ) : (
        <button type="button" className="btn mt-2" onClick={run} disabled={busy}>{busy ? "Translating…" : "Translate"}</button>
      )}
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
