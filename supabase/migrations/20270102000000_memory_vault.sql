create extension if not exists vector with schema extensions;
create table public.memories (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  uploaded_by uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  category text not null default 'other' check (category in ('photos','letters','recipes','stories','documents','festivals','other')),
  description text, summary text, location text,
  year int check (year between 1700 and 2100),
  people text[] not null default '{}', tags text[] not null default '{}',
  file_path text unique, mime text,
  original_text text, extracted_text text, language text, job_id text,
  status text not null default 'review' check (status in ('uploaded','processing','review','saved','failed')),
  visibility text not null default 'private' check (visibility in ('private','family')),
  created_at timestamptz not null default now()
);
create table public.memory_chunks (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories on delete cascade,
  family_id uuid not null,
  chunk_index int not null,
  chunk_text text not null,
  embedding extensions.vector(768) not null
);
create index on public.memories (family_id, created_at desc);
create index on public.memory_chunks (memory_id);
alter table public.memories enable row level security;
alter table public.memory_chunks enable row level security;
revoke all on public.memories, public.memory_chunks from anon, authenticated;
grant select, insert, update, delete on public.memories to authenticated;
grant select, insert, delete on public.memory_chunks to authenticated;
create policy read on public.memories for select to authenticated
  using (private.is_member(family_id) and (visibility = 'family' or uploaded_by = (select auth.uid())));
create policy own on public.memories for all to authenticated
  using (uploaded_by = (select auth.uid()) and private.is_member(family_id))
  with check (uploaded_by = (select auth.uid()) and private.is_member(family_id)
    and (file_path is null or starts_with(file_path, family_id::text || '/' || uploaded_by::text || '/')));
create policy read on public.memory_chunks for select to authenticated
  using (exists (select 1 from public.memories m where m.id = memory_id));
create policy own on public.memory_chunks for all to authenticated
  using (exists (select 1 from public.memories m where m.id = memory_id and m.uploaded_by = (select auth.uid())))
  with check (exists (select 1 from public.memories m where m.id = memory_id and m.uploaded_by = (select auth.uid()) and m.family_id = memory_chunks.family_id));
-- security invoker: row-level security filters what each caller can match.
create function public.match_memory_chunks(fid uuid, query extensions.vector(768), n int default 8)
returns table (memory_id uuid, chunk_text text, similarity float)
language sql stable set search_path = '' as $$
  select c.memory_id, c.chunk_text, 1 - (c.embedding operator(extensions.<=>) query)
  from public.memory_chunks c join public.memories m on m.id = c.memory_id and m.status = 'saved'
  where c.family_id = fid order by c.embedding operator(extensions.<=>) query limit least(n, 20) $$;
revoke execute on function public.match_memory_chunks from public, anon;
grant execute on function public.match_memory_chunks to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memories','memories',false,20971520,array['image/jpeg','image/png','image/webp','application/pdf']);
create policy memory_file_add on storage.objects for insert to authenticated with check (
  bucket_id = 'memories' and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (select 1 from public.family_members f where f.user_id = (select auth.uid()) and f.family_id::text = (storage.foldername(name))[1]));
create policy memory_file_read on storage.objects for select to authenticated using (
  bucket_id = 'memories' and ((storage.foldername(name))[2] = (select auth.uid())::text
  or exists (select 1 from public.memories m where m.file_path = storage.objects.name)));
create policy memory_file_remove on storage.objects for delete to authenticated using (
  bucket_id = 'memories' and (storage.foldername(name))[2] = (select auth.uid())::text);
