-- null response = invited, not answered yet.
alter table public.meetup_participants alter column response drop not null;
drop policy own on public.meetup_participants;
create policy invite on public.meetup_participants for insert to authenticated with check (
  (response is null or user_id = (select auth.uid()))
  and exists (select 1 from public.meetups m join public.family_members f on f.family_id = m.family_id
    where m.id = meetup_id and m.created_by = (select auth.uid()) and f.user_id = meetup_participants.user_id));
create policy rsvp on public.meetup_participants for update to authenticated
  using (user_id = (select auth.uid()) and private.can_see_meetup(meetup_id))
  with check (user_id = (select auth.uid()) and private.can_see_meetup(meetup_id));
revoke delete on public.meetup_participants from authenticated;

-- security invoker: row-level security still applies. One transaction for meetup and invites.
create function public.create_meetup(fid uuid, title text, description text, starts_at timestamptz,
  ends_at timestamptz, timezone text, location text, meeting_link text, members uuid[]) returns uuid
language plpgsql set search_path = '' as $$
declare mid uuid; me uuid := auth.uid();
begin
  insert into public.meetups (family_id, title, description, starts_at, ends_at, timezone, location, meeting_link, created_by)
  values (fid, create_meetup.title, create_meetup.description, create_meetup.starts_at, create_meetup.ends_at,
    create_meetup.timezone, create_meetup.location, create_meetup.meeting_link, me) returning id into mid;
  insert into public.meetup_participants (meetup_id, user_id, response)
  select mid, u, case when u = me then 'going' end from (select distinct unnest(members || me) u) x;
  return mid;
end $$;
revoke execute on function public.create_meetup from public, anon;
grant execute on function public.create_meetup to authenticated;
