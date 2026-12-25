create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  preferred_language text not null check (preferred_language ~ '^[a-z]{2}-IN$'),
  timezone text not null check (char_length(timezone) between 1 and 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.profiles for each row execute function private.touch_updated_at();
insert into public.profiles (id, display_name, preferred_language, timezone)
  select distinct on (user_id) user_id, display_name, preferred_language, 'Asia/Kolkata'
  from public.family_members order by user_id, created_at;

-- Profile data now lives in profiles. Old columns are kept (no data dropped) but unused.
alter table public.family_members alter column display_name drop not null,
  alter column preferred_language drop not null;
revoke update (display_name, preferred_language) on public.family_members from authenticated;

-- The permanent invite code path is replaced by expiring, hashed invitations.
drop function public.create_family(text, text, text);
drop function public.join_family(text, text, text);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references auth.users on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);
create index on public.invitations (family_id);
alter table public.invitations enable row level security;
alter table public.profiles enable row level security;
revoke all on public.invitations, public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, display_name, preferred_language, timezone),
  update (display_name, preferred_language, timezone) on public.profiles to authenticated;
create policy read on public.profiles for select to authenticated using (
  id = (select auth.uid()) or exists (select 1 from public.family_members m
    where m.user_id = profiles.id and private.is_member(m.family_id)));
create policy add on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy edit on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create function private.hash_token(t text) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;

create function public.create_circle(circle_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'profile required'; end if;
  insert into public.families (name, created_by) values (trim(circle_name), auth.uid()) returning id into fid;
  insert into public.family_members (family_id, user_id, role) values (fid, auth.uid(), 'admin');
  return fid;
end $$;

create function public.create_invite(fid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if not exists (select 1 from public.family_members
    where family_id = fid and user_id = auth.uid() and role = 'admin') then raise exception 'not allowed'; end if;
  delete from public.invitations where family_id = fid;
  insert into public.invitations (family_id, token_hash, created_by) values (fid, private.hash_token(t), auth.uid());
  return t;
end $$;

create function public.invite_preview(token text) returns text
language sql stable security definer set search_path = '' as $$
  select f.name from public.invitations i join public.families f on f.id = i.family_id
  where i.token_hash = private.hash_token(token) and i.expires_at > now() and auth.uid() is not null $$;

create function public.accept_invite(token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'profile required'; end if;
  select family_id into fid from public.invitations
    where token_hash = private.hash_token(token) and expires_at > now();
  if fid is null then raise exception 'invalid invitation'; end if;
  insert into public.family_members (family_id, user_id) values (fid, auth.uid())
    on conflict (family_id, user_id) do nothing;
  return fid;
end $$;
revoke execute on function public.create_circle, public.create_invite, public.invite_preview, public.accept_invite from public, anon;
grant execute on function public.create_circle, public.create_invite, public.invite_preview, public.accept_invite to authenticated;
