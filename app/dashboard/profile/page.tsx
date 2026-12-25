import { ActionForm } from "@/components/ActionForm";
import { Avatar } from "@/components/Avatar";
import { AvatarUpload } from "@/components/AvatarUpload";
import { LanguageSelect } from "@/components/LanguageSelect";
import { logout, saveProfile } from "@/lib/actions";
import { saveContact } from "@/lib/actions/contact";
import { requireProfile } from "@/lib/auth";
import { avatarUrls } from "@/lib/avatars";

export default async function Page() {
  const { supabase, userId, profile } = await requireProfile("/dashboard/profile");
  const url = (await avatarUrls(supabase, [profile])).get(userId);
  const contact = await supabase.from("contact_numbers").select().eq("user_id", userId).maybeSingle();
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <h1 className="text-3xl font-semibold">Profile and Settings</h1>
      <section className="card">
        <div className="mb-3 flex items-center gap-3"><Avatar name={profile.display_name} url={url} /><p className="font-bold">{profile.display_name}</p></div>
        <AvatarUpload userId={userId} current={profile.avatar_path} />
      </section>
      <section className="card">
        <h2 className="text-xl font-semibold">Language and time</h2>
        <ActionForm keepValues action={saveProfile.bind(null, "/dashboard/profile")} submit="Save preferences">
          <label>Display name<input name="display_name" required maxLength={60} defaultValue={profile.display_name} className="field" /></label>
          <label>Preferred language<LanguageSelect name="preferred_language" defaultValue={profile.preferred_language} className="field" /></label>
          <label>Timezone<input name="timezone" required list="zones" defaultValue={profile.timezone} className="field" /></label>
          <datalist id="zones">{Intl.supportedValuesOf("timeZone").map((z) => <option key={z} value={z} />)}</datalist>
        </ActionForm>
      </section>
      <section className="card">
        <h2 className="text-xl font-semibold">Family calls</h2>
        <ActionForm keepValues action={saveContact} submit="Save">
          <label>Phone number<input name="phone" type="tel" autoComplete="tel" defaultValue={contact.data?.phone} className="field" /></label>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="share" defaultChecked={!!contact.data} className="size-5" />Show my number to people in my circles</label>
        </ActionForm>
      </section>
      <form action={logout}><button className="min-h-11 underline">Log out</button></form>
    </div>
  );
}
