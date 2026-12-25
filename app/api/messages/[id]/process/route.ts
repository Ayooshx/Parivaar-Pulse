import { isLanguage } from "@/lib/languages";
import { SarvamError } from "@/lib/sarvam/request";
import { transcribe } from "@/lib/sarvam/stt";
import { translate } from "@/lib/sarvam/translate";
import { speak } from "@/lib/sarvam/tts";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;
const MAX_ATTEMPTS = 5;
const reply = (status: number, message: string) => Response.json({ message }, { status });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return reply(401, "Sign in required.");
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const language: unknown = body?.language;
  if (!isLanguage(language)) return reply(400, "Choose a language.");
  // Read with the user's client, so RLS allows only circle members.
  const { data: m } = await supabase.from("voice_messages").select().eq("id", id).maybeSingle();
  if (!m) return reply(404, "Message not found.");

  let fail: (() => Promise<unknown>) | undefined;
  try {
    const admin = createAdminClient();
    const row = { message_id: m.id, language };
    const added = await admin.from("voice_translations").upsert(row, { onConflict: "message_id,language", ignoreDuplicates: true });
    if (added.error) throw added.error;
    const { data: job, error } = await admin.from("voice_translations").select().match(row).single();
    if (error) throw error;
    if (job.status === "completed") return reply(200, "Done.");
    if (job.status === "processing" && job.started_at && Date.now() - Date.parse(job.started_at) < 120_000) return reply(409, "Already being translated. Try again shortly.");
    if (job.attempts >= MAX_ATTEMPTS) return reply(429, "Retry limit reached for this language.");
    const attempt = job.attempts + 1;
    // Claim the job: only one request can move the counter forward.
    const claim = await admin.from("voice_translations").update({ status: "processing", attempts: attempt, started_at: new Date().toISOString() })
      .eq("id", job.id).eq("attempts", job.attempts).select("id");
    if (claim.error) throw claim.error;
    if (!claim.data.length) return reply(409, "Already being translated. Try again shortly.");
    const save = async (values: { status: "completed" | "failed"; translated_text?: string; audio_path?: string }) => {
      const result = await admin.from("voice_translations").update(values).eq("id", job.id).eq("attempts", attempt);
      if (result.error) throw result.error;
    };
    fail = () => save({ status: "failed" });

    // Transcribe once; every language reuses it.
    let { original_transcript: transcript, detected_language: source } = m;
    if (!transcript) {
      const file = await admin.storage.from("family-audio").download(m.original_audio_path);
      if (file.error) throw file.error;
      const result = await transcribe(file.data, m.original_audio_path.split("/").pop()!);
      transcript = result.transcript.trim();
      if (!transcript) throw new Error("No speech detected");
      source = result.language_code;
      const saved = await admin.from("voice_messages").update({ original_transcript: transcript, detected_language: source, processing_status: "completed" }).eq("id", m.id);
      if (saved.error) throw saved.error;
    }
    const from = isLanguage(source) ? source : m.original_language;
    if (from === language) {
      // Already in this language: the original recording is the audio.
      await save({ status: "completed", translated_text: transcript });
      return reply(200, "Done.");
    }
    const translated = await translate(transcript, from, language);
    const path = `${m.family_id}/${m.sender_id}/${m.id}-${language}.wav`;
    const upload = await admin.storage.from("family-audio").upload(path, await speak(translated, language), { contentType: "audio/wav", upsert: true });
    if (upload.error) throw upload.error;
    await save({ status: "completed", translated_text: translated, audio_path: path });
    return reply(200, "Done.");
  } catch (error) {
    // Never log transcripts or audio.
    console.error("Processing failed", id, error instanceof Error ? error.message : (error as { message?: string })?.message);
    await fail?.().catch(() => console.error("Could not mark failed", id));
    const status = error instanceof SarvamError ? error.status : 500;
    if (status === 402) return reply(502, "Sarvam credits are used up.");
    if (status === 429) return reply(502, "Sarvam is busy. Try again in a minute.");
    return reply(500, "Translation failed. Please retry.");
  }
}
