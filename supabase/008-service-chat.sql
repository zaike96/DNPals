-- =====================================================================
--  DNPals update 008: run in Supabase → SQL Editor → New query
--  (after 007). Safe to run more than once.
--
--  Private 1-on-1 chat on service listings: each interested player gets
--  their own conversation with the seller. Only those two can read it.
-- =====================================================================

create table if not exists public.service_threads (
  id         uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  buyer_id   uuid not null references public.profiles(id) on delete cascade,
  seller_id  uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_at    timestamptz not null default now(),
  unique (service_id, buyer_id),
  check (buyer_id <> seller_id)
);
create index if not exists service_threads_seller_idx on public.service_threads (seller_id, last_at desc);
create index if not exists service_threads_buyer_idx on public.service_threads (buyer_id, last_at desc);

create table if not exists public.service_messages (
  id         bigint generated always as identity primary key,
  thread_id  uuid not null references public.service_threads(id) on delete cascade,
  sender_id  uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists service_messages_thread_idx on public.service_messages (thread_id, created_at);

-- Is the signed-in player one of the two people in this conversation?
create or replace function public.in_service_thread(tid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.service_threads t
                 where t.id = tid and (select auth.uid()) in (t.buyer_id, t.seller_id));
$$;

alter table public.service_threads enable row level security;
alter table public.service_messages enable row level security;

drop policy if exists "threads: participants read" on public.service_threads;
drop policy if exists "threads: buyer starts" on public.service_threads;
create policy "threads: participants read" on public.service_threads for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));
-- A buyer opens a conversation on an open listing; seller_id must be the listing's seller.
create policy "threads: buyer starts" on public.service_threads for insert to authenticated
  with check (
    buyer_id = (select auth.uid())
    and exists (select 1 from public.services s
                where s.id = service_id and s.seller_id = service_threads.seller_id
                  and s.status = 'open' and s.seller_id <> (select auth.uid())));

drop policy if exists "service messages: participants read" on public.service_messages;
drop policy if exists "service messages: participants write" on public.service_messages;
create policy "service messages: participants read" on public.service_messages for select to authenticated
  using (public.in_service_thread(thread_id));
create policy "service messages: participants write" on public.service_messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.in_service_thread(thread_id));

revoke all on public.service_threads, public.service_messages from anon, authenticated;
grant select, insert (service_id, buyer_id, seller_id) on public.service_threads to authenticated;
grant select, insert (thread_id, sender_id, body) on public.service_messages to authenticated;

-- Keep "last message" time fresh so inboxes sort by newest conversation.
create or replace function public.touch_service_thread()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.service_threads set last_at = now() where id = new.thread_id;
  return new;
end $$;
drop trigger if exists service_messages_touch on public.service_messages;
create trigger service_messages_touch after insert on public.service_messages
  for each row execute function public.touch_service_thread();

do $$ begin
  begin alter publication supabase_realtime add table public.service_messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.service_threads; exception when duplicate_object then null; end;
end $$;
