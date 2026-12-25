create table public.voice_translations (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.voice_messages on delete cascade,
  language text not null check (language ~ '^[a-z]{2}-IN$'),
  translated_text text,
  audio_path text,
  status text not null default 'processing' check (status in ('processing','completed','failed')),
  attempts int not null default 0,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  unique (message_id, language)
);
alter table public.voice_translations enable row level security;
revoke all on public.voice_translations from anon, authenticated;
grant select on public.voice_translations to authenticated;
grant select, insert, update on public.voice_translations to service_role;
-- The subquery runs under voice_messages RLS, so only circle members match.
create policy read on public.voice_translations for select to authenticated
  using (exists (select 1 from public.voice_messages m where m.id = message_id));

alter table public.voice_messages alter column target_language drop not null;
insert into public.voice_translations (message_id, language, translated_text, audio_path, status)
  select id, target_language, translated_text, translated_audio_path, 'completed'
  from public.voice_messages where translated_audio_path is not null;

alter policy family_audio_cleanup on storage.objects using (
  bucket_id = 'family-audio' and (storage.foldername(name))[2] = (select auth.uid())::text
  and not exists (select 1 from public.voice_messages v
    where v.original_audio_path = storage.objects.name or v.translated_audio_path = storage.objects.name)
  and not exists (select 1 from public.voice_translations t where t.audio_path = storage.objects.name));
