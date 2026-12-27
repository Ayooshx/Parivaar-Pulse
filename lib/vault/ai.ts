import "server-only";
import { sarvamKey } from "@/lib/sarvam/config";
import { sarvam, SarvamError } from "@/lib/sarvam/request";

const BASE = "https://api.sarvam.ai";
/** The OpenAI-compatible /v2 endpoints take a Bearer token. */
async function v2<T>(path: string, body: object) {
  const res = await fetch(`${BASE}/v2/${path}`, {
    method: "POST", headers: { Authorization: `Bearer ${sarvamKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new SarvamError(res.status);
  return res.json() as Promise<T>;
}
export async function embed(input: string[]) {
  const res = await v2<{ data: { index: number; embedding: number[] }[] }>("embeddings", { model: "embeddinggemma-2", input });
  return res.data.sort((a, b) => a.index - b.index).map((d) => JSON.stringify(d.embedding));
}
export async function ask(system: string, user: string, max_tokens = 1500) {
  const res = await v2<{ choices: { message: { content: string | null } }[] }>("chat/completions", {
    model: "sarvam-105b", messages: [{ role: "system", content: system }, { role: "user", content: user }],
    reasoning_effort: "low", temperature: 0.2, max_tokens,
  });
  return res.choices[0].message.content?.trim() ?? "";
}
async function get<T>(path: string) {
  const res = await fetch(`${BASE}/doc-ai/v1/job/${path}`, { headers: { "api-subscription-key": sarvamKey() }, signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (!res.ok) throw new SarvamError(res.status);
  return res.json() as Promise<T>;
}
export async function submitParse(file: Blob, name: string) {
  const form = new FormData();
  form.append("file", file, name);
  form.append("output_format", "md");
  return (await sarvam<{ job_id: string }>(`${BASE}/doc-ai/v1/job/parse`, form)).job_id;
}
/** Returns null while the job is still running. */
export async function parseResult(jobId: string) {
  const job = encodeURIComponent(jobId);
  const state = (await get<{ status: string }>(`${job}/status`)).status.toLowerCase();
  if (state === "failed" || state === "rejected") throw new Error("Document could not be read");
  if (state !== "completed" && state !== "partially_completed") return null;
  const res = await get<{ documents: { language?: string; pages: { page_num: number; blocks: { text: string; reading_order: number }[] }[] }[] }>(`${job}/results`);
  const pages = res.documents.flatMap((d) => d.pages).sort((a, b) => a.page_num - b.page_num);
  return { language: res.documents[0]?.language ?? null, text: pages.map((p) => [...p.blocks].sort((a, b) => a.reading_order - b.reading_order).map((b) => b.text).join("\n")).join("\n\n") };
}
