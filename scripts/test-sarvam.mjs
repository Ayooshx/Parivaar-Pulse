// Run: node --env-file=.env.local scripts/test-sarvam.mjs [--voices]   (uses Sarvam credits)
import { readFile, writeFile } from "node:fs/promises";
const voices = JSON.parse(await readFile(new URL("../lib/sarvam/voices.json", import.meta.url)));

async function call(path, body) {
  const form = body instanceof FormData;
  const res = await fetch(`https://api.sarvam.ai/${path}`, {
    method: "POST",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY, ...(form ? {} : { "Content-Type": "application/json" }) },
    body: form ? body : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} ${res.status}: ${await res.text()}`);
  return res.json();
}
const speak = async (text, language_code) =>
  Buffer.from((await call("text-to-speech", { text, language_code, model: "bulbul:v4-flash", speaker: voices[language_code] })).audios[0], "base64");

if (process.argv.includes("--voices")) {
  for (const code of Object.keys(voices)) {
    await speak("Hello", code).then(() => console.log("OK", code), (e) => console.log("FAIL", code, e.message));
  }
} else {
  const bengali = await speak("আমি ভালো আছি। তুমি কেমন আছ?", "bn-IN");
  console.log("1. Bulbul Bengali OK");
  const form = new FormData();
  form.append("file", new Blob([bengali], { type: "audio/wav" }), "test.wav");
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  form.append("language_code", "unknown");
  const heard = await call("speech-to-text", form);
  console.log("2. Saaras:", heard.language_code, heard.transcript);
  const { translated_text } = await call("translate", {
    input: heard.transcript, source_language_code: heard.language_code, target_language_code: "en-IN",
    model: "mayura:v1", mode: "modern-colloquial",
  });
  console.log("3. Mayura:", translated_text);
  await writeFile("test-translation.wav", await speak(translated_text, "en-IN"));
  console.log("4. Bulbul English OK: play test-translation.wav");
}
