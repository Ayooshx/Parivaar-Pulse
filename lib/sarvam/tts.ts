import "server-only";
import type { LanguageCode } from "@/lib/languages";
import { SARVAM } from "./config";
import { sarvam } from "./request";
import voices from "./voices.json";

export async function speak(text: string, language: LanguageCode) {
  if (text.length > 2500) throw new Error("Text is too long for speech");
  const res = await sarvam<{ audios: string[] }>(SARVAM.tts.url, {
    text, language_code: language, model: SARVAM.tts.model, speaker: voices[language],
  });
  if (!res.audios?.[0]) throw new Error("No audio returned");
  return Buffer.from(res.audios[0], "base64"); // WAV by default
}
