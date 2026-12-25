import "server-only";
import { SARVAM } from "./config";
import { sarvam } from "./request";

export async function transcribe(audio: Blob, filename: string) {
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", SARVAM.stt.model);
  form.append("mode", "transcribe");
  form.append("language_code", "unknown");
  return sarvam<{ transcript: string; language_code: string | null }>(SARVAM.stt.url, form);
}
