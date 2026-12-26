import "server-only";
import { sarvam } from "./request";

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type ChatMessage = { role: "system" | "user" | "assistant" | "tool"; content: string | null; tool_calls?: ToolCall[]; tool_call_id?: string };

export async function chat(messages: ChatMessage[], tools: object[], allowTools: boolean) {
  const res = await sarvam<{ choices: { message: ChatMessage }[] }>("https://api.sarvam.ai/v1/chat/completions", {
    model: "sarvam-105b", messages, tools, tool_choice: allowTools ? "auto" : "none",
    reasoning_effort: "low", temperature: 0.2, max_tokens: 1500,
  });
  return res.choices[0].message;
}
