-- =====================================================================
--  DNPals update 006: run in Supabase → SQL Editor → New query
--  (after 005). Safe to run more than once.
--
--  Pixel hero mini-game:
--   * every player creates a hero (base class + skin + hair) before they
--     can join or post a party
--   * the party leader marks a run as cleared → the leader and accepted
--     members get EXP; level comes from EXP
--   * at Lv 5 a player picks a specialization (or spin-off) of their base
-- =====================================================================

alter table public.profiles
  add column if not exists avatar_base text check (avatar_base is null or avatar_base in ('Warrior', 'Archer', 'Sorceress', 'Cleric', 'Academic', 'Kali', 'Assassin', 'Lancea', 'Machina', 'Vandar', 'Arta')),
  add column if not exists avatar_skin text check (avatar_skin is null or avatar_skin in ('pale', 'light', 'medium', 'tan', 'deep')),
  add column if not exists avatar_hair text check (avatar_hair is null or avatar_hair in ('short', 'long', 'spiky', 'ponytail')),
  add column if not exists avatar_hair_color text check (avatar_hair_color is null or avatar_hair_color in ('black', 'brown', 'blonde', 'silver', 'red', 'blue', 'pink', 'green')),
  add column if not exists avatar_spec text,
  add column if not exists exp int not null default 0 check (exp >= 0),
  add column if not exists clears int not null default 0 check (clears >= 0);

-- Players can edit their hero's look; EXP, clears and specialization only change through the functions below.
grant update (avatar_base, avatar_skin, avatar_hair, avatar_hair_color) on public.profiles to authenticated;

alter table public.parties add column if not exists cleared_at timestamptz;

create table if not exists public.clears (
  id         bigint generated always as identity primary key,
  party_id   uuid references public.parties(id) on delete set null,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null,
  exp        int  not null,
  created_at timestamptz not null default now(),
  unique (party_id, user_id)
);
create index if not exists clears_user_idx on public.clears(user_id, created_at);
alter table public.clears enable row level security;
drop policy if exists "clears: public read" on public.clears;
create policy "clears: public read" on public.clears for select using (true);
revoke all on public.clears from anon, authenticated;
grant select on public.clears to anon, authenticated;

-- Which base class a specialization belongs to.
create or replace function public.spec_base(p_spec text)
returns text language sql immutable set search_path = '' as $$
  select case p_spec
    when 'Gladiator' then 'Warrior'
    when 'Moonlord' then 'Warrior'
    when 'Barbarian' then 'Warrior'
    when 'Destroyer' then 'Warrior'
    when 'Mystic Knight' then 'Warrior'
    when 'Grand Master' then 'Warrior'
    when 'Dark Avenger' then 'Warrior'
    when 'Paradox Warrior' then 'Warrior'
    when 'Sniper' then 'Archer'
    when 'Artillery' then 'Archer'
    when 'Tempest' then 'Archer'
    when 'Wind Walker' then 'Archer'
    when 'Silver Hunter' then 'Archer'
    when 'Saleana' then 'Sorceress'
    when 'Elestra' then 'Sorceress'
    when 'Smasher' then 'Sorceress'
    when 'Majesty' then 'Sorceress'
    when 'Black Mara' then 'Sorceress'
    when 'Guardian' then 'Cleric'
    when 'Crusader' then 'Cleric'
    when 'Saint' then 'Cleric'
    when 'Inquisitor' then 'Cleric'
    when 'Arch Heretic' then 'Cleric'
    when 'Shooting Star' then 'Academic'
    when 'Gear Master' then 'Academic'
    when 'Adept' then 'Academic'
    when 'Physician' then 'Academic'
    when 'Ray Mechanic' then 'Academic'
    when 'Dark Summoner' then 'Kali'
    when 'Soul Eater' then 'Kali'
    when 'Blade Dancer' then 'Kali'
    when 'Spirit Dancer' then 'Kali'
    when 'Oracle Elder' then 'Kali'
    when 'Ripper' then 'Assassin'
    when 'Raven' then 'Assassin'
    when 'Light Fury' then 'Assassin'
    when 'Abyss Walker' then 'Assassin'
    when 'Bleed Phantom' then 'Assassin'
    when 'Flurry' then 'Lancea'
    when 'Sting Breezer' then 'Lancea'
    when 'Avalanche' then 'Lancea'
    when 'Randgrid' then 'Lancea'
    when 'Vena Plaga' then 'Lancea'
    when 'Defensio' then 'Machina'
    when 'Ruina' then 'Machina'
    when 'Impactor' then 'Machina'
    when 'Luster' then 'Machina'
    when 'Beastia Reina' then 'Machina'
    when 'Duelist' then 'Vandar'
    when 'Trickster' then 'Vandar'
    when 'Revenant' then 'Vandar'
    when 'Maverick' then 'Vandar'
    when 'Lux Ascendant' then 'Vandar'
    when 'Ringmaster' then 'Arta'
    else null end;
$$;

-- Level from total EXP: Lv N needs 5 * (N - 1) * (N + 2) EXP (Lv 2 = 20, Lv 5 = 140), max Lv 99.
create or replace function public.level_for_exp(p_exp int)
returns int language sql immutable set search_path = '' as $$
  select least(99, greatest(1, floor((-1 + sqrt(9 + 4 * greatest(p_exp, 0) / 5.0)) / 2)::int));
$$;

-- EXP for one clear: Light 10, Normal 15, EX 20, Hardcore 25, +5 for 8-man nests.
create or replace function public.exp_for_clear(p_kind text, p_size int)
returns int language sql immutable set search_path = '' as $$
  select (case when p_kind like '%-hc' then 25 when p_kind = 'rcr-ex' then 20
               when p_kind like '%-light' then 10 else 15 end)
       + (case when p_size >= 8 then 5 else 0 end);
$$;

-- Changing the base class resets the specialization (pick again at Lv 5).
create or replace function public.reset_spec_on_base_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.avatar_base is distinct from old.avatar_base then new.avatar_spec := null; end if;
  return new;
end $$;
drop trigger if exists profiles_reset_spec on public.profiles;
create trigger profiles_reset_spec before update on public.profiles
  for each row execute function public.reset_spec_on_base_change();

-- Lv 5+: choose a specialization of your base class.
create or replace function public.choose_spec(p_spec text)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = (select auth.uid());
  if me.id is null then raise exception 'Please log in first.'; end if;
  if me.avatar_base is null then raise exception 'Create your hero first.'; end if;
  if public.spec_base(p_spec) is distinct from me.avatar_base then
    raise exception 'That specialization does not belong to your base class.';
  end if;
  if public.level_for_exp(me.exp) < 5 then raise exception 'Reach Lv 5 to choose a specialization.'; end if;
  update public.profiles set avatar_spec = p_spec where id = me.id;
end $$;
revoke execute on function public.choose_spec(text) from public, anon;
grant execute on function public.choose_spec(text) to authenticated;

-- Party leader marks the run as cleared: everyone in the party gets EXP once.
-- Anti-abuse: leader only, once per party, after the start time, at least 10 minutes
-- after posting, at least one accepted member, max 10 credited clears per player per day.
create or replace function public.mark_party_cleared(p_party uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare p public.parties; xp int; credited int := 0; r record;
begin
  select * into p from public.parties where id = p_party for update;
  if p.id is null then raise exception 'Party not found.'; end if;
  if p.leader_id is distinct from (select auth.uid()) then raise exception 'Only the party leader can mark a clear.'; end if;
  if p.cleared_at is not null then raise exception 'This party is already marked as cleared.'; end if;
  if coalesce(p.starts_at, p.created_at) > now() then raise exception 'You can mark it cleared once the run has started.'; end if;
  if p.created_at > now() - interval '10 minutes' then raise exception 'A run takes a while. Mark it cleared a bit later.'; end if;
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
    insert into public.clears (party_id, user_id, kind, exp) values (p.id, r.uid, p.kind, xp)
      on conflict do nothing;
    if found then
      update public.profiles set exp = exp + xp, clears = clears + 1 where id = r.uid;
      credited := credited + 1;
    end if;
  end loop;
  update public.parties set cleared_at = now(), status = 'closed' where id = p.id;
  return credited;
end $$;
revoke execute on function public.mark_party_cleared(uuid) from public, anon;
grant execute on function public.mark_party_cleared(uuid) to authenticated;
