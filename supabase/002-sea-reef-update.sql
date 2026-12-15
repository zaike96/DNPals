-- =====================================================================
--  DNPals update 002: run in Supabase → SQL Editor → New query
--  Adds NSTG (DLB stage) to characters, categories + minimum NSTG to
--  parties, makes a character REQUIRED to post or join a party, and makes
--  display name + Discord username come ONLY from the Discord login.
--  Safe to run on the database created by schema.sql, and safe to run
--  again if you already ran an earlier version of this file.
-- =====================================================================

alter table public.characters
  add column if not exists nstg int check (nstg is null or nstg between 1 and 30);

alter table public.parties
  add column if not exists tags text[] not null default '{}' check (cardinality(tags) <= 6),
  add column if not exists min_nstg int check (min_nstg is null or min_nstg between 1 and 30);

grant insert (nstg), update (nstg) on public.characters to authenticated;
grant insert (tags, min_nstg), update (tags, min_nstg) on public.parties to authenticated;

-- Posting a party now requires picking one of your own characters.
drop policy if exists "parties: create own" on public.parties;
create policy "parties: create own" on public.parties for insert to authenticated
  with check (
    leader_id = (select auth.uid())
    and leader_character_id is not null
    and exists (select 1 from public.characters c
                where c.id = leader_character_id and c.owner_id = (select auth.uid())));

-- Joining a party now requires picking one of your own characters.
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
        and (party_members.status = 'pending' or (party_members.status = 'accepted' and p.auto_accept))));

-- ---------- Name + Discord username come only from Discord ----------
-- Discord gives: custom_claims.global_name = display name,
-- full_name = username (name = "username#0" on newer accounts).

create or replace function public.apply_discord_profile(uid uuid, meta jsonb)
returns void language sql security definer set search_path = '' as $$
  update public.profiles set
    display_name = left(coalesce(
      nullif(meta->'custom_claims'->>'global_name', ''),
      nullif(meta->>'full_name', ''),
      nullif(regexp_replace(coalesce(meta->>'name', ''), '#0$', ''), ''),
      display_name), 32),
    discord_handle = left(coalesce(
      nullif(meta->>'full_name', ''),
      nullif(meta->>'user_name', ''),
      nullif(meta->>'preferred_username', ''),
      nullif(meta->'custom_claims'->>'username', ''),
      nullif(regexp_replace(coalesce(meta->>'name', ''), '#0$', ''), ''),
      discord_handle), 40),
    avatar_url = case when meta->>'avatar_url' like 'https://%' then meta->>'avatar_url' else avatar_url end
  where id = uid;
$$;
revoke execute on function public.apply_discord_profile(uuid, jsonb) from public, anon, authenticated;

-- New account: create the profile, then fill it from Discord.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  perform public.apply_discord_profile(new.id, coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end $$;

-- Every login refreshes the Discord data, so name changes in Discord carry over.
create or replace function public.sync_discord_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.apply_discord_profile(new.id, coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end $$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of raw_user_meta_data on auth.users
  for each row execute function public.sync_discord_profile();

-- The site calls this after every login, so the profile always matches Discord.
-- It only reads the caller's own Discord data from auth.users, so nobody can fake a username.
create or replace function public.refresh_discord_profile()
returns void language sql security definer set search_path = '' as $$
  select public.apply_discord_profile(u.id, coalesce(u.raw_user_meta_data, '{}'::jsonb))
  from auth.users u where u.id = (select auth.uid());
$$;
revoke execute on function public.refresh_discord_profile() from public, anon;
grant execute on function public.refresh_discord_profile() to authenticated;

-- Fill in anyone who already signed up.
select public.apply_discord_profile(id, coalesce(raw_user_meta_data, '{}'::jsonb)) from auth.users;

-- Players can no longer edit their name or Discord username themselves.
revoke update (display_name, discord_handle) on public.profiles from authenticated;
