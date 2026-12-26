export type InventoryProduct = {
  id: string;
  name_fr: string;
  name_ar: string | null;
  sku: string;
  price: number;
  stock: number;
  low_stock_threshold: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
};

export type StockMovementType =
  | "initial_stock"
  | "purchase"
  | "sale"
  | "order_cancelled"
  | "adjustment";

export type StockAdjustmentMode = "add" | "remove" | "set";

export type StockMovement = {
  id: string;
  product_id: string | null;
  order_id: string | null;
  quantity_change: number;
  movement_type: StockMovementType;
  created_by: string | null;
  created_at: string;
};

export type StockAdjustmentInput = {
  productId: string;
  mode: StockAdjustmentMode;
  quantity: number;
};

export type InventoryStats = {
  totalProducts: number;
  totalUnits: number;
  lowStockProducts: number;
  outOfStockProducts: number;
};

export type InventoryFilter =
  | "all"
  | "in_stock"
  | "low_stock"
  | "out_of_stock";