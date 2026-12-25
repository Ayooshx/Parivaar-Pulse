alter table public.keepsakes add column category text not null default 'other'
  check (category in ('birthday','stories','moments','funny','words','other'));
grant insert (category), update (category) on public.keepsakes to authenticated;
-- One save of a voice message per person.
create unique index keepsakes_one_save on public.keepsakes (saved_by, voice_message_id) where voice_message_id is not null;
