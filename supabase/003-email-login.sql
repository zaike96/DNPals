-- =====================================================================
--  DNPals update 003: run in Supabase → SQL Editor → New query
--  (after 002). Safe to run more than once.
--
--  1) Email login: email accounts have no Discord, so their display name
--     is their FIRST character's IGN, set automatically (not editable).
--  2) Security fix: Discord name/username are now read from the Discord
--     identity record (written by Discord, not editable by players) instead
--     of the account's user metadata (which players could change).
-- =====================================================================

-- Discord data for a player, straight from the Discord identity record.
create or replace function public.discord_identity_data(uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select i.identity_data from auth.identities i
  where i.user_id = uid and i.provider = 'discord'
  order by i.updated_at desc nulls last limit 1;
$$;
revoke execute on function public.discord_identity_data(uuid) from public, anon, authenticated;

-- New account: create the profile; fill it from Discord if it's a Discord account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  perform public.apply_discord_profile(new.id, coalesce(public.discord_identity_data(new.id), '{}'::jsonb));
  return new;
end $$;

-- On every login (auth.users is updated), refresh from the Discord identity record.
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

-- Called by the site after login.
create or replace function public.refresh_discord_profile()
returns void language sql security definer set search_path = '' as $$
  select public.apply_discord_profile((select auth.uid()),
    coalesce(public.discord_identity_data((select auth.uid())), '{}'::jsonb));
$$;
revoke execute on function public.refresh_discord_profile() from public, anon;
grant execute on function public.refresh_discord_profile() to authenticated;

-- Email accounts: display name = their first character's IGN.
create or replace function public.sync_email_display_name()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := coalesce(new.owner_id, old.owner_id);
begin
  if exists (select 1 from auth.users u where u.id = uid
             and coalesce(u.raw_app_meta_data->>'provider', '') = 'email') then
    update public.profiles set display_name = coalesce(
      (select left(c.name, 32) from public.characters c
       where c.owner_id = uid order by c.created_at limit 1),
      'Adventurer')
    where id = uid;
  end if;
  return null;
end $$;

drop trigger if exists characters_email_name on public.characters;
create trigger characters_email_name
  after insert or delete or update of name on public.characters
  for each row execute function public.sync_email_display_name();

-- Re-sync everyone now: Discord accounts from their identity record...
select public.apply_discord_profile(i.user_id, i.identity_data)
from auth.identities i where i.provider = 'discord';

-- ...and email accounts from their first character.
update public.profiles p set display_name = coalesce(
  (select left(c.name, 32) from public.characters c where c.owner_id = p.id order by c.created_at limit 1),
  'Adventurer')
where exists (select 1 from auth.users u where u.id = p.id
              and coalesce(u.raw_app_meta_data->>'provider', '') = 'email');
