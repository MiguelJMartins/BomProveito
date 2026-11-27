
-- Private notes: a separate table that only the owner can read or change.
create table if not exists public.private_notes (
  id    text primary key references public.restaurants(id) on delete cascade,
  note  text not null
);
alter table public.private_notes enable row level security;
create policy "Owner reads private notes" on public.private_notes for select to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('migueljmartins@me.com'));
create policy "Owner adds private notes" on public.private_notes for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = lower('migueljmartins@me.com'));
create policy "Owner updates private notes" on public.private_notes for update to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('migueljmartins@me.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('migueljmartins@me.com'));
create policy "Owner deletes private notes" on public.private_notes for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('migueljmartins@me.com'));
grant select, insert, update, delete on public.private_notes to authenticated;
