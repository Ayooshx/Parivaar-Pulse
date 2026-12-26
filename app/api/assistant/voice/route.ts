import { isLanguage } from "@/lib/languages";
import { transcribe } from "@/lib/sarvam/stt";
import { speak } from "@/lib/sarvam/tts";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 30;
const reply = (status: number, message: string) => Response.json({ message }, { status });

/** multipart "audio" returns a transcript; JSON {text, language} returns WAV speech. */
export async function POST(request: Request) {
  const { data: auth } = await (await createClient()).auth.getClaims();
  if (!auth?.claims) return reply(401, "Please sign in again.");
  try {
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const audio = (await request.formData()).get("audio");
      if (!(audio instanceof File) || !audio.size || audio.size > 4_000_000 || !/^audio\/(webm|mp4|ogg)/.test(audio.type)) return reply(400, "That recording could not be used.");
      const extension = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
      const { transcript } = await transcribe(audio, `question.${extension}`);
      return transcript.trim() ? Response.json({ transcript: transcript.trim() }) : reply(422, "I could not hear any words. Please try again.");
    }
    const body = await request.json().catch(() => null);
    if (typeof body?.text !== "string" || !body.text.trim() || !isLanguage(body.language)) return reply(400, "Nothing to speak.");
    return new Response(new Uint8Array(await speak(body.text.slice(0, 1500), body.language)), { headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Assistant voice failed", error instanceof Error ? error.message : "unknown");
    return reply(502, "Voice is unavailable right now. You can still type.");
  }
}
