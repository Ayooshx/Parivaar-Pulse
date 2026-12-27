alter table public.memories add column recordings text[] not null default '{}',
  add column recordings_shared boolean not null default false,
  add column links uuid[] not null default '{}';
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','audio/wav','audio/webm','audio/mp4','audio/ogg'] where id = 'memories';
alter policy memory_file_read on storage.objects using (
  bucket_id = 'memories' and ((storage.foldername(name))[2] = (select auth.uid())::text
  or exists (select 1 from public.memories m where m.file_path = storage.objects.name)
  or exists (select 1 from public.memories m where m.recordings_shared and storage.objects.name = any (m.recordings))
  or exists (select 1 from public.narrations n where n.audio_path = storage.objects.name)));
create table public.curations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  session_id text not null, response_id text not null,
  result jsonb,
  created_at timestamptz not null default now()
);
alter table public.curations enable row level security;
revoke all on public.curations from anon, authenticated;
grant select, insert, update, delete on public.curations to authenticated;
create policy own on public.curations for all to authenticated
  using (user_id = (select auth.uid()) and private.is_member(family_id))
  with check (user_id = (select auth.uid()) and private.is_member(family_id));
