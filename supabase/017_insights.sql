-- Simple, anonymous shop insights for the staff "Insights" tab: which products people look at, which order buttons they tap,
-- and what they search for that you do not stock. No names, phone numbers, IP addresses or cookies are stored. Run once.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('view', 'order', 'ask', 'search_miss')),
  product_id uuid references public.products(id) on delete cascade,
  term text check (term is null or char_length(term) between 2 and 60),
  check ((kind = 'search_miss' and term is not null and product_id is null) or (kind <> 'search_miss' and product_id is not null and term is null))
);
create index if not exists events_created_idx on public.events (created_at desc);
alter table public.events enable row level security;
drop policy if exists "visitors add events" on public.events;
create policy "visitors add events" on public.events for insert to anon with check (true);
drop policy if exists "staff manage events" on public.events;
create policy "staff manage events" on public.events for all to authenticated using (true) with check (true);
grant insert on public.events to anon;
grant select, insert, update, delete on public.events to authenticated;
-- Old events are deleted automatically when staff open the Insights tab (keeps the database small).
create or replace function public.prune_events() returns void language sql security invoker as $$
  delete from public.events where created_at < now() - interval '90 days'
$$;
revoke execute on function public.prune_events() from public, anon;
grant execute on function public.prune_events() to authenticated;
