-- Readable web addresses for products: /shop/samsung-a14-screen instead of a long code. Run once, after 010_shop.sql.
-- New products get an address from their name automatically. It never changes when you rename a product, so shared links keep working.
-- Two products with the same name become samsung-a14-screen and samsung-a14-screen-2. You can edit the address in the staff area.
alter table public.products add column if not exists slug text;
create or replace function public.slugify(t text) returns text language sql immutable as $$
  select coalesce(nullif(trim(both '-' from left(regexp_replace(lower(coalesce(t, '')), '[^a-z0-9]+', '-', 'g'), 70)), ''), 'product')
$$;
create or replace function public.set_product_slug() returns trigger language plpgsql as $$
declare s text; n int := 1;
begin
  if new.slug is null or btrim(new.slug) = '' then
    s := public.slugify(new.name); new.slug := s;
    while new.slug = 'category' or exists (select 1 from public.products p where p.slug = new.slug and p.id <> new.id) loop
      n := n + 1; new.slug := s || '-' || n;
    end loop;
  else
    new.slug := public.slugify(new.slug);
    if new.slug = 'category' or exists (select 1 from public.products p where p.slug = new.slug and p.id <> new.id) then
      raise exception 'That page address is already used. Please choose a different one.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists products_slug on public.products;
create trigger products_slug before insert or update of slug on public.products for each row execute function public.set_product_slug();
-- Give every existing product an address (the trigger fills it in).
update public.products set slug = '' where slug is null or btrim(slug) = '';
create unique index if not exists products_slug_key on public.products (slug);
