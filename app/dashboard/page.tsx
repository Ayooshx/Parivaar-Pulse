import Link from "next/link";
import { requireProfile } from "@/lib/auth";

export default async function Dashboard() {
  const { supabase, profile } = await requireProfile();
  const { data, error } = await supabase.from("families").select("id, name").order("created_at");
  if (error) throw error;
  return (
    <>
      <h1 className="text-2xl font-semibold">Namaste, {profile.display_name}</h1>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {data.map((c) => (
          <li key={c.id}><Link href={`/dashboard/circles/${c.id}`} className="block rounded-lg border border-orange-200 bg-white p-4 break-words hover:bg-orange-100">{c.name}</Link></li>
        ))}
      </ul>
      {!data.length && <p className="mt-4">No circles yet. Create one, or open an invitation link.</p>}
      <Link href="/dashboard/circles/new" className="btn mt-6 inline-block">Create a circle</Link>
    </>
  );
}
