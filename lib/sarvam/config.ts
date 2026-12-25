import "server-only";

export const SARVAM = {
  stt: { url: "https://api.sarvam.ai/speech-to-text", model: "saaras:v4" },
  translate: { url: "https://api.sarvam.ai/translate", model: "mayura:v1" },
  tts: { url: "https://api.sarvam.ai/text-to-speech", model: "bulbul:v4-flash" },
} as const;

export function sarvamKey() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set");
  return key;
}
