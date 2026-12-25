"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguageSelect } from "@/components/LanguageSelect";
import { sendMessage } from "@/lib/actions/messages";
import { createClient } from "@/lib/supabase/client";
import { supabaseEnv } from "@/lib/supabase/env";

const MAX_SECONDS = 30;
const MAX_BYTES = 10 * 1024 * 1024;
const FORMATS = { "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg" } as const;
type Props = { familyId: string; userId: string; from: string };

function put(url: string, blob: Blob, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const body = new FormData();
    body.append("cacheControl", "3600");
    body.append("", blob);
    xhr.open("PUT", url);
    xhr.setRequestHeader("apikey", supabaseEnv()[1]);
    xhr.timeout = 60000;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error("upload failed")));
    xhr.onerror = xhr.ontimeout = () => reject(new Error("upload failed"));
    xhr.send(body);
  });
}

export function VoiceRecorder({ familyId, userId, from }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "starting" | "recording" | "preview" | "sending">("idle");
  const [seconds, setSeconds] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [clip, setClip] = useState<{ blob: Blob; url: string }>();
  const [original, setOriginal] = useState(from);
  const recorder = useRef<MediaRecorder>(null);
  const timer = useRef<number>(undefined);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearInterval(timer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);

  async function start() {
    setError("");
    setClip(undefined);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return setError("This browser cannot record audio. Use a current browser over HTTPS.");
    }
    setStatus("starting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tracks = stream.getTracks();
      const release = () => tracks.forEach((t) => t.stop());
      if (!alive.current) return release();
      const mimeType = Object.keys(FORMATS).find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        window.clearInterval(timer.current);
        release();
        if (!alive.current) return;
        const blob = new Blob(chunks, { type: rec.mimeType.split(";")[0] });
        if (!blob.size || blob.size > MAX_BYTES || !(blob.type in FORMATS)) {
          setStatus("idle");
          return setError("That recording could not be used. Please try again.");
        }
        setClip({ blob, url: URL.createObjectURL(blob) });
        setStatus("preview");
      };
      rec.start();
      recorder.current = rec;
      const began = Date.now();
      setSeconds(0);
      setStatus("recording");
      timer.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - began) / 1000);
        setSeconds(Math.min(elapsed, MAX_SECONDS));
        if (elapsed >= MAX_SECONDS && rec.state === "recording") rec.stop();
      }, 250);
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      setStatus("idle");
      setError(e instanceof DOMException && e.name === "NotAllowedError"
        ? "Microphone access is blocked. Allow it in your browser settings."
        : "Could not start the microphone. Check that one is connected.");
    }
  }

  async function send() {
    if (!clip) return;
    setStatus("sending");
    setError("");
    setProgress(0);
    const bucket = createClient().storage.from("family-audio");
    const path = `${familyId}/${userId}/${crypto.randomUUID()}.${FORMATS[clip.blob.type as keyof typeof FORMATS]}`;
    try {
      const signed = await bucket.createSignedUploadUrl(path);
      if (signed.error) throw signed.error;
      await put(signed.data.signedUrl, clip.blob, setProgress);
      const result = await sendMessage(familyId, path, original);
      if (result.error) {
        await bucket.remove([path]);
        throw new Error(result.error);
      }
      setClip(undefined);
      setStatus("idle");
    } catch {
      setStatus("preview");
      setError("Could not send. Check your connection, refresh to see if it arrived, then try again.");
    }
  }

  const busy = status === "starting" || status === "sending";
  return (
    <section className="mt-4 rounded-lg border border-orange-200 bg-white p-4">
      <label className="block max-w-xs">I am speaking<LanguageSelect value={original} onChange={(e) => setOriginal(e.target.value)} disabled={busy} className="field" /></label>
      {status === "recording" && (
        <p className="mt-3 font-semibold text-red-700"><span aria-hidden>● </span><span role="status">Recording</span> {seconds}s / {MAX_SECONDS}s</p>
      )}
      {clip && <audio controls src={clip.url} className="mt-3 w-full" />}
      {status === "sending" && <label className="mt-3 block">Sending… {progress}%<progress max={100} value={progress} className="block w-full" /></label>}
      <div className="mt-3 flex flex-wrap gap-2">
        {status === "recording" ? (
          <button type="button" className="btn" onClick={() => recorder.current?.state === "recording" && recorder.current.stop()}>Stop</button>
        ) : (
          <button type="button" className="btn" onClick={start} disabled={busy}>{clip ? "Record again" : "Start recording"}</button>
        )}
        {clip && <button type="button" className="btn" onClick={send} disabled={busy}>Send</button>}
        <button type="button" className="px-3 py-2 underline" onClick={() => router.refresh()}>Refresh messages</button>
      </div>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
    </section>
  );
}
