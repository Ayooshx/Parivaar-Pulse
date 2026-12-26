"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguageSelect } from "@/components/LanguageSelect";

type Message = { role: "user" | "assistant"; content: string; links?: string[]; audio?: string };
type Props = { circles: { id: string; name: string }[]; preferred: string };
const SUGGESTIONS = ["Who is free today?", "Find a common time this weekend", "Upcoming meetups", "Recent family updates", "Search my keepsakes"];
const label = (href: string) => (href.includes("/calendar/") ? "Open calendar" : href.includes("/keepsakes/") ? "Open keepsake" : "Open family feed");

export function Assistant({ circles, preferred }: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState("");
  const [language, setLanguage] = useState(preferred);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<"" | "Listening" | "Writing down your words" | "Thinking" | "Preparing voice">("");
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder>(null);
  const session = useRef(0);
  const circle = circles.find((c) => c.id === picked) ?? circles.find((c) => path.includes(c.id)) ?? circles[0];

  useEffect(() => () => { session.current++; if (recorder.current?.state === "recording") recorder.current.stop(); }, []);

  function reset() {
    session.current++;
    if (recorder.current?.state === "recording") recorder.current.stop();
    messages.forEach((m) => m.audio && URL.revokeObjectURL(m.audio));
    setMessages([]); setStatus(""); setError("");
  }

  async function failText(res: Response) {
    return (await res.json().catch(() => null))?.message ?? "Something went wrong. Please try again.";
  }

  async function ask(question: string, spoken = false) {
    if (!question.trim() || !circle) return;
    const current = session.current;
    const history: Message[] = [...messages, { role: "user", content: question.trim() }];
    setMessages(history); setDraft(""); setError(""); setStatus("Thinking");
    try {
      const res = await fetch("/api/assistant/chat", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ circleId: circle.id, language, messages: history.map(({ role, content }) => ({ role, content })) }) });
      if (!res.ok) throw new Error(await failText(res));
      const data = await res.json();
      if (current !== session.current) return;
      const next: Message[] = [...history, { role: "assistant", content: data.reply, links: data.links }];
      setMessages(next);
      if (spoken) await listen(next, next.length - 1, current);
    } catch (e) {
      if (current === session.current) setError(e instanceof Error ? e.message : "Could not reach Saathi.");
    }
    if (current === session.current) setStatus("");
  }

  async function listen(list: Message[], index: number, current = session.current) {
    setStatus("Preparing voice");
    const res = await fetch("/api/assistant/voice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: list[index].content, language }) }).catch(() => null);
    if (current !== session.current) return;
    if (res?.ok) {
      const audio = URL.createObjectURL(await res.blob());
      setMessages((all) => all.map((m, i) => (i === index ? { ...m, audio } : m)));
    } else setError("Voice is unavailable. The answer is shown as text.");
    setStatus("");
  }

  async function record() {
    if (recorder.current?.state === "recording") return recorder.current.stop();
    setError("");
    const current = session.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (current !== session.current) return stream.getTracks().forEach((t) => t.stop());
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const limit = setTimeout(() => rec.state === "recording" && rec.stop(), 29_000);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        clearTimeout(limit);
        stream.getTracks().forEach((t) => t.stop());
        if (current !== session.current) return;
        setStatus("Writing down your words");
        const form = new FormData();
        form.append("audio", new File(chunks, "question", { type: rec.mimeType.split(";")[0] }));
        const res = await fetch("/api/assistant/voice", { method: "POST", body: form }).catch(() => null);
        if (current !== session.current) return;
        if (res?.ok) return ask((await res.json()).transcript, true);
        setStatus(""); setError(res ? await failText(res) : "Could not reach Saathi.");
      };
      recorder.current = rec;
      rec.start();
      setStatus("Listening");
    } catch {
      setError("Could not use the microphone. Check your browser permission.");
    }
  }

  if (!circle) return null;
  const busy = status !== "" && status !== "Listening";
  if (!open) return <button type="button" className="btn fixed right-4 bottom-20 z-30 min-h-14 shadow-lg md:bottom-6" onClick={() => setOpen(true)}>Ask Saathi</button>;

  return (
    <section role="dialog" aria-label="Parivaar Saathi" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="fixed inset-x-2 top-4 bottom-20 z-30 flex flex-col rounded-2xl border border-orange-200 bg-orange-50 p-3 shadow-xl sm:left-auto sm:w-96 md:top-auto md:bottom-6 md:h-[40rem] md:max-h-[85dvh]">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Parivaar Saathi</h2>
        <div>
          <button type="button" className="min-h-11 px-2 underline" onClick={reset}>Clear</button>
          <button type="button" className="min-h-11 px-2 underline" onClick={() => setOpen(false)}>Close</button>
        </div>
      </header>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <label>Circle<select className="field" value={circle.id} onChange={(e) => { setPicked(e.target.value); reset(); }}>{circles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Language<LanguageSelect className="field" value={language} onChange={(e) => setLanguage(e.target.value)} /></label>
      </div>
      <div aria-live="polite" className="my-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {!messages.length && SUGGESTIONS.map((s) => <button key={s} type="button" className="card !p-3 text-left" disabled={busy} onClick={() => ask(s)}>{s}</button>)}
        {messages.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-2xl px-3 py-2 break-words whitespace-pre-wrap ${m.role === "user" ? "self-end bg-orange-800 text-white" : "self-start bg-surface"}`}>
            {m.content}
            {m.links?.map((href) => <Link key={href} href={href} className="block py-2 underline" onClick={() => setOpen(false)}>{label(href)}</Link>)}
            {m.role === "assistant" && (m.audio
              ? <audio controls autoPlay src={m.audio} className="mt-2 w-full" />
              : <button type="button" className="block min-h-11 text-sm underline" disabled={status !== ""} onClick={() => listen(messages, i)}>Listen</button>)}
          </div>
        ))}
      </div>
      <p role="status" className="text-sm font-bold text-orange-800">{status && `${status === "Listening" ? "● " : ""}${status}…`}</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <form className="mt-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (status === "") ask(draft); }}>
        <input aria-label="Your question" className="field" maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask about your family" />
        <button type="button" className="btn shrink-0" disabled={busy} onClick={record}>{status === "Listening" ? "Stop" : "Speak"}</button>
        <button className="btn shrink-0" disabled={status !== "" || !draft.trim()}>Send</button>
      </form>
    </section>
  );
}
