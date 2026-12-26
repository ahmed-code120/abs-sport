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
