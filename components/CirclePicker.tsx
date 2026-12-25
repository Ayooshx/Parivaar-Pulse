import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

/** Goes straight to the module when there is only one circle. */
export async function CirclePicker({ base, title }: { base: string; title: string }) {
  const { supabase } = await requireProfile(base);
  const { data, error } = await supabase.from("families").select("id, name").order("created_at");
  if (error) throw error;
  if (data.length === 1) redirect(`${base}/${data[0].id}`);
  return (
    <>
      <h1 className="text-3xl font-semibold">{title}</h1>
      {!data.length && <p className="mt-3">Join a circle with an invitation link, or <Link className="underline" href="/dashboard/circles/new">create one</Link>.</p>}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {data.map((c) => <li key={c.id}><Link href={`${base}/${c.id}`} className="card block">{c.name}</Link></li>)}
      </ul>
    </>
  );
}
