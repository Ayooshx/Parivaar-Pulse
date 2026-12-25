import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { KeepsakeFields } from "@/components/KeepsakeFields";
import { Translation } from "@/components/Translation";
import { removeKeepsake, saveKeepsake } from "@/lib/actions/keepsakes";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES } from "@/lib/keepsakes";

export default async function Page({ params }: { params: Promise<{ id: string; keepsakeId: string }> }) {
  const { id, keepsakeId } = await params;
  const { supabase, userId, profile } = await requireProfile();
  const { data: k } = await supabase.from("keepsakes").select().eq("id", keepsakeId).eq("family_id", id).maybeSingle();
  if (!k) notFound();

  let voice = null;
  if (k.voice_message_id) {
    const [message, translations] = await Promise.all([
      supabase.from("voice_messages").select().eq("id", k.voice_message_id).single(),
      supabase.from("voice_translations").select().eq("message_id", k.voice_message_id),
    ]);
    if (message.error || translations.error) throw message.error ?? translations.error;
    const paths = [message.data.original_audio_path, ...translations.data.flatMap((t) => t.audio_path ?? [])];
    const signed = await supabase.storage.from("family-audio").createSignedUrls(paths, 600);
    if (signed.error) throw signed.error;
    const urls = new Map(signed.data.map((s) => [s.path, s.signedUrl]));
    voice = {
      id: message.data.id,
      transcript: message.data.original_transcript,
      url: urls.get(message.data.original_audio_path),
      results: translations.data.map((t) => ({ language: t.language, status: t.status, text: t.translated_text, url: t.audio_path ? urls.get(t.audio_path) ?? null : null })),
    };
  }
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: profile.timezone });

  return (
    <>
      <Link href={`/dashboard/keepsakes/${id}`} className="underline">Back to Keepsake Corner</Link>
      <article className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-5 break-words">
        <p className="text-sm text-stone-600">{CATEGORIES[k.category]} · {k.visibility === "family" ? "Family" : "Private"} · {date.format(new Date(k.created_at))}</p>
        <h1 className="mt-2 font-serif text-3xl">{k.title}</h1>
        {k.description && <p className="mt-2">{k.description}</p>}
        {k.text_content && <p className="mt-4 font-serif text-lg whitespace-pre-wrap">{k.text_content}</p>}
        {voice && (
          <>
            {voice.url ? <audio controls preload="none" src={voice.url} aria-label="Original recording" className="mt-4 w-full" /> : <p className="mt-4">Audio unavailable.</p>}
            {voice.transcript && <p className="mt-2">{voice.transcript}</p>}
            <Translation id={voice.id} preferred={profile.preferred_language} results={voice.results} />
          </>
        )}
      </article>
      {k.saved_by === userId && (
        <>
          <details className="mt-4">
            <summary>Edit keepsake</summary>
            <ActionForm keepValues action={saveKeepsake.bind(null, id, k.id, k.voice_message_id)} submit="Save changes">
              <KeepsakeFields values={k} written={!k.voice_message_id} />
            </ActionForm>
          </details>
          <details className="mt-4">
            <summary>Remove keepsake</summary>
            <p className="mt-2">{k.voice_message_id ? "The voice message stays in the family feed." : "This note will be permanently deleted."}</p>
            <ActionForm action={removeKeepsake.bind(null, id, k.id)} submit="Yes, remove it" />
          </details>
        </>
      )}
    </>
  );
}
