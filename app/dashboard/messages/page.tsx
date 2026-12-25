import Link from "next/link";
import { requireProfile } from "@/lib/auth";

export default async function Page() {
  const { supabase } = await requireProfile("/dashboard/messages");
  const { data, error } = await supabase.from("families").select("id, name").order("created_at");
  if (error) throw error;
  return (
    <>
      <h1 className="text-2xl font-semibold">Voice Messages</h1>
      {!data.length && <p className="mt-3">Create or join a circle first.</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {data.map((c) => (
          <li key={c.id}><Link href={`/dashboard/messages/${c.id}`} className="block rounded-lg border border-orange-200 bg-white p-4 break-words hover:bg-orange-100">{c.name}</Link></li>
        ))}
      </ul>
    </>
  );
}
