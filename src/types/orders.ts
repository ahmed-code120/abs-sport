/* =========================================================
   ABS SPORT - ORDERS TYPES
   ========================================================= */

/**
 * Available order statuses.
 * Keep these values synchronized with Supabase constraints.
 */
export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * ABS SPORT currently supports Cash On Delivery only.
 */
export const PAYMENT_METHODS = ["cod"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/**
 * Main order database record.
 * Matches public.orders.
 */
export interface Order {
  id: string;
  order_number: string;

  customer_name: string;
  customer_phone: string;
  customer_governorate?: string | null;
  customer_city: string;
  customer_address: string;

  notes: string | null;

  status: OrderStatus;
  payment_method: PaymentMethod;

  subtotal: number;
  delivery_fee: number;
  total: number;

  created_at: string;
  updated_at: string;
}

/**
 * Order item database record.
 * Matches public.order_items.
 *
 * Product information is stored as a snapshot
 * to preserve historical order details.
 */
export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;

  product_name_snapshot: string;

  unit_price: number;
  quantity: number;
  line_total: number;
}

/**
 * Order status history database record.
 * Matches public.order_status_history.
 */
export interface OrderStatusHistory {
  id: string;
  order_id: string;

  old_status: OrderStatus | null;
  new_status: OrderStatus;

  changed_by: string | null;
  changed_at: string;
}

/**
 * Optional profile information associated
 * with a status history record.
 */
export interface OrderHistoryProfile {
  id: string;
  full_name: string | null;
}

/**
 * Status history with optional administrator information.
 */
export interface OrderStatusHistoryWithProfile
  extends OrderStatusHistory {
  profile?: OrderHistoryProfile | null;
}

/**
 * Complete order with its associated items.
 */
export interface OrderWithItems extends Order {
  items: OrderItem[];
}

/**
 * Complete order with items and status history.
 */
export interface OrderDetails extends Order {
  items: OrderItem[];
  status_history: OrderStatusHistoryWithProfile[];
}

/**
 * Order creation payload.
 */
export interface CreateOrderInput {
  customer_name: string;
  customer_phone: string;
  customer_city: string;
  customer_address: string;
  notes?: string | null;

  delivery_fee: number;

  items: CreateOrderItemInput[];
}

export interface CreateOrderItemInput {
  product_id: string;
  quantity: number;
}

/**
 * Update order status payload.
 */
export interface UpdateOrderStatusInput {
  order_id: string;
  status: OrderStatus;
}

/**
 * Order cancellation payload.
 */
export interface CancelOrderInput {
  order_id: string;
  reason: string;
}

/**
 * Orders table filters.
 */
export interface OrderFilters {
  search?: string;
  status?: OrderStatus | "all";
  date_from?: string;
  date_to?: string;
}

/**
 * Orders dashboard statistics.
 */
export interface OrdersStatistics {
  total_orders: number;
  pending_orders: number;
  confirmed_orders: number;
  processing_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  cancelled_orders: number;

  total_revenue: number;
  pending_revenue: number;
  average_order_value: number;
}

/**
 * Database insert types.
 * Defaults are handled by PostgreSQL.
 */
export type OrderInsert = Omit<
  Order,
  "id" | "created_at" | "updated_at"
> & {
  id?: string;
  created_at?: string;
  updated_at?: string;
};

export type OrderItemInsert = Omit<OrderItem, "id"> & {
  id?: string;
};

export type OrderStatusHistoryInsert = Omit<
  OrderStatusHistory,
  "id" | "changed_at"
> & {
  id?: string;
  changed_at?: string;
};

/**
 * Database update type.
 */
export type OrderUpdate = Partial<
  Pick<
    Order,
    | "customer_name"
    | "customer_phone"
    | "customer_city"
    | "customer_address"
    | "notes"
    | "status"
    | "delivery_fee"
    | "subtotal"
    | "total"
    | "updated_at"
  >
>;