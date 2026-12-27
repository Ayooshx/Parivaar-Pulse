alter table public.memories add column story_category text
  check (story_category in ('childhood','history','love','festivals','food','lessons','roots','moments')),
  add column quotes text[] not null default '{}';
create table public.narrations (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories on delete cascade,
  language text not null check (language ~ '^[a-z]{2}-IN$'),
  text text not null,
  audio_path text not null unique,
  created_at timestamptz not null default now(),
  unique (memory_id, language)
);
alter table public.narrations enable row level security;
revoke all on public.narrations from anon, authenticated;
grant select, insert, update, delete on public.narrations to authenticated;
create policy read on public.narrations for select to authenticated
  using (exists (select 1 from public.memories m where m.id = memory_id));
create policy own on public.narrations for all to authenticated
  using (exists (select 1 from public.memories m where m.id = memory_id and m.uploaded_by = (select auth.uid())))
  with check (exists (select 1 from public.memories m where m.id = memory_id and m.uploaded_by = (select auth.uid())));
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','audio/wav'] where id = 'memories';
alter policy memory_file_read on storage.objects using (
  bucket_id = 'memories' and ((storage.foldername(name))[2] = (select auth.uid())::text
  or exists (select 1 from public.memories m where m.file_path = storage.objects.name)
  or exists (select 1 from public.narrations n where n.audio_path = storage.objects.name)));
