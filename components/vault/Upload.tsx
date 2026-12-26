"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

export function Upload({ familyId, userId }: { familyId: string; userId: string }) {
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");

  async function add(file?: File, note = false) {
    if (!note && (!file || !TYPES[file.type] || file.size > 20 * 1024 * 1024)) return setStatus("Choose a JPG, PNG, WEBP or PDF up to 20 MB.");
    setStatus("Uploading…");
    const supabase = createClient();
    const path = file ? `${familyId}/${userId}/${crypto.randomUUID()}.${TYPES[file.type]}` : null;
    if (file && path && (await supabase.storage.from("memories").upload(path, file)).error) return setStatus("Upload failed. Try again.");
    const { data, error } = await supabase.from("memories").insert({
      family_id: familyId, title: file?.name.replace(/\.\w+$/, "").slice(0, 160) || "New family story",
      category: note ? "stories" : "other", file_path: path, mime: file?.type ?? null, status: note ? "review" : "uploaded",
    }).select("id").single();
    if (error) {
      if (path) await supabase.storage.from("memories").remove([path]);
      return setStatus("Could not add the memory. Try again.");
    }
    router.push(`/dashboard/vault/${familyId}/${data.id}`);
  }

  return (
    <section id="upload" className="card" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (consent) add(e.dataTransfer.files[0]); else setStatus("Please tick the consent box first."); }}>
      <h2 className="text-xl font-semibold">Upload a memory</h2>
      <label className="my-2 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />I have the right to add this. Documents and text are sent to Sarvam AI to be read and indexed.</label>
      <div className="rounded-xl border-2 border-dashed border-orange-200 p-4 text-center">
        <p>Drop a photograph, letter, recipe or PDF here</p>
        <input type="file" aria-label="Choose a file" accept={Object.keys(TYPES).join()} disabled={!consent} className="field mt-2" onChange={(e) => add(e.target.files?.[0])} />
        <button type="button" className="mt-2 min-h-11 underline disabled:opacity-50" disabled={!consent} onClick={() => add(undefined, true)}>Write a story or note instead</button>
      </div>
      <p role="status" className="mt-1 text-sm">{status}</p>
    </section>
  );
}
