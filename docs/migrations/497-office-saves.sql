-- Apply once to the project's Supabase database. No changes to player_saves.
begin;
create table public.office_saves (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=524288),
  updated_at timestamptz not null default now()
);
alter table public.office_saves enable row level security;
revoke all on public.office_saves from public, anon, authenticated;
grant select, insert(user_id,snapshot,revision), update(snapshot,revision) on public.office_saves to authenticated;
create policy own_office on public.office_saves for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.office_revision() returns trigger language plpgsql set search_path='' as $$
begin
  if new.revision <> (case when tg_op='INSERT' then 1 else old.revision+1 end) then
    raise exception 'Invalid revision';
  end if;
  new.updated_at = clock_timestamp();
  return new;
end
$$;
revoke all on function public.office_revision() from public, anon, authenticated;
create trigger increment_office before insert or update on public.office_saves
  for each row execute function public.office_revision();
commit;
