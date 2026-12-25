alter table public.voice_messages
  add column detected_language text,
  add column processing_started_at timestamptz,
  add column processing_attempts int not null default 0;
alter policy family_audio_cleanup on storage.objects using (
  bucket_id = 'family-audio' and (storage.foldername(name))[2] = (select auth.uid())::text
  and not exists (select 1 from public.voice_messages v
    where v.original_audio_path = storage.objects.name or v.translated_audio_path = storage.objects.name));
