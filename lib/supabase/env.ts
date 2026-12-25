export function supabaseEnv() {
  // Literal property access lets Next.js inline these in the browser bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase env vars missing: see .env.example");
  return [url, key] as const;
}
