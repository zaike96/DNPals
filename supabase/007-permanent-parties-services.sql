-- =====================================================================
--  DNPals update 007: run in Supabase → SQL Editor → New query
--  (after 006). Safe to run more than once.
--
--  * Permanent parties (static teams): never expire, private to members,
--    the leader can reopen recruiting (public post) for a while.
--  * Weekly schedule (days + time in SEA server time, GMT+8) and RSVPs
--    (going / maybe / can't) per run.
--  * Repeat clears for permanent parties (once per party per day).
--  * Services marketplace (carries, swap carries, ...).
-- =====================================================================

-- ---------- permanent parties ----------
alter table public.parties
  add column if not exists permanent boolean not null default false,
  add column if not exists recruit_until timestamptz,
  add column if not exists schedule_days int[] not null default '{}',
  add column if not exists schedule_time time,
  add column if not exists last_cleared_at timestamptz;

alter table public.parties drop constraint if exists parties_schedule_days_check;
alter table public.parties add constraint parties_schedule_days_check
  check (schedule_days <@ array[0, 1, 2, 3, 4, 5, 6] and cardinality(schedule_days) <= 7);

-- Normal posts still expire within 8 days; permanent parties don't expire.
alter table public.parties drop constraint if exists parties_expiry_window;
alter table public.parties add constraint parties_expiry_window
  check (permanent or expires_at <= created_at + interval '8 days');

grant insert (permanent, recruit_until, schedule_days, schedule_time),
      update (permanent, recruit_until, schedule_days, schedule_time) on public.parties to authenticated;

create or replace function public.check_party_rules()
returns trigger language plpgsql as $$
begin
  if new.permanent then
    new.expires_at := '9999-12-31 00:00:00+00'; -- never expires
    if new.recruit_until is not null and new.recruit_until > now() + interval '8 days' then
      raise exception 'Recruiting can stay open for at most 7 days at a time.';
    end if;
    if tg_op = 'INSERT' or not old.permanent then
      if (select count(*) from public.parties where leader_id = new.leader_id and permanent and id <> new.id) >= 3 then
        raise exception 'You can lead at most 3 permanent parties.';
      end if;
    end if;
  else
    if new.expires_at > now() + interval '8 days' then
      raise exception 'A listing can stay up for at most 7 days.';
    end if;
    if tg_op = 'INSERT' and (
        select count(*) from public.parties
        where leader_id = new.leader_id and status = 'open' and expires_at > now() and not permanent) >= 3 then
      raise exception 'You already have 3 open parties. Close one first.';
    end if;
  end if;
  return new;
end $$;

-- Who may see a party: everyone for normal posts and recruiting permanent parties;
-- otherwise only the leader and people in (or applying to) the party.
create or replace function public.can_see_party(pid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.parties p
    where p.id = pid and (
      not p.permanent
      or (p.status = 'open' and coalesce(p.recruit_until, '-infinity'::timestamptz) > now())
      or p.leader_id = (select auth.uid())
      or exists (select 1 from public.party_members m
                 where m.party_id = p.id and m.user_id = (select auth.uid()))));
$$;
grant execute on function public.can_see_party(uuid) to anon, authenticated;

drop policy if exists "parties: public read" on public.parties;
drop policy if exists "parties: visible read" on public.parties;
create policy "parties: visible read" on public.parties for select using (public.can_see_party(id));

drop policy if exists "members: public read" on public.party_members;
drop policy if exists "members: visible read" on public.party_members;
create policy "members: visible read" on public.party_members for select using (public.can_see_party(party_id));

-- Joining a permanent party only while it is recruiting.
drop policy if exists "members: join" on public.party_members;
create policy "members: join" on public.party_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and character_id is not null
    and exists (select 1 from public.characters c
                where c.id = character_id and c.owner_id = (select auth.uid()))
    and exists (
      select 1 from public.parties p
      where p.id = party_members.party_id and p.status = 'open' and p.expires_at > now()
        and p.leader_id <> (select auth.uid())
        and (not p.permanent or coalesce(p.recruit_until, '-infinity'::timestamptz) > now())
        and (party_members.status = 'pending' or (party_members.status = 'accepted' and p.auto_accept))));

-- ---------- repeat clears for permanent parties ----------
alter table public.clears add column if not exists run_key text not null default 'once';
alter table public.clears drop constraint if exists clears_party_id_user_id_key;
create unique index if not exists clears_party_user_run on public.clears (party_id, user_id, run_key);

create or replace function public.mark_party_cleared(p_party uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare p public.parties; xp int; credited int := 0; r record; rk text := 'once';
begin
  select * into p from public.parties where id = p_party for update;
  if p.id is null then raise exception 'Party not found.'; end if;
  if p.leader_id is distinct from (select auth.uid()) then raise exception 'Only the party leader can mark a clear.'; end if;
  if p.permanent then
    rk := to_char(now() at time zone 'Asia/Manila', 'YYYY-MM-DD');
    if p.last_cleared_at is not null and (p.last_cleared_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date then
      raise exception 'Today''s run is already marked as cleared.';
    end if;
  else
    if p.cleared_at is not null then raise exception 'This party is already marked as cleared.'; end if;
    if coalesce(p.starts_at, p.created_at) > now() then raise exception 'You can mark it cleared once the run has started.'; end if;
    if p.created_at > now() - interval '10 minutes' then raise exception 'A run takes a while. Mark it cleared a bit later.'; end if;
  end if;
  if not exists (select 1 from public.party_members m where m.party_id = p.id and m.status = 'accepted') then
    raise exception 'A clear needs at least one other party member.';
  end if;
  xp := public.exp_for_clear(p.kind, p.size);
  for r in
    select p.leader_id as uid
    union
    select m.user_id from public.party_members m where m.party_id = p.id and m.status = 'accepted'
  loop
    continue when (select count(*) from public.clears c
                   where c.user_id = r.uid and c.created_at > now() - interval '1 day') >= 10;
    insert into public.clears (party_id, user_id, kind, exp, run_key) values (p.id, r.uid, p.kind, xp, rk)
      on conflict do nothing;
    if found then
      update public.profiles set exp = exp + xp, clears = clears + 1 where id = r.uid;
      credited := credited + 1;
    end if;
  end loop;
  if p.permanent then
    update public.parties set last_cleared_at = now() where id = p.id;
  else
    update public.parties set cleared_at = now(), status = 'closed' where id = p.id;
  end if;
  return credited;
end $$;

-- ---------- RSVPs for scheduled runs ----------
create table if not exists public.party_rsvps (
  party_id   uuid not null references public.parties(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  run_date   date not null,
  status     text not null check (status in ('going', 'maybe', 'no')),
  updated_at timestamptz not null default now(),
  primary key (party_id, user_id, run_date)
);
alter table public.party_rsvps enable row level security;
drop policy if exists "rsvps: party read" on public.party_rsvps;
drop policy if exists "rsvps: own write" on public.party_rsvps;
drop policy if exists "rsvps: own update" on public.party_rsvps;
drop policy if exists "rsvps: own delete" on public.party_rsvps;
create policy "rsvps: party read" on public.party_rsvps for select to authenticated using (public.in_party(party_id));
create policy "rsvps: own write" on public.party_rsvps for insert to authenticated
  with check (user_id = (select auth.uid()) and public.in_party(party_id));
create policy "rsvps: own update" on public.party_rsvps for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.in_party(party_id));
create policy "rsvps: own delete" on public.party_rsvps for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.party_rsvps from anon, authenticated;
grant select, insert (party_id, user_id, run_date, status, updated_at), update (status, updated_at), delete
  on public.party_rsvps to authenticated;

-- ---------- services marketplace ----------
create table if not exists public.services (
  id         uuid primary key default gen_random_uuid(),
  seller_id  uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind ~ '^[a-z0-9-]{1,24}$'),
  nest_kind  text check (nest_kind is null or nest_kind ~ '^[a-z0-9-]{1,32}$'),
  title      text not null check (char_length(title) between 3 and 80),
  price      text check (price is null or char_length(price) <= 40),
  details    text check (details is null or char_length(details) <= 600),
  status     text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  bumped_at  timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days'
);
create index if not exists services_open_idx on public.services (status, expires_at, bumped_at desc);
alter table public.services enable row level security;
drop policy if exists "services: public read" on public.services;
drop policy if exists "services: create own" on public.services;
drop policy if exists "services: edit own" on public.services;
drop policy if exists "services: delete own" on public.services;
create policy "services: public read" on public.services for select using (true);
create policy "services: create own" on public.services for insert to authenticated with check (seller_id = (select auth.uid()));
create policy "services: edit own" on public.services for update to authenticated
  using (seller_id = (select auth.uid())) with check (seller_id = (select auth.uid()));
create policy "services: delete own" on public.services for delete to authenticated using (seller_id = (select auth.uid()));
revoke all on public.services from anon, authenticated;
grant select on public.services to anon, authenticated;
grant insert (seller_id, kind, nest_kind, title, price, details, expires_at),
      update (kind, nest_kind, title, price, details, status, bumped_at, expires_at), delete on public.services to authenticated;

-- Max 5 open services per seller; listings last at most 15 days from the last bump.
create or replace function public.check_service_rules()
returns trigger language plpgsql as $$
begin
  if new.expires_at > now() + interval '15 days' then raise exception 'A service listing can stay up for at most 14 days.'; end if;
  if tg_op = 'INSERT' and (select count(*) from public.services
      where seller_id = new.seller_id and status = 'open' and expires_at > now()) >= 5 then
    raise exception 'You already have 5 open services. Close one first.';
  end if;
  return new;
end $$;
drop trigger if exists services_rules on public.services;
create trigger services_rules before insert or update on public.services
  for each row execute function public.check_service_rules();

-- Live updates for the new tables (ignore "already member" errors on re-run).
do $$ begin
  begin alter publication supabase_realtime add table public.services; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.party_rsvps; exception when duplicate_object then null; end;
end $$;
