import "server-only";
import { sarvamKey } from "@/lib/sarvam/config";

async function call<T>(path: string, method = "GET", body?: object) {
  const res = await fetch(`https://chat.sarvamclaw.sarvam.ai/v1/${path}`, {
    method, cache: "no-store", signal: AbortSignal.timeout(20000), body: body && JSON.stringify(body),
    headers: { Authorization: `Bearer ${sarvamKey()}`, "X-Panja-Origin": "managed_agents", ...(body && { "Content-Type": "application/json" }) },
  });
  if (!res.ok) throw new Error(`Managed Agents request failed (${res.status})`);
  return (method === "DELETE" ? null : await res.json()) as T;
}

export async function startTurn(text: string) {
  const agentId = process.env.SARVAM_CURATOR_AGENT_ID;
  if (!agentId) throw new Error("SARVAM_CURATOR_AGENT_ID is not set");
  const session = await call<{ id: string }>("conversations", "POST", { agentId });
  const turn = await call<{ responseId: string }>("responses", "POST", { id: session.id, stream: false, message: { id: crypto.randomUUID(), role: "user", parts: [{ type: "text", text }] } });
  return { session_id: session.id, response_id: turn.responseId };
}

/** Returns null while the agent is still working. */
export async function readTurn(session: string, response: string) {
  const base = `conversations/${encodeURIComponent(session)}/responses/${encodeURIComponent(response)}`;
  const { status } = await call<{ status: string }>(`${base}/status`);
  if (status === "in_progress") return null;
  if (status !== "completed") throw new Error(`Agent turn ${status}`);
  const turn = await call<{ output: { parts: { type: string; text?: string }[] }[] }>(base);
  return turn.output.flatMap((m) => m.parts).filter((p) => p.type === "text").map((p) => p.text).join("");
}

/** Removes the family data held in the agent session. */
export const endSession = (session: string) => call(`conversations/${encodeURIComponent(session)}`, "DELETE").catch(() => console.error("Could not delete curator session"));
