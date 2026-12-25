import "server-only";
import { sarvamKey } from "./config";

export class SarvamError extends Error {
  constructor(public status: number) { super(`Sarvam request failed (${status})`); }
}
export async function sarvam<T>(url: string, body: FormData | object): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(url, {
    method: "POST",
    headers: { "api-subscription-key": sarvamKey(), ...(form ? {} : { "Content-Type": "application/json" }) },
    body: form ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok) throw new SarvamError(res.status);
  return res.json() as Promise<T>;
}
