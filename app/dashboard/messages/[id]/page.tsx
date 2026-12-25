import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { Avatar } from "@/components/Avatar";
import { avatarUrls } from "@/lib/avatars";
import { KeepsakeFields } from "@/components/KeepsakeFields";
import { saveKeepsake } from "@/lib/actions/keepsakes";
import { Translation } from "@/components/Translation";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { requireProfile } from "@/lib/auth";
import { LANGUAGES, isLanguage } from "@/lib/languages";

const language = (code: string) => (isLanguage(code) ? LANGUAGES[code] : code);

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, userId, profile } = await requireProfile();
  const circle = await supabase.from("families").select("id, name").eq("id", id).maybeSingle();
  if (!circle.data) notFound();

  const [messages, members] = await Promise.all([
    supabase.from("voice_messages").select().eq("family_id", circle.data.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("family_members").select("user_id").eq("family_id", circle.data.id),
  ]);
  if (messages.error) throw messages.error;
  if (members.error) throw members.error;
  const feed = messages.data.reverse();
  const ids = [...new Set([...members.data.map((m) => m.user_id), ...feed.map((m) => m.sender_id)])];
  const people = await supabase.from("profiles").select("id, display_name, avatar_path").in("id", ids);
  if (people.error) throw people.error;
  const photos = await avatarUrls(supabase, people.data);
  const translations = await supabase.from("voice_translations").select().in("message_id", feed.map((m) => m.id));
  if (translations.error) throw translations.error;
  const signed = feed.length
    ? await supabase.storage.from("family-audio").createSignedUrls([...feed.map((m) => m.original_audio_path), ...translations.data.flatMap((t) => t.audio_path ?? [])], 600)
    : { data: [], error: null };
  if (signed.error) throw signed.error;
  const urls = new Map(signed.data.map((s) => [s.path, s.signedUrl]));
  const time = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: profile.timezone });

  return (
    <>
      <h1 className="text-2xl font-semibold break-words">{circle.data.name}</h1>
      <VoiceRecorder key={circle.data.id} familyId={circle.data.id} userId={userId} from={profile.preferred_language} />
      {!feed.length && <p className="mt-6">No messages yet. Record the first one.</p>}
      <ul className="mt-6 flex flex-col gap-4">
        {feed.map((m) => {
          const name = people.data.find((p) => p.id === m.sender_id)?.display_name ?? "Former member";
          const url = urls.get(m.original_audio_path);
          return (
            <li key={m.id} className="rounded-lg border border-orange-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <Avatar name={name} url={photos.get(m.sender_id)} />
                <div className="min-w-0">
                  <p className="font-semibold break-words">{m.sender_id === userId ? "You" : name}</p>
                  <time dateTime={m.created_at} className="text-sm text-stone-600">{time.format(new Date(m.created_at))}</time>
                </div>
              </div>
              {url ? <audio controls preload="none" src={url} className="mt-3 w-full" /> : <p className="mt-3">Audio unavailable.</p>}
              {m.original_transcript && <p className="mt-2 break-words">{m.original_transcript}</p>}
              <Translation id={m.id} preferred={profile.preferred_language} results={translations.data.filter((t) => t.message_id === m.id).map((t) => ({
                language: t.language, status: t.status, text: t.translated_text, url: t.audio_path ? urls.get(t.audio_path) ?? null : null,
              }))} />
              <p className="mt-2 text-sm text-stone-600">Spoken in {language(m.original_language)}</p>
              <details className="mt-2">
                <summary>Save to Keepsake Corner</summary>
                <ActionForm keepValues action={saveKeepsake.bind(null, id, null, m.id)} submit="Save keepsake">
                  <KeepsakeFields />
                </ActionForm>
              </details>
            </li>
          );
        })}
      </ul>
      {!!feed.length && <p className="mt-3 text-sm text-stone-600">Showing the latest 50. If audio stops playing, refresh messages.</p>}
    </>
  );
}
