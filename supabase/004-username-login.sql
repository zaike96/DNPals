-- =====================================================================
--  DNPals update 004: run in Supabase → SQL Editor → New query
--  (after 003). Safe to run more than once.
--
--  Accounts are now username + password (no Discord login, no email
--  verification). Behind the scenes each username is stored as the
--  address <username>@players.dnpals.lat, which never receives mail.
--  Players fill in their Discord username and Discord link on their
--  profile; both are required before they can join or post.
-- =====================================================================

-- Discord link on the profile (only real Discord addresses are allowed).
alter table public.profiles
  add column if not exists discord_link text check (
    discord_link is null or (
      char_length(discord_link) <= 200
      and discord_link ~* '^https://(www\.|ptb\.|canary\.)?(discord\.com|discordapp\.com|discord\.gg)/[^\s<>"'']+$'));

-- Stop copying names from Discord / from characters.
drop trigger if exists on_auth_user_updated on auth.users;
drop trigger if exists characters_email_name on public.characters;

-- New account: display name = the username they registered with (never editable).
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
  return new;
end $$;

-- Players edit their own Discord username + link; the display name stays locked.
revoke update (display_name) on public.profiles from authenticated;
grant update (discord_handle, discord_link, server, bio) on public.profiles to authenticated;
