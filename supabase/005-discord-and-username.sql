-- =====================================================================
--  DNPals update 005: run in Supabase → SQL Editor → New query
--  (after 004). Safe to run more than once.
--
--  Two ways to sign in:
--   * Username + password: display name = username; the player types
--     their Discord username + Discord link on their profile.
--   * Discord: display name, Discord username AND Discord link are filled
--     in automatically from Discord on every login, and can't be edited.
-- =====================================================================

-- Copy Discord data (from the Discord identity record) into the profile.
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
      nullif(regexp_replace(coalesce(meta->>'name', ''), '#0$', ''), ''),
      discord_handle), 40),
    discord_link = case
      when coalesce(meta->>'provider_id', meta->>'sub', '') ~ '^[0-9]{5,25}$'
      then 'https://discord.com/users/' || coalesce(meta->>'provider_id', meta->>'sub')
      else discord_link end,
    avatar_url = case when meta->>'avatar_url' like 'https://%' then meta->>'avatar_url' else avatar_url end
  where id = uid;
$$;
revoke execute on function public.apply_discord_profile(uuid, jsonb) from public, anon, authenticated;

-- New account: username accounts get their username as name; Discord accounts get Discord data.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    case when new.email like '%@players.dnpals.lat'
         then left(split_part(new.email, '@', 1), 32)
         else 'Adventurer' end)
  on conflict (id) do nothing;
  perform public.apply_discord_profile(new.id, coalesce(public.discord_identity_data(new.id), '{}'::jsonb));
  return new;
end $$;

-- Every login refreshes Discord accounts (does nothing for username accounts).
create or replace function public.sync_discord_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.apply_discord_profile(new.id, coalesce(public.discord_identity_data(new.id), '{}'::jsonb));
  return new;
end $$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update on auth.users
  for each row execute function public.sync_discord_profile();

-- Discord accounts can't overwrite the Discord username/link that came from Discord.
create or replace function public.i_use_discord()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.identities
                 where user_id = (select auth.uid()) and provider = 'discord');
$$;
revoke execute on function public.i_use_discord() from public, anon;
grant execute on function public.i_use_discord() to authenticated;

create or replace function public.lock_discord_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- current_user is 'authenticated' only for edits made by players from the website;
  -- the Discord sync runs as the database owner and is allowed through.
  if current_user = 'authenticated' and public.i_use_discord() then
    new.discord_handle := old.discord_handle;
    new.discord_link := old.discord_link;
  end if;
  return new;
end $$;

drop trigger if exists profiles_lock_discord on public.profiles;
create trigger profiles_lock_discord
  before update on public.profiles
  for each row execute function public.lock_discord_fields();

-- Fill in existing Discord accounts now (adds their Discord link).
select public.apply_discord_profile(i.user_id, i.identity_data)
from auth.identities i where i.provider = 'discord';
