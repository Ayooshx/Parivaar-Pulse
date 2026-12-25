import { ActionForm } from "@/components/ActionForm";
import { LanguageSelect } from "@/components/LanguageSelect";
import { saveProfile } from "@/lib/actions";
import { requireUser, safeNext } from "@/lib/auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const { supabase, userId } = await requireUser("/onboarding");
  const { data, error } = await supabase.from("profiles").select().eq("id", userId).maybeSingle();
  if (error) throw error;
  return (
    <>
      <h1 className="text-2xl font-semibold">Your profile</h1>
      <ActionForm action={saveProfile.bind(null, next)} submit="Save profile">
        <label>Display name<input name="display_name" required maxLength={60} defaultValue={data?.display_name} className="field" /></label>
        <label>Preferred language<LanguageSelect name="preferred_language" defaultValue={data?.preferred_language ?? "en-IN"} className="field" /></label>
        <label>Timezone<input name="timezone" required list="zones" defaultValue={data?.timezone ?? "Asia/Kolkata"} className="field" /></label>
        <datalist id="zones">{Intl.supportedValuesOf("timeZone").map((z) => <option key={z} value={z} />)}</datalist>
      </ActionForm>
    </>
  );
}
