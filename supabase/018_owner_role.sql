-- Owner ("super admin") and staff. Everyone who can log in is STAFF: repairs, quotes, product details, stock and photos, gallery, reviews.
-- OWNERS can also change prices and shop settings, delete products, and see Insights. Until you name an owner (bottom of this file),
-- every logged-in person keeps full access, so nobody is locked out. Run this file once, then name yourself the owner.
create table if not exists public.owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.owners enable row level security;  -- no rules and no grants: only the database itself and is_owner() read it
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.owners) or exists (select 1 from public.owners where user_id = auth.uid())
$$;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- Prices and shop settings: everyone can read, only owners can change.
drop policy if exists "staff manage prices" on public.prices;
drop policy if exists "owner manages prices" on public.prices;
create policy "owner manages prices" on public.prices for all to authenticated using (public.is_owner()) with check (public.is_owner());
drop policy if exists "staff manage settings" on public.site_settings;
drop policy if exists "owner manages settings" on public.site_settings;
create policy "owner manages settings" on public.site_settings for all to authenticated using (public.is_owner()) with check (public.is_owner());
-- Products: staff can add and edit (stock, photos, details), only owners can delete.
drop policy if exists "staff manage products" on public.products;
drop policy if exists "staff see all products" on public.products;
drop policy if exists "staff add products" on public.products;
drop policy if exists "staff edit products" on public.products;
drop policy if exists "owner deletes products" on public.products;
create policy "staff see all products" on public.products for select to authenticated using (true);
create policy "staff add products" on public.products for insert to authenticated with check (true);
create policy "staff edit products" on public.products for update to authenticated using (true) with check (true);
create policy "owner deletes products" on public.products for delete to authenticated using (public.is_owner());
-- Insights (shop activity log): owners only.
drop policy if exists "staff manage events" on public.events;
drop policy if exists "owner manages events" on public.events;
create policy "owner manages events" on public.events for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- ===== NAME THE OWNER =====
-- Replace the email with the one you log in with (the user must already exist under Authentication, Users), then run these lines:
--   insert into public.owners (user_id) select id from auth.users where email = 'you@example.com' on conflict do nothing;
-- See who the owners are:
--   select u.email from public.owners o join auth.users u on u.id = o.user_id;
-- Remove an owner:
--   delete from public.owners where user_id = (select id from auth.users where email = 'old@example.com');
-- (If you remove every owner, everyone logged in becomes an owner again.)
