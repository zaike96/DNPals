-- =====================================================================
--  DNPals database: run this ONCE in Supabase → SQL Editor → New query
--  It creates the tables, the security rules (who may read/write what),
--  and turns on live updates.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  display_name   text not null default 'Adventurer' check (char_length(display_name) between 1 and 32),
  avatar_url     text check (avatar_url is null or avatar_url ~ '^https://'),
  discord_handle text check (discord_handle is null or char_length(discord_handle) <= 40),
  server         text check (server is null or char_length(server) <= 40),
  bio            text check (bio is null or char_length(bio) <= 300),
  created_at     timestamptz not null default now()
);

create table public.characters (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null,
  name       text not null check (char_length(name) between 1 and 24),
  class      text not null check (char_length(class) between 1 and 32),
  spec       text check (spec is null or char_length(spec) <= 32),
  level      int  not null default 1 check (level between 1 and 200),
  created_at timestamptz not null default now(),
  constraint characters_owner_fk foreign key (owner_id) references public.profiles(id) on delete cascade
);
create index characters_owner_idx on public.characters(owner_id);

create table public.parties (
  id                  uuid primary key default gen_random_uuid(),
  leader_id           uuid not null,
  leader_character_id uuid,
  title        text not null check (char_length(title) between 3 and 80),
  kind         text not null check (kind ~ '^[a-z0-9-]{1,32}$'),
  dungeon      text check (dungeon is null or char_length(dungeon) <= 60),
  difficulty   text check (difficulty is null or char_length(difficulty) <= 20),
  server       text not null check (char_length(server) between 1 and 40),
  size         int  not null default 4 check (size between 2 and 100),
  min_level    int  check (min_level is null or min_level between 1 and 200),
  roles_needed text[] not null default '{}' check (cardinality(roles_needed) <= 8),
  auto_accept  boolean not null default false,
  starts_at    timestamptz,
  notes        text check (notes is null or char_length(notes) <= 500),
  status       text not null default 'open' check (status in ('open', 'closed')),
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '6 hours',
  constraint parties_leader_fk      foreign key (leader_id) references public.profiles(id) on delete cascade,
  constraint parties_leader_char_fk foreign key (leader_character_id) references public.characters(id) on delete set null,
  constraint parties_expiry_window  check (expires_at <= created_at + interval '8 days')
);
create index parties_open_idx on public.parties(status, expires_at);
create index parties_leader_idx on public.parties(leader_id);

create table public.party_members (
  party_id     uuid not null,
  user_id      uuid not null,
  character_id uuid,
  role         text check (role is null or char_length(role) <= 20),
  message      text check (message is null or char_length(message) <= 200),
  status       text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at   timestamptz not null default now(),
  primary key (party_id, user_id),
  constraint party_members_party_fk foreign key (party_id) references public.parties(id) on delete cascade,
  constraint party_members_user_fk  foreign key (user_id) references public.profiles(id) on delete cascade,
  constraint party_members_char_fk  foreign key (character_id) references public.characters(id) on delete set null
);
create index party_members_user_idx on public.party_members(user_id);

create table public.messages (
  id         bigint generated always as identity primary key,
  party_id   uuid not null,
  user_id    uuid not null,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  constraint messages_party_fk foreign key (party_id) references public.parties(id) on delete cascade,
  constraint messages_user_fk  foreign key (user_id) references public.profiles(id) on delete cascade
);
create index messages_party_idx on public.messages(party_id, created_at);

-- ---------- Automatic profile on first login --------------------------
-- Discord users start with their Discord display name and avatar.
-- Google users start with a generic name, so their real name and photo
-- are never shown unless they choose to.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  is_discord boolean := coalesce(new.raw_app_meta_data->>'provider', '') = 'discord';
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    case when is_discord then
      left(coalesce(nullif(meta->'custom_claims'->>'global_name', ''),
                    nullif(meta->>'full_name', ''),
                    nullif(meta->>'name', ''), 'Adventurer'), 32)
    else 'Adventurer-' || left(replace(new.id::text, '-', ''), 4) end,
    case when is_discord and meta->>'avatar_url' like 'https://%' then meta->>'avatar_url' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Game rules enforced by the database -----------------------

-- Max 3 open listings per player, and listings can't live longer than 8 days.
create or replace function public.check_party_rules()
returns trigger language plpgsql as $$
begin
  if new.expires_at > now() + interval '8 days' then
    raise exception 'A listing can stay up for at most 7 days.';
  end if;
  if tg_op = 'INSERT' and (
      select count(*) from public.parties
      where leader_id = new.leader_id and status = 'open' and expires_at > now()) >= 3 then
    raise exception 'You already have 3 open parties. Close one first.';
  end if;
  return new;
end $$;

create trigger parties_rules
  before insert or update on public.parties
  for each row execute function public.check_party_rules();

-- A party can never have more accepted members than it has slots.
create or replace function public.check_party_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare cap int; taken int;
begin
  if new.status = 'accepted' and (tg_op = 'INSERT' or old.status is distinct from 'accepted') then
    select size into cap from public.parties where id = new.party_id for update;
    select count(*) into taken from public.party_members
      where party_id = new.party_id and status = 'accepted';
    if taken + 1 >= cap then   -- +1 = the leader
      raise exception 'This party is already full.';
    end if;
  end if;
  return new;
end $$;

create trigger party_members_capacity
  before insert or update on public.party_members
  for each row execute function public.check_party_capacity();

-- Is the signed-in player the leader or an accepted member of this party?
create or replace function public.in_party(pid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.parties p
                 where p.id = pid and p.leader_id = (select auth.uid()))
      or exists (select 1 from public.party_members m
                 where m.party_id = pid and m.user_id = (select auth.uid()) and m.status = 'accepted');
$$;

-- Lets a player delete their own account and everything they posted.
create or replace function public.delete_me()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;

-- ---------- Row level security (who can do what) ----------------------

alter table public.profiles      enable row level security;
alter table public.characters    enable row level security;
alter table public.parties       enable row level security;
alter table public.party_members enable row level security;
alter table public.messages      enable row level security;

-- Profiles & characters: anyone can view, only you can change yours.
create policy "profiles: public read" on public.profiles for select using (true);
create policy "profiles: edit own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "characters: public read" on public.characters for select using (true);
create policy "characters: add own" on public.characters for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "characters: edit own" on public.characters for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "characters: delete own" on public.characters for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Parties: anyone can browse; you can only post/edit/delete your own.
create policy "parties: public read" on public.parties for select using (true);
create policy "parties: create own" on public.parties for insert to authenticated
  with check (
    leader_id = (select auth.uid())
    and (leader_character_id is null or exists (
      select 1 from public.characters c
      where c.id = leader_character_id and c.owner_id = (select auth.uid()))));
create policy "parties: leader edits" on public.parties for update to authenticated
  using (leader_id = (select auth.uid()))
  with check (
    leader_id = (select auth.uid())
    and (leader_character_id is null or exists (
      select 1 from public.characters c
      where c.id = leader_character_id and c.owner_id = (select auth.uid()))));
create policy "parties: leader deletes" on public.parties for delete to authenticated
  using (leader_id = (select auth.uid()));

-- Members: anyone can see who is in a party.
-- You can ask to join (or join instantly when the leader allows it).
-- Only the leader can accept/decline. You can leave; the leader can kick.
create policy "members: public read" on public.party_members for select using (true);
create policy "members: join" on public.party_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (character_id is null or exists (
      select 1 from public.characters c
      where c.id = character_id and c.owner_id = (select auth.uid())))
    and exists (
      select 1 from public.parties p
      where p.id = party_members.party_id and p.status = 'open' and p.expires_at > now()
        and p.leader_id <> (select auth.uid())
        and (party_members.status = 'pending' or (party_members.status = 'accepted' and p.auto_accept))));
create policy "members: leader reviews" on public.party_members for update to authenticated
  using (exists (select 1 from public.parties p where p.id = party_id and p.leader_id = (select auth.uid())))
  with check (exists (select 1 from public.parties p where p.id = party_id and p.leader_id = (select auth.uid())));
create policy "members: leave or kick" on public.party_members for delete to authenticated
  using (user_id = (select auth.uid())
         or exists (select 1 from public.parties p where p.id = party_id and p.leader_id = (select auth.uid())));

-- Party chat: only the leader and accepted members can read and write.
create policy "messages: party only read" on public.messages for select to authenticated
  using (public.in_party(party_id));
create policy "messages: party only write" on public.messages for insert to authenticated
  with check (user_id = (select auth.uid()) and public.in_party(party_id));
create policy "messages: delete own" on public.messages for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Column permissions (belt and braces) ----------------------

revoke all on public.profiles, public.characters, public.parties,
              public.party_members, public.messages from anon, authenticated;

grant select on public.profiles, public.characters, public.parties, public.party_members
  to anon, authenticated;
grant select, insert (party_id, user_id, body), delete on public.messages to authenticated;

grant update (display_name, discord_handle, server, bio) on public.profiles to authenticated;
grant insert (owner_id, name, class, spec, level),
      update (name, class, spec, level), delete on public.characters to authenticated;
grant insert (leader_id, leader_character_id, title, kind, dungeon, difficulty, server, size,
              min_level, roles_needed, auto_accept, starts_at, notes, expires_at),
      update (leader_character_id, title, kind, dungeon, difficulty, server, size, min_level,
              roles_needed, auto_accept, starts_at, notes, status, expires_at),
      delete on public.parties to authenticated;
grant insert (party_id, user_id, character_id, role, message, status),
      update (status), delete on public.party_members to authenticated;

-- ---------- Live updates ----------------------------------------------

alter publication supabase_realtime
  add table public.parties, public.party_members, public.messages;

-- ---------- Optional: auto-clean old listings -------------------------
-- Database → Extensions → enable "pg_cron", then run:
-- select cron.schedule('dnpals-cleanup', '0 * * * *',
--   $$ delete from public.parties where expires_at < now() - interval '3 days' $$);
