alter table public.profiles add column avatar_path text check (avatar_path like id::text || '/%');
grant update (avatar_path) on public.profiles to authenticated;

-- A row exists only when the person chose to share their number with their circles.
create table public.contact_numbers (
  user_id uuid primary key references auth.users on delete cascade,
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$')
);
alter table public.contact_numbers enable row level security;
revoke all on public.contact_numbers from anon, authenticated;
grant select, insert, update, delete on public.contact_numbers to authenticated;
create policy own on public.contact_numbers for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy circle_read on public.contact_numbers for select to authenticated using (
  exists (select 1 from public.family_members m where m.user_id = contact_numbers.user_id and private.is_member(m.family_id)));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 524288, array['image/jpeg']);
create policy avatar_read on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or exists (
    select 1 from public.family_members m where m.user_id::text = (storage.foldername(name))[1] and private.is_member(m.family_id))));
create policy avatar_add on storage.objects for insert to authenticated with check (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatar_remove on storage.objects for delete to authenticated using (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
