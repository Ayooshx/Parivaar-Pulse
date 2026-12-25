-- A message may only point at a recording that was actually uploaded.
alter policy send on public.voice_messages with check (
  sender_id = (select auth.uid()) and private.is_member(family_id)
  and starts_with(original_audio_path, family_id::text || '/' || sender_id::text || '/')
  and exists (select 1 from storage.objects o
    where o.bucket_id = 'family-audio' and o.name = voice_messages.original_audio_path));

-- Senders can clean up their own upload only if no message uses it.
create policy family_audio_cleanup on storage.objects for delete to authenticated using (
  bucket_id = 'family-audio' and (storage.foldername(name))[2] = (select auth.uid())::text
  and not exists (select 1 from public.voice_messages v where v.original_audio_path = storage.objects.name));
