alter table public.orders
  add column if not exists delivered_at timestamptz;

alter table public.stock_movements
  add column if not exists reason text,
  alter column product_id drop not null;

update public.stock_movements
set movement_type = case movement_type
  when 'in' then 'purchase'
  when 'out' then 'sale'
  else movement_type
end
where movement_type in ('in', 'out');

alter table public.stock_movements
  drop constraint if exists stock_movements_movement_type_check;
alter table public.stock_movements
  add constraint stock_movements_movement_type_check
  check (movement_type in ('initial_stock', 'purchase', 'sale', 'order_cancelled', 'adjustment'));

alter table public.order_items
  drop constraint if exists order_items_product_id_fkey;
alter table public.order_items
  add constraint order_items_product_id_fkey
  foreign key (product_id) references public.products(id) on delete set null;

alter table public.stock_movements
  drop constraint if exists stock_movements_product_id_fkey;
alter table public.stock_movements
  add constraint stock_movements_product_id_fkey
  foreign key (product_id) references public.products(id) on delete set null;

alter table public.store_settings
  alter column default_locale set default 'fr';
update public.store_settings set default_locale = 'fr' where id = 1;

drop function if exists public.adjust_product_stock(uuid, text, integer);
create function public.adjust_product_stock(
  p_product_id uuid,
  p_mode text,
  p_quantity integer
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_next integer;
  v_change integer;
  v_movement_type text;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Admin access required';
  end if;

  if p_mode is null
    or p_mode not in ('add', 'remove', 'set')
    or p_quantity is null
    or p_quantity < 0
    or p_quantity > 1000000
    or (p_mode in ('add', 'remove') and p_quantity = 0) then
    raise exception 'Invalid stock adjustment';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'Product not found';
  end if;

  v_next := case p_mode
    when 'add' then v_product.stock + p_quantity
    when 'remove' then v_product.stock - p_quantity
    else p_quantity
  end;
  if v_next < 0 or v_next > 1000000 then
    raise exception 'Invalid resulting stock quantity';
  end if;

  v_change := v_next - v_product.stock;
  if v_change = 0 then
    return jsonb_build_object('success', true, 'changed', false, 'stock', v_next);
  end if;

  v_movement_type := case
    when p_mode = 'add' then 'purchase'
    when p_mode = 'remove' then 'sale'
    else 'adjustment'
  end;

  update public.products
  set stock = v_next, updated_at = now()
  where id = p_product_id;

  insert into public.stock_movements (
    product_id, quantity_change, movement_type, reason, created_by
  ) values (
    p_product_id, v_change, v_movement_type, 'Manual stock adjustment', auth.uid()
  );

  return jsonb_build_object(
    'success', true,
    'changed', true,
    'previous_stock', v_product.stock,
    'new_stock', v_next,
    'quantity_change', v_change
  );
end;
$$;
revoke all on function public.adjust_product_stock(uuid, text, integer) from public, anon;
grant execute on function public.adjust_product_stock(uuid, text, integer) to authenticated;

create or replace function public.create_store_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_city text,
  p_customer_address text,
  p_notes text,
  p_items jsonb
)
returns table(order_number text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_number text;
  v_subtotal numeric(12, 3) := 0;
  v_delivery numeric(10, 3) := 7;
  v_total numeric(12, 3);
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_initial_status text := 'pending';
begin
  if length(trim(coalesce(p_customer_name, ''))) < 2
    or length(trim(coalesce(p_customer_phone, ''))) < 8
    or length(trim(coalesce(p_customer_city, ''))) < 2
    or length(trim(coalesce(p_customer_address, ''))) < 5 then
    raise exception 'Invalid customer details';
  end if;

  if (select count(*) from public.orders
      where phone = trim(p_customer_phone)
        and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Too many checkout attempts. Try again later.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Invalid cart';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 40 then
    raise exception 'Invalid cart';
  end if;
  if (select count(*) from jsonb_array_elements(p_items))
    <> (select count(distinct item->>'product_id') from jsonb_array_elements(p_items) as items(item)) then
    raise exception 'Duplicate product line';
  end if;

  for v_item in
    select item from jsonb_array_elements(p_items) as items(item)
    order by item->>'product_id'
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity is null or v_quantity < 1 or v_quantity > 100 then
      raise exception 'Invalid quantity';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and is_active = true
    for update;
    if not found then
      raise exception 'Product unavailable';
    end if;
    if v_product.stock < v_quantity then
      raise exception 'Insufficient stock for %', v_product.name_fr;
    end if;
    v_subtotal := v_subtotal + v_product.price * v_quantity;
  end loop;

  select delivery_fee into v_delivery
  from public.store_settings
  where id = 1 and delivery_enabled = true;
  if not found then
    raise exception 'Delivery is temporarily unavailable';
  end if;

  if exists (
    select 1 from public.store_settings
    where id = 1 and min_order_amount > v_subtotal
  ) then
    raise exception 'Order is below minimum amount';
  end if;
  if exists (
    select 1 from public.store_settings
    where id = 1
      and free_delivery_threshold is not null
      and v_subtotal >= free_delivery_threshold
  ) then
    v_delivery := 0;
  end if;
  if exists (
    select 1 from public.store_settings
    where id = 1 and auto_confirm_orders = true
  ) then
    v_initial_status := 'confirmed';
  end if;

  v_total := v_subtotal + v_delivery;
  v_number := 'ABS-' || to_char(now(), 'YYMMDD') || '-' ||
    upper(encode(gen_random_bytes(12), 'hex'));

  insert into public.orders (
    order_number, customer_name, phone, city, address, notes, status,
    payment_method, subtotal, delivery_fee, total, created_at, updated_at
  ) values (
    v_number, trim(p_customer_name), trim(p_customer_phone),
    trim(p_customer_city), trim(p_customer_address),
    nullif(trim(coalesce(p_notes, '')), ''), v_initial_status,
    'cod', v_subtotal, v_delivery, v_total, now(), now()
  ) returning id into v_order_id;

  for v_item in
    select item from jsonb_array_elements(p_items) as items(item)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid
    for update;

    insert into public.order_items (
      order_id, product_id, product_name_snapshot, unit_price, quantity, line_total
    ) values (
      v_order_id, v_product.id, v_product.name_fr, v_product.price,
      v_quantity, v_product.price * v_quantity
    );

    update public.products
    set stock = stock - v_quantity, updated_at = now()
    where id = v_product.id;

    insert into public.stock_movements (
      product_id, order_id, quantity_change, movement_type, reason
    ) values (
      v_product.id, v_order_id, -v_quantity, 'sale', 'Customer order'
    );
  end loop;

  insert into public.order_status_history (order_id, old_status, new_status)
  values (v_order_id, null, v_initial_status);

  return query select v_number;
end;
$$;
revoke all on function public.create_store_order(text, text, text, text, text, jsonb) from public, authenticated;
grant execute on function public.create_store_order(text, text, text, text, text, jsonb) to anon, authenticated;

create or replace function public.track_store_order(
  p_order_number text,
  p_customer_phone text
)
returns table(
  order_number text,
  status text,
  total numeric,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select o.order_number, o.status, o.total, o.created_at, o.updated_at
  from public.orders o
  where o.order_number = trim(p_order_number)
    and o.phone = trim(p_customer_phone)
  limit 1;
$$;
revoke all on function public.track_store_order(text, text) from public, authenticated;
grant execute on function public.track_store_order(text, text) to anon, authenticated;

create or replace function public.admin_change_order_status(
  p_order_id uuid,
  p_next_status text,
  p_reason text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_old_status text;
  v_allowed boolean;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Admin access required';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;
  if not found then
    raise exception 'Order not found';
  end if;

  v_old_status := v_order.status;
  v_allowed := case v_order.status
    when 'pending' then p_next_status in ('confirmed', 'cancelled')
    when 'confirmed' then p_next_status in ('processing', 'cancelled')
    when 'processing' then p_next_status in ('shipped', 'cancelled')
    when 'shipped' then p_next_status = 'delivered'
    else false
  end;
  if not v_allowed then
    raise exception 'Invalid order status transition';
  end if;
  if p_next_status = 'cancelled' and length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Cancellation reason is required';
  end if;

  update public.orders
  set status = p_next_status,
      notes = case when p_next_status = 'cancelled'
        then concat_ws(E'\n', nullif(notes, ''), 'Cancellation reason: ' || trim(p_reason))
        else notes end,
      updated_at = now(),
      delivered_at = case when p_next_status = 'delivered' then now() else delivered_at end
  where id = p_order_id
  returning * into v_order;

  insert into public.order_status_history (order_id, old_status, new_status, changed_by)
  values (p_order_id, v_old_status, p_next_status, auth.uid());

  if p_next_status = 'cancelled' then
    for v_item in
      select product_id, quantity
      from public.order_items
      where order_id = p_order_id and product_id is not null
    loop
      update public.products
      set stock = stock + v_item.quantity, updated_at = now()
      where id = v_item.product_id;

      insert into public.stock_movements (
        product_id, order_id, quantity_change, movement_type, reason, created_by
      ) values (
        v_item.product_id, p_order_id, v_item.quantity,
        'order_cancelled', 'Cancelled order restock', auth.uid()
      );
    end loop;
  end if;

  return v_order;
end;
$$;
revoke all on function public.admin_change_order_status(uuid, text, text) from public, anon;
grant execute on function public.admin_change_order_status(uuid, text, text) to authenticated;

create or replace function public.get_public_storefront_settings()
returns table(
  store_name_fr text,
  store_description_fr text,
  delivery_fee numeric,
  delivery_enabled boolean,
  free_delivery_threshold numeric,
  min_order_amount numeric
)
language sql
security definer
set search_path = public
as $$
  select s.store_name_fr, s.store_description_fr, s.delivery_fee,
    s.delivery_enabled, s.free_delivery_threshold, s.min_order_amount
  from public.store_settings s
  where s.id = 1
  limit 1;
$$;
revoke all on function public.get_public_storefront_settings() from public, authenticated;
grant execute on function public.get_public_storefront_settings() to anon, authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);

drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images"
on storage.objects for update to authenticated
using (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
)
with check (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);

drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);
