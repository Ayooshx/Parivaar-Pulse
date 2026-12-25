create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create table public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null,
  user_id uuid not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null check (char_length(timezone) between 1 and 64),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (family_id, user_id) references public.family_members (family_id, user_id) on delete cascade
);
create table public.meetups (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text check (char_length(description) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null check (char_length(timezone) between 1 and 64),
  location text check (char_length(location) <= 300),
  meeting_link text check (meeting_link ~ '^https://'),
  created_by uuid not null references auth.users,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled','completed')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create table public.meetup_participants (
  id uuid primary key default gen_random_uuid(),
  meetup_id uuid not null references public.meetups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  response text not null check (response in ('going','maybe','not_going')),
  created_at timestamptz not null default now(),
  unique (meetup_id, user_id)
);
-- Lets a keepsake reference only a voice message from its own circle.
alter table public.voice_messages add unique (family_id, id);
create table public.keepsakes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  saved_by uuid not null references auth.users on delete cascade,
  voice_message_id uuid,
  title text not null check (char_length(trim(title)) between 1 and 120),
  text_content text check (char_length(text_content) <= 10000),
  description text check (char_length(description) <= 2000),
  visibility text not null default 'private' check (visibility in ('private','family')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (voice_message_id is not null or coalesce(trim(text_content), '') <> ''),
  foreign key (family_id, voice_message_id) references public.voice_messages (family_id, id)
);
create index on public.availability_slots (family_id, starts_at);
create index on public.meetups (family_id, starts_at);
create index on public.meetup_participants (user_id);
create index on public.keepsakes (family_id, created_at desc);
create index on public.keepsakes (voice_message_id);
create trigger touch before update on public.availability_slots for each row execute function private.touch_updated_at();
create trigger touch before update on public.keepsakes for each row execute function private.touch_updated_at();

create function private.can_see_meetup(mid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.meetups m where m.id = mid and private.is_member(m.family_id))
$$;

alter table public.availability_slots enable row level security;
alter table public.meetups enable row level security;
alter table public.meetup_participants enable row level security;
alter table public.keepsakes enable row level security;
revoke all on public.availability_slots, public.meetups, public.meetup_participants, public.keepsakes from anon, authenticated;
grant select on public.availability_slots, public.meetups, public.meetup_participants, public.keepsakes to authenticated;
grant delete on public.availability_slots, public.meetup_participants, public.keepsakes to authenticated;
grant insert (family_id, user_id, starts_at, ends_at, timezone, note),
  update (starts_at, ends_at, timezone, note) on public.availability_slots to authenticated;
grant insert (family_id, title, description, starts_at, ends_at, timezone, location, meeting_link, created_by),
  update (title, description, starts_at, ends_at, timezone, location, meeting_link, status) on public.meetups to authenticated;
grant insert (meetup_id, user_id, response), update (response) on public.meetup_participants to authenticated;
grant insert (family_id, saved_by, voice_message_id, title, text_content, description, visibility),
  update (voice_message_id, title, text_content, description, visibility) on public.keepsakes to authenticated;

create policy read on public.availability_slots for select to authenticated using (private.is_member(family_id));
create policy own on public.availability_slots for all to authenticated
  using (user_id = (select auth.uid()) and private.is_member(family_id))
  with check (user_id = (select auth.uid()) and private.is_member(family_id));
create policy read on public.meetups for select to authenticated using (private.is_member(family_id));
create policy add on public.meetups for insert to authenticated
  with check (created_by = (select auth.uid()) and private.is_member(family_id));
create policy edit on public.meetups for update to authenticated
  using (created_by = (select auth.uid()) and private.is_member(family_id))
  with check (created_by = (select auth.uid()) and private.is_member(family_id));
create policy read on public.meetup_participants for select to authenticated using (private.can_see_meetup(meetup_id));
create policy own on public.meetup_participants for all to authenticated
  using (user_id = (select auth.uid()) and private.can_see_meetup(meetup_id))
  with check (user_id = (select auth.uid()) and private.can_see_meetup(meetup_id));
create policy read on public.keepsakes for select to authenticated
  using (private.is_member(family_id) and (visibility = 'family' or saved_by = (select auth.uid())));
create policy own on public.keepsakes for all to authenticated
  using (saved_by = (select auth.uid()) and private.is_member(family_id))
  with check (saved_by = (select auth.uid()) and private.is_member(family_id));
