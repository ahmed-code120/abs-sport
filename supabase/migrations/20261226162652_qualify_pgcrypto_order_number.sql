-- pgcrypto is installed in the Supabase-managed extensions schema, which is
-- not on this SECURITY DEFINER function's search_path. Applied on staging as
-- migration version 20261226162652.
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
    upper(encode(extensions.gen_random_bytes(12), 'hex'));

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
