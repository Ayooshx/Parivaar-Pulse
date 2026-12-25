"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function AvatarUpload({ userId, current }: { userId: string; current: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setStatus("Uploading…");
    try {
      // Crop and resize in the browser; this also strips location metadata.
      const image = await createImageBitmap(file);
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      if (!blob) throw new Error("no image");
      const supabase = createClient();
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const stored = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
      if (stored.error) throw stored.error;
      const saved = await supabase.from("profiles").update({ avatar_path: path }).eq("id", userId);
      if (saved.error) throw saved.error;
      if (current) await supabase.storage.from("avatars").remove([current]);
      setStatus("Photo saved.");
      router.refresh();
    } catch {
      setStatus("Could not save that photo. Try a JPG or PNG.");
    }
    setBusy(false);
  }

  return (
    <div>
      <label className="block text-sm font-bold">Profile picture
        <input type="file" accept="image/*" disabled={busy} className="field mt-1" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      <p role="status" className="mt-1 text-sm">{status}</p>
    </div>
  );
}
