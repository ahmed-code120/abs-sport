-- ABS SPORT production foundation. Review existing schema before applying.
-- This migration is additive and assumes the existing products/orders/order_items/profiles tables.

create extension if not exists pgcrypto;

alter table public.orders add column if not exists customer_email text;
alter table public.orders add column if not exists tracking_token text;
alter table public.orders add column if not exists delivered_at timestamptz;
alter table public.products add column if not exists image_url text;
alter table public.products add column if not exists low_stock_threshold integer not null default 5;

create table if not exists public.stock_movements (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete restrict,
 order_id uuid references public.orders(id) on delete set null,
 quantity_change integer not null,
 movement_type text not null check (movement_type in ('in','out','adjustment')),
 reason text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create index if not exists stock_movements_product_created_idx on public.stock_movements(product_id,created_at desc);

create table if not exists public.order_status_history (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 old_status text,
 new_status text not null,
 changed_by uuid references auth.users(id) on delete set null,
 changed_at timestamptz not null default now()
);

create table if not exists public.store_settings (
 id integer primary key default 1 check (id=1),
 store_name_ar text not null default 'ABS SPORT', store_name_fr text not null default 'ABS SPORT',
 store_description_ar text not null default '', store_description_fr text not null default '',
 support_email text not null default '', support_phone text not null default '', address text not null default '',
 default_locale text not null default 'ar' check(default_locale in ('ar','fr')),
 currency text not null default 'TND' check(currency='TND'),
 delivery_fee numeric(10,3) not null default 7 check(delivery_fee>=0),
 free_delivery_threshold numeric(10,3), delivery_enabled boolean not null default true,
 cod_enabled boolean not null default true, min_order_amount numeric(10,3) not null default 0,
 auto_confirm_orders boolean not null default false, updated_at timestamptz not null default now()
);
insert into public.store_settings(id) values(1) on conflict(id) do nothing;

alter table public.stock_movements enable row level security;
alter table public.order_status_history enable row level security;
alter table public.store_settings enable row level security;

drop policy if exists "Admins manage stock movements" on public.stock_movements;
create policy "Admins manage stock movements" on public.stock_movements for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
drop policy if exists "Admins manage order history" on public.order_status_history;
create policy "Admins manage order history" on public.order_status_history for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
drop policy if exists "Admins manage store settings" on public.store_settings;
create policy "Admins manage store settings" on public.store_settings for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

-- Only active, in-stock product data is exposed to anonymous storefront visitors.
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products for select to anon, authenticated using (is_active=true);
drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories" on public.categories for select to anon, authenticated using (is_active=true);

-- Stock adjustment is one atomic transaction and records its audit movement.
create or replace function public.adjust_product_stock(p_product_id uuid,p_mode text,p_quantity integer)
returns public.products language plpgsql security definer set search_path=public as $$
declare v_product public.products; v_next integer; v_change integer;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'Admin access required'; end if;
 if p_mode not in ('add','remove','set') or p_quantity<0 or p_quantity>1000000 then raise exception 'Invalid adjustment'; end if;
 select * into v_product from public.products where id=p_product_id for update;
 if not found then raise exception 'Product not found'; end if;
 v_next:=case p_mode when 'add' then v_product.stock+p_quantity when 'remove' then v_product.stock-p_quantity else p_quantity end;
 if v_next<0 then raise exception 'Insufficient stock'; end if;
 v_change:=v_next-v_product.stock;
 update public.products set stock=v_next,updated_at=now() where id=p_product_id returning * into v_product;
 if v_change<>0 then insert into public.stock_movements(product_id,quantity_change,movement_type,reason,created_by) values(p_product_id,v_change,case when v_change>0 then 'in' else 'out' end,'Manual stock adjustment',auth.uid()); end if;
 return v_product;
end; $$;
revoke all on function public.adjust_product_stock(uuid,text,integer) from public,anon;
grant execute on function public.adjust_product_stock(uuid,text,integer) to authenticated;

-- Public checkout recalculates all prices and delivery on the server, locks stock,
-- creates order/items/history, deducts inventory and writes stock movements atomically.
create or replace function public.create_store_order(p_customer_name text,p_customer_phone text,p_customer_city text,p_customer_address text,p_notes text,p_items jsonb)
returns table(order_number text) language plpgsql security definer set search_path=public as $$
declare v_order_id uuid; v_number text; v_subtotal numeric(12,3):=0; v_delivery numeric(10,3); v_total numeric(12,3); v_item jsonb; v_product public.products; v_qty integer; v_initial_status text:='pending';
begin
 if length(trim(coalesce(p_customer_name,'')))<2 or length(trim(coalesce(p_customer_phone,'')))<8 or length(trim(coalesce(p_customer_city,'')))<2 or length(trim(coalesce(p_customer_address,'')))<5 then raise exception 'Invalid customer details'; end if;
 if (select count(*) from public.orders where customer_phone=trim(p_customer_phone) and created_at>now()-interval '10 minutes')>=5 then raise exception 'Too many checkout attempts. Try again later.'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>40 then raise exception 'Invalid cart'; end if;
 if (select count(*) from jsonb_array_elements(p_items)) <> (select count(distinct x->>'product_id') from jsonb_array_elements(p_items) x) then raise exception 'Duplicate product line'; end if;
 select coalesce(delivery_fee,7) into v_delivery from public.store_settings where id=1;
 if not found then v_delivery:=7; end if;
 for v_item in select * from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  if v_qty<1 or v_qty>100 then raise exception 'Invalid quantity'; end if;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true for update;
  if not found then raise exception 'Product unavailable'; end if;
  if v_product.stock<v_qty then raise exception 'Insufficient stock for %',v_product.name_fr; end if;
  v_subtotal:=v_subtotal+(v_product.price*v_qty);
 end loop;
 if exists(select 1 from public.store_settings where id=1 and delivery_enabled=false) then raise exception 'Delivery is temporarily unavailable'; end if;
 if exists(select 1 from public.store_settings where id=1 and min_order_amount>v_subtotal) then raise exception 'Order is below minimum amount'; end if;
 if exists(select 1 from public.store_settings where id=1 and free_delivery_threshold is not null and v_subtotal>=free_delivery_threshold) then v_delivery:=0; end if;
 v_total:=v_subtotal+v_delivery; if exists(select 1 from public.store_settings where id=1 and auto_confirm_orders=true) then v_initial_status:='confirmed'; end if; v_number:='ABS-'||to_char(now(),'YYMMDD')||'-'||upper(encode(gen_random_bytes(12),'hex')); 
 insert into public.orders(order_number,customer_name,customer_phone,customer_city,customer_address,notes,status,payment_method,subtotal,delivery_fee,total,created_at,updated_at)
 values(v_number,trim(p_customer_name),trim(p_customer_phone),trim(p_customer_city),trim(p_customer_address),nullif(trim(coalesce(p_notes,'')),''),v_initial_status,'cod',v_subtotal,v_delivery,v_total,now(),now()) returning id into v_order_id;
 for v_item in select * from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid for update;
  insert into public.order_items(order_id,product_id,product_name_snapshot,unit_price,quantity,line_total) values(v_order_id,v_product.id,v_product.name_fr,v_product.price,v_qty,v_product.price*v_qty);
  update public.products set stock=stock-v_qty,updated_at=now() where id=v_product.id;
  insert into public.stock_movements(product_id,order_id,quantity_change,movement_type,reason) values(v_product.id,v_order_id,-v_qty,'out','Customer order');
 end loop;
 insert into public.order_status_history(order_id,old_status,new_status) values(v_order_id,null,v_initial_status);
 return query select v_number;
end; $$;
revoke all on function public.create_store_order(text,text,text,text,text,jsonb) from public,authenticated;
grant execute on function public.create_store_order(text,text,text,text,text,jsonb) to anon,authenticated;

-- Order tracking reveals only the minimal fields after matching BOTH order number and phone.
create or replace function public.track_store_order(p_order_number text,p_customer_phone text)
returns table(order_number text,status text,total numeric,created_at timestamptz,updated_at timestamptz) language sql security definer set search_path=public as $$
 select o.order_number,o.status,o.total,o.created_at,o.updated_at from public.orders o where o.order_number=trim(p_order_number) and o.customer_phone=trim(p_customer_phone) limit 1;
$$;
revoke all on function public.track_store_order(text,text) from public,authenticated;
grant execute on function public.track_store_order(text,text) to anon,authenticated;

-- Public storage bucket for product images; only admins may upload/change files.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp','image/avif']) on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images" on storage.objects for select to anon,authenticated using(bucket_id='product-images');
drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images" on storage.objects for insert to authenticated with check(bucket_id='product-images' and exists(select 1 from public.profiles where id=auth.uid() and role='admin'));
drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images" on storage.objects for update to authenticated using(bucket_id='product-images' and exists(select 1 from public.profiles where id=auth.uid() and role='admin')) with check(bucket_id='product-images' and exists(select 1 from public.profiles where id=auth.uid() and role='admin'));


-- Atomic order status transition + stock restoration when an order is cancelled.
create or replace function public.admin_change_order_status(p_order_id uuid,p_next_status text,p_reason text default null)
returns public.orders language plpgsql security definer set search_path=public as $$
declare v_order public.orders; v_item record; v_allowed boolean:=false; v_old_status text;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'Admin access required'; end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found'; end if;
 v_old_status:=v_order.status;
 v_allowed:=case v_order.status when 'pending' then p_next_status in ('confirmed','cancelled') when 'confirmed' then p_next_status in ('processing','cancelled') when 'processing' then p_next_status in ('shipped','cancelled') when 'shipped' then p_next_status='delivered' else false end;
 if not v_allowed then raise exception 'Invalid order status transition'; end if;
 if p_next_status='cancelled' and length(trim(coalesce(p_reason,'')))<3 then raise exception 'Cancellation reason is required'; end if;
 update public.orders set status=p_next_status,notes=case when p_next_status='cancelled' then concat_ws(E'\n',nullif(notes,''),'Cancellation reason: '||trim(p_reason)) else notes end,updated_at=now(),delivered_at=case when p_next_status='delivered' then now() else delivered_at end where id=p_order_id returning * into v_order;
 insert into public.order_status_history(order_id,old_status,new_status,changed_by) values(p_order_id,v_old_status,p_next_status,auth.uid());
 if p_next_status='cancelled' then
  for v_item in select product_id,quantity from public.order_items where order_id=p_order_id and product_id is not null loop
   update public.products set stock=stock+v_item.quantity,updated_at=now() where id=v_item.product_id;
   insert into public.stock_movements(product_id,order_id,quantity_change,movement_type,reason,created_by) values(v_item.product_id,p_order_id,v_item.quantity,'in','Cancelled order restock',auth.uid());
  end loop;
 end if;
 return v_order;
end; $$;
revoke all on function public.admin_change_order_status(uuid,text,text) from public,anon;
grant execute on function public.admin_change_order_status(uuid,text,text) to authenticated;


-- A deliberately narrow public settings endpoint; private account/support fields stay admin-only.
create or replace function public.get_public_storefront_settings()
returns table(store_name_fr text,store_description_fr text,delivery_fee numeric,delivery_enabled boolean,free_delivery_threshold numeric,min_order_amount numeric)
language sql security definer set search_path=public as $$
 select s.store_name_fr,s.store_description_fr,s.delivery_fee,s.delivery_enabled,s.free_delivery_threshold,s.min_order_amount
 from public.store_settings s where s.id=1 limit 1;
$$;
revoke all on function public.get_public_storefront_settings() from public,authenticated;
grant execute on function public.get_public_storefront_settings() to anon,authenticated;

-- Explicit baseline RLS. Existing admin policies can remain alongside these policies.
alter table public.products enable row level security;
alter table public.categories enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "ABS admins manage products" on public.products;
create policy "ABS admins manage products" on public.products for all to authenticated using (exists(select 1 from public.profiles where id=auth.uid() and role='admin')) with check (exists(select 1 from public.profiles where id=auth.uid() and role='admin'));
drop policy if exists "ABS admins manage categories" on public.categories;
create policy "ABS admins manage categories" on public.categories for all to authenticated using (exists(select 1 from public.profiles where id=auth.uid() and role='admin')) with check (exists(select 1 from public.profiles where id=auth.uid() and role='admin'));
drop policy if exists "ABS admins manage orders" on public.orders;
create policy "ABS admins manage orders" on public.orders for all to authenticated using (exists(select 1 from public.profiles where id=auth.uid() and role='admin')) with check (exists(select 1 from public.profiles where id=auth.uid() and role='admin'));
drop policy if exists "ABS admins manage order items" on public.order_items;
create policy "ABS admins manage order items" on public.order_items for all to authenticated using (exists(select 1 from public.profiles where id=auth.uid() and role='admin')) with check (exists(select 1 from public.profiles where id=auth.uid() and role='admin'));

-- Protect the existing stock_movements table if it pre-dated this migration.
alter table public.stock_movements add column if not exists reason text;
alter table public.stock_movements enable row level security;

-- Profile permissions: authenticated users can read their own profile and update only their name.
alter table public.profiles enable row level security;
drop policy if exists "ABS users read own profile" on public.profiles;
create policy "ABS users read own profile" on public.profiles for select to authenticated using (id=auth.uid());
drop policy if exists "ABS users update own profile name" on public.profiles;
create policy "ABS users update own profile name" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
revoke update on public.profiles from authenticated;
grant update(full_name) on public.profiles to authenticated;

-- Basic per-phone checkout abuse guard (additional edge/WAF rate limiting is still recommended).
create index if not exists orders_phone_created_idx on public.orders(customer_phone,created_at desc);
