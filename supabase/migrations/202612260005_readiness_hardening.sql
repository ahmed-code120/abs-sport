-- Reviewed readiness migration. Apply to a staging clone first.
-- Do not apply to production until table grants, policies, and admin flows
-- have been validated by the project owner.

-- Public storefront reads remain available; anonymous table writes are not
-- needed because checkout uses the narrowly-scoped database RPC.
revoke all on table
  public.profiles,
  public.orders,
  public.order_items,
  public.stock_movements,
  public.order_status_history,
  public.store_settings
from anon;

revoke insert, update, delete, truncate, references, trigger, maintain
on table public.products, public.categories
from anon;

grant select on table public.products, public.categories to anon;

-- RLS does not apply to TRUNCATE. Neither API role needs these capabilities.
revoke truncate, references, trigger, maintain
on all tables in schema public
from anon, authenticated;

-- The browser/app calls only the 3-argument stock RPC. Keep the legacy overload
-- available to authenticated admins only until its consumers are removed.
do $$
begin
  if to_regprocedure('public.adjust_product_stock(uuid,integer)') is not null then
    execute 'revoke all on function public.adjust_product_stock(uuid, integer) from public, anon';
    execute 'grant execute on function public.adjust_product_stock(uuid, integer) to authenticated';
  end if;
end
$$;

-- Anonymous storefront reads do not need the admin predicate; admins retain
-- their separate authenticated admin policies.
drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories"
on public.categories for select to anon, authenticated
using (is_active = true);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- A single aggregate row avoids pulling full order/product tables into the app.
-- The function is SECURITY INVOKER and returns no row to non-admin users.
create or replace function public.get_admin_dashboard_statistics()
returns table (
  total_orders bigint,
  pending_orders bigint,
  confirmed_orders bigint,
  processing_orders bigint,
  shipped_orders bigint,
  delivered_orders bigint,
  cancelled_orders bigint,
  total_revenue numeric,
  pending_revenue numeric,
  average_order_value numeric,
  product_count bigint,
  low_stock_products bigint,
  stock_units bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    (select count(*) from public.orders),
    (select count(*) from public.orders where status = 'pending'),
    (select count(*) from public.orders where status = 'confirmed'),
    (select count(*) from public.orders where status = 'processing'),
    (select count(*) from public.orders where status = 'shipped'),
    (select count(*) from public.orders where status = 'delivered'),
    (select count(*) from public.orders where status = 'cancelled'),
    coalesce(
      (select sum(total) from public.orders where status = 'delivered'),
      0
    ),
    coalesce(
      (select sum(total) from public.orders where status = 'pending'),
      0
    ),
    coalesce(
      (select avg(total) from public.orders where status = 'delivered'),
      0
    ),
    (select count(*) from public.products where is_active = true),
    (
      select count(*)
      from public.products
      where is_active = true and stock <= low_stock_threshold
    ),
    coalesce(
      (
        select sum(stock)
        from public.products
        where is_active = true
      ),
      0
    )
  where public.is_admin();
$$;

revoke all on function public.get_admin_dashboard_statistics()
from public, anon;
grant execute on function public.get_admin_dashboard_statistics()
to authenticated;

-- Public commerce RPCs are called only from server actions. Requiring the
-- server-only service role prevents direct anonymous RPC calls from bypassing
-- server-side rate limiting and checkout verification.
revoke all on function public.create_store_order(text, text, text, text, text, jsonb)
from public, anon, authenticated;
grant execute on function public.create_store_order(text, text, text, text, text, jsonb)
to service_role;

revoke all on function public.track_store_order(text, text)
from public, anon, authenticated;
grant execute on function public.track_store_order(text, text)
to service_role;

-- Make category image setup reproducible on fresh environments.
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'categories',
  'categories',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view category images" on storage.objects;
create policy "Public can view category images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'categories');

drop policy if exists "Admins upload category images" on storage.objects;
create policy "Admins upload category images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'categories'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);

drop policy if exists "Admins update category images" on storage.objects;
create policy "Admins update category images"
on storage.objects for update to authenticated
using (
  bucket_id = 'categories'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
)
with check (
  bucket_id = 'categories'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);

drop policy if exists "Admins delete category images" on storage.objects;
create policy "Admins delete category images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'categories'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);
