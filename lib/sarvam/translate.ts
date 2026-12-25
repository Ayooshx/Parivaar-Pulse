import "server-only";
import { SARVAM } from "./config";
import { sarvam } from "./request";

/** Mayura takes up to 1,000 characters, so split at word boundaries. */
export async function translate(text: string, source: string, target: string) {
  const parts = text.match(/[\s\S]{1,1000}(?=\s|$)|[\s\S]{1,1000}/g) ?? [];
  const out: string[] = [];
  for (const input of parts) {
    const res = await sarvam<{ translated_text: string }>(SARVAM.translate.url, {
      input: input.trim(), source_language_code: source, target_language_code: target,
      model: SARVAM.translate.model, mode: "modern-colloquial",
    });
    out.push(res.translated_text);
  }
  return out.join(" ");
}
