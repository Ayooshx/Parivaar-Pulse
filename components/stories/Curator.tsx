"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { checkCuration, decide, startCuration } from "@/lib/actions/curator";

export function CuratorButtons({ familyId, running }: { familyId: string; running?: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(async () => { if (await checkCuration(running)) router.refresh(); }, 4000);
    return () => clearInterval(timer);
  }, [running, router]);
  return (
    <div>
      <button type="button" className="btn" disabled={busy || !!running} onClick={() => start(async () => setMessage(await startCuration(familyId)))}>{running ? "The curator is reading…" : "Run the curator"}</button>
      <p role="status">{message}</p>
    </div>
  );
}

export function Decide({ id, index, canApprove }: { id: string; index: number; canApprove: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();
  const go = (approve: boolean) => start(async () => setMessage(await decide(id, index, approve)));
  return (
    <div className="mt-2 flex gap-3">
      {canApprove && <button type="button" className="btn" disabled={busy} onClick={() => go(true)}>Approve</button>}
      <button type="button" className="min-h-11 underline" disabled={busy} onClick={() => go(false)}>Dismiss</button>
      <span role="status">{message}</span>
    </div>
  );
}
