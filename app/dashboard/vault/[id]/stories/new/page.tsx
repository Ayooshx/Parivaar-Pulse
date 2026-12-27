import { notFound } from "next/navigation";
import { StoryChat } from "@/components/stories/StoryChat";
import { requireProfile } from "@/lib/auth";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, userId, profile } = await requireProfile();
  if (!(await supabase.from("families").select("id").eq("id", id).maybeSingle()).data) notFound();
  return (
    <>
      <h1 className="mb-4 text-center text-3xl font-semibold">Every family has stories worth remembering</h1>
      <StoryChat familyId={id} userId={userId} preferred={profile.preferred_language} />
    </>
  );
}
