"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { LanguageSelect } from "@/components/LanguageSelect";
import { createStory } from "@/lib/actions/stories";
import { createClient } from "@/lib/supabase/client";

export function StoryChat({ familyId, userId, preferred }: { familyId: string; userId: string; preferred: string }) {
  const [keep, setKeep] = useState(false);
  const clips = useRef<File[]>([]);
  const [language, setLanguage] = useState(preferred);
  const [consent, setConsent] = useState(false);
  const [question, setQuestion] = useState("");
  const [voice, setVoice] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "listening" | "thinking">("idle");
  const [error, setError] = useState("");
  const [saving, start] = useTransition();
  const recorder = useRef<MediaRecorder>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; if (recorder.current?.state === "recording") recorder.current.stop(); };
  }, []);

  async function send(audio?: File) {
    setStatus("thinking"); setError("");
    const form = new FormData();
    form.append("language", language);
    form.append("history", lines.join("\n"));
    if (audio) form.append("audio", audio);
    const res = await fetch("/api/stories/talk", { method: "POST", body: form }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!alive.current) return;
    if (res?.ok) {
      if (audio && keep) clips.current.push(audio);
      setLines((all) => [...all, ...(data.heard ? [`Storyteller: ${data.heard}`] : []), `Companion: ${data.question}`]);
      setQuestion(data.question);
      setVoice(data.audio ? `data:audio/wav;base64,${data.audio}` : "");
    } else setError(data?.message ?? "Could not reach the server.");
    setStatus("idle");
  }

  async function answer() {
    if (recorder.current?.state === "recording") return recorder.current.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) return stream.getTracks().forEach((t) => t.stop());
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const limit = setTimeout(() => rec.state === "recording" && rec.stop(), 29_000);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        clearTimeout(limit);
        stream.getTracks().forEach((t) => t.stop());
        if (alive.current) send(new File(chunks, "answer", { type: rec.mimeType.split(";")[0] }));
      };
      recorder.current = rec;
      rec.start();
      setVoice(""); setStatus("listening");
    } catch {
      setError("Please allow the microphone in your browser.");
    }
  }

  async function finish(transcript: string) {
    const bucket = createClient().storage.from("memories");
    const paths: string[] = [];
    for (const clip of clips.current) {
      const ext = clip.type === "audio/mp4" ? "m4a" : clip.type === "audio/ogg" ? "ogg" : "webm";
      const path = `${familyId}/${userId}/${crypto.randomUUID()}.${ext}`;
      if ((await bucket.upload(path, clip, { contentType: clip.type })).error) {
        if (paths.length) await bucket.remove(paths);
        return setError("Could not save your recording. Please try again.");
      }
      paths.push(path);
    }
    const problem = await createStory(familyId, language, transcript, paths);
    if (problem) { if (paths.length) await bucket.remove(paths); setError(problem); }
  }

  const told = lines.filter((l) => l.startsWith("Storyteller:"));
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
      {!question ? (
        <>
          <label className="w-full text-left">Language<LanguageSelect className="field" value={language} onChange={(e) => setLanguage(e.target.value)} /></label>
          <label className="flex items-center gap-3 text-left"><input type="checkbox" className="size-6 shrink-0" checked={consent} onChange={(e) => setConsent(e.target.checked)} />I agree to be recorded while I answer. My voice is sent to Sarvam AI to be written down, and the recording is deleted unless I tick the box below.</label>
          <label className="flex items-center gap-3 text-left"><input type="checkbox" className="size-6 shrink-0" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Keep my original recording with the story, private to me until I choose to share it.</label>
          <button type="button" className="btn min-h-16 text-lg" disabled={!consent || status === "thinking"} onClick={() => send()}>{status === "thinking" ? "Getting ready…" : "🎙 Start Sharing Your Story"}</button>
        </>
      ) : (
        <>
          <p aria-live="polite" className="card w-full font-serif text-2xl">{question}</p>
          {voice && <audio key={voice.length} controls autoPlay src={voice} className="w-full" />}
          <div aria-hidden className="flex h-16 items-center gap-1">
            {Array.from({ length: 24 }, (_, i) => <span key={i} className={`w-1.5 rounded-full bg-orange-800 ${status === "listening" ? "animate-pulse motion-reduce:animate-none" : "opacity-30"}`} style={{ height: 12 + ((i * 17) % 48), animationDelay: `${(i % 6) * 120}ms` }} />)}
          </div>
          <p role="status" className="font-bold">{status === "listening" ? "● Recording. Take your time (up to 30 seconds per answer)." : status === "thinking" ? "Listening back…" : "Paused. Nothing is being recorded."}</p>
          <button type="button" className="btn min-h-16 w-full text-lg" disabled={status === "thinking" || saving} onClick={answer}>{status === "listening" ? "I have finished answering" : "🎙 Answer"}</button>
          <button type="button" className="min-h-11 underline disabled:opacity-50" disabled={!told.length || status !== "idle" || saving} onClick={() => start(() => finish(told.map((l) => l.slice(13)).join("\n")))}>{saving ? "Writing your story…" : "End and create my story"}</button>
          {!!told.length && <details className="w-full text-left"><summary>What I heard</summary>{told.map((l, i) => <p key={i} className="mt-2">{l.slice(13)}</p>)}</details>}
        </>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </div>
  );
}
