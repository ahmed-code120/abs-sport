-- Qualify the output column so it cannot collide with the PL/pgSQL variable.
-- Applied on staging as migration version 20261226162814.
create or replace function public.create_store_order_with_governorate(
  p_customer_name text,
  p_customer_phone text,
  p_customer_governorate text,
  p_customer_address text,
  p_notes text,
  p_items jsonb
)
returns table(order_number text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_number text;
begin
  if p_customer_governorate is null
    or p_customer_governorate not in (
      'tunis', 'ariana', 'ben_arous', 'manouba', 'nabeul', 'zaghouan',
      'bizerte', 'beja', 'jendouba', 'kef', 'siliana', 'sousse',
      'monastir', 'mahdia', 'sfax', 'kairouan', 'kasserine',
      'sidi_bouzid', 'gabes', 'medenine', 'tataouine', 'gafsa',
      'tozeur', 'kebili'
    )
  then
    raise exception 'Invalid customer governorate';
  end if;

  select created.order_number
    into v_order_number
    from public.create_store_order(
      p_customer_name,
      p_customer_phone,
      p_customer_governorate,
      p_customer_address,
      p_notes,
      p_items
    ) as created;

  if v_order_number is null then
    raise exception 'Order creation returned no order number';
  end if;

  update public.orders as order_row
    set customer_governorate = p_customer_governorate
    where order_row.order_number = v_order_number;

  if not found then
    raise exception 'Created order could not be updated';
  end if;

  return query select v_order_number;
end;
$$;
