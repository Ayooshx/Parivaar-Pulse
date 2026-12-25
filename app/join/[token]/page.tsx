import { ActionForm } from "@/components/ActionForm";
import { acceptInvite } from "@/lib/actions";
import { requireProfile } from "@/lib/auth";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { supabase } = await requireProfile(`/join/${token}`);
  const { data, error } = await supabase.rpc("invite_preview", { token });
  if (error) throw error;
  if (!data) return <p role="alert">This invitation is invalid or has expired. Ask for a new link.</p>;
  return (
    <>
      <h1 className="text-2xl font-semibold break-words">Join {data}</h1>
      <ActionForm action={acceptInvite.bind(null, token)} submit="Join circle" />
    </>
  );
}
