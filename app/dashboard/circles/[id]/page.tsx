import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { createInvite } from "@/lib/actions";
import { requireProfile } from "@/lib/auth";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, userId } = await requireProfile();
  const circle = await supabase.from("families").select("name").eq("id", id).maybeSingle();
  if (!circle.data) notFound();
  const members = await supabase.from("family_members").select("user_id, role").eq("family_id", id).order("created_at");
  if (members.error) throw members.error;
  const profiles = await supabase.from("profiles").select("id, display_name").in("id", members.data.map((m) => m.user_id));
  if (profiles.error) throw profiles.error;
  const isAdmin = members.data.some((m) => m.user_id === userId && m.role === "admin");
  return (
    <>
      <h1 className="text-2xl font-semibold break-words">{circle.data.name}</h1>
      <Link href={`/dashboard/messages/${id}`} className="btn mt-4 inline-block">Voice messages</Link>
      <h2 className="mt-4 font-semibold">Members</h2>
      <ul className="mt-2">
        {members.data.map((m) => (
          <li key={m.user_id}>{profiles.data.find((p) => p.id === m.user_id)?.display_name ?? "Member"}{m.role === "admin" && " (admin)"}</li>
        ))}
      </ul>
      {isAdmin && (
        <>
          <p className="mt-6">Links last 7 days. A new link cancels the previous one. Share it only with people you trust.</p>
          <ActionForm action={createInvite.bind(null, id)} submit="Create invitation link" />
        </>
      )}
    </>
  );
}
