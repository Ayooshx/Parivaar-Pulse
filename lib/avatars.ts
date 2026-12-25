import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Person = { id: string; avatar_path: string | null };

export async function avatarUrls(supabase: Awaited<ReturnType<typeof createClient>>, people: Person[]) {
  const paths = people.flatMap((p) => p.avatar_path ?? []);
  const { data } = paths.length ? await supabase.storage.from("avatars").createSignedUrls(paths, 3600) : { data: [] };
  return new Map(people.map((p) => [p.id, data?.find((d) => d.path === p.avatar_path)?.signedUrl]));
}
