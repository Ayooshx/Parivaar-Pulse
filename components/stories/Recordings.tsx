"use client";
import { useState, useTransition } from "react";
import { manageRecordings } from "@/lib/actions/stories";

export function Recordings({ id, urls, owner, shared }: { id: string; urls: string[]; owner: boolean; shared: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();
  return (
    <section className="card">
      <h2 className="text-xl font-semibold">Original recording</h2>
      {urls.map((url, i) => <label key={url} className="mt-2 block text-sm">Part {i + 1}<audio controls preload="metadata" src={url} className="w-full" /></label>)}
      {owner && (
        <>
          <label className="mt-3 flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={shared} disabled={busy} onChange={(e) => start(async () => setMessage(await manageRecordings(id, e.target.checked ? "share" : "unshare")))} />People who can see this story may hear my recording</label>
          <details><summary>Delete my recording</summary><button type="button" className="btn" disabled={busy} onClick={() => start(async () => setMessage(await manageRecordings(id, "delete")))}>Yes, delete it permanently</button></details>
          <p role="status">{message}</p>
        </>
      )}
    </section>
  );
}
