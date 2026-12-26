import { createClient } from "@/lib/supabase/server";
import { parseResult, submitParse } from "@/lib/vault/ai";

export const maxDuration = 60;

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const { id } = await params;
  const { data: m } = await supabase.from("memories").select().eq("id", id).maybeSingle();
  if (!auth?.claims || !m || m.uploaded_by !== auth.claims.sub || !m.file_path) return Response.json({ message: "Not allowed." }, { status: 403 });
  if (m.status === "review" || m.status === "saved") return Response.json({ status: m.status });
  try {
    if (!m.job_id || m.status === "failed") {
      const file = await supabase.storage.from("memories").download(m.file_path);
      if (file.error) throw file.error;
      const job_id = await submitParse(file.data, m.file_path.split("/").pop()!);
      await supabase.from("memories").update({ job_id, status: "processing" }).eq("id", id);
    } else {
      const result = await parseResult(m.job_id);
      if (result) {
        await supabase.from("memories").update({ original_text: result.text, extracted_text: result.text, language: result.language, status: "review" }).eq("id", id);
        return Response.json({ status: "review" });
      }
    }
    return Response.json({ status: "processing" });
  } catch (error) {
    console.error("Document processing failed", id, error instanceof Error ? error.message : "unknown");
    await supabase.from("memories").update({ status: "failed" }).eq("id", id);
    return Response.json({ message: "Could not read this document. Parse accepts up to 20 pages. Retry, or type the text yourself." }, { status: 502 });
  }
}
