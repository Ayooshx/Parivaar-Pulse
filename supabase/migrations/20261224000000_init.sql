create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_by uuid not null references auth.users,
  invite_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  preferred_language text not null check (preferred_language ~ '^[a-z]{2}-IN$'),
  role text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz not null default now(),
  unique (family_id, user_id)
);
create table public.voice_messages (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  sender_id uuid not null references auth.users,
  original_audio_path text not null unique,
  original_language text not null,
  original_transcript text,
  translated_text text,
  target_language text not null,
  translated_audio_path text,
  processing_status text not null default 'uploaded'
    check (processing_status in ('uploaded','processing','completed','failed')),
  created_at timestamptz not null default now()
);
create index on public.family_members (user_id);
create index on public.voice_messages (family_id, created_at desc);

create schema private;
create function private.is_member(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.family_members
    where family_id = fid and user_id = (select auth.uid()))
$$;
grant usage on schema private to authenticated;

-- Membership is only created through these two functions.
create function public.create_family(family_name text, member_name text, language text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.families (name, created_by) values (family_name, auth.uid()) returning id into fid;
  insert into public.family_members (family_id, user_id, display_name, preferred_language, role)
    values (fid, auth.uid(), member_name, language, 'admin');
  return fid;
end $$;
create function public.join_family(code text, member_name text, language text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select id into fid from public.families where invite_code = code;
  if fid is null then raise exception 'invalid invite code'; end if;
  insert into public.family_members (family_id, user_id, display_name, preferred_language)
    values (fid, auth.uid(), member_name, language)
    on conflict (family_id, user_id) do nothing;
  return fid;
end $$;
revoke execute on function public.create_family, public.join_family from public, anon;
grant execute on function public.create_family, public.join_family to authenticated;

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.voice_messages enable row level security;
revoke all on public.families, public.family_members, public.voice_messages from anon, authenticated;
grant select on public.families, public.family_members, public.voice_messages to authenticated;
grant update (display_name, preferred_language) on public.family_members to authenticated;
grant insert (family_id, sender_id, original_audio_path, original_language, target_language)
  on public.voice_messages to authenticated;

create policy read on public.families for select to authenticated using (private.is_member(id));
create policy read on public.family_members for select to authenticated using (private.is_member(family_id));
create policy edit_self on public.family_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy read on public.voice_messages for select to authenticated using (private.is_member(family_id));
create policy send on public.voice_messages for insert to authenticated with check (
  sender_id = (select auth.uid()) and private.is_member(family_id)
  and starts_with(original_audio_path, family_id::text || '/' || sender_id::text || '/'));

-- Private bucket. Object path: {family_id}/{user_id}/{filename}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('family-audio', 'family-audio', false, 10485760,
  array['audio/webm','audio/mp4','audio/mpeg','audio/wav','audio/ogg']);
create policy family_audio_read on storage.objects for select to authenticated using (
  bucket_id = 'family-audio' and exists (select 1 from public.family_members m
    where m.user_id = (select auth.uid()) and m.family_id::text = (storage.foldername(name))[1]));
create policy family_audio_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'family-audio' and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (select 1 from public.family_members m
    where m.user_id = (select auth.uid()) and m.family_id::text = (storage.foldername(name))[1]));
