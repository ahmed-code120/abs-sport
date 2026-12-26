"use server";

import { createClient } from "@/lib/supabase/server";

import type {
  StockAdjustmentInput,
  StockMovement,
} from "@/types/inventory";

export async function adjustStock(input: StockAdjustmentInput) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("You must be authenticated.");
  }

  if (
    !input.productId ||
    !["add", "remove", "set"].includes(input.mode) ||
    !Number.isSafeInteger(input.quantity) ||
    input.quantity < 0 ||
    input.quantity > 1000000 ||
    (input.mode !== "set" && input.quantity === 0)
  ) {
    throw new Error("Invalid stock adjustment data.");
  }

  const { data, error } = await supabase.rpc(
    "adjust_product_stock",
    {
      p_product_id: input.productId,
      p_mode: input.mode,
      p_quantity: input.quantity,
    }
  );

  if (error) {
    console.error("Stock adjustment failed:", error.code);
    throw new Error("Impossible de mettre à jour le stock.");
  }

  return data;
}

export async function getStockMovements(
  productId?: string
): Promise<StockMovement[]> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("You must be authenticated.");
  }

  let query = supabase
    .from("stock_movements")
    .select(`
      id,
      product_id,
      order_id,
      quantity_change,
      movement_type,
      created_by,
      created_at
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  if (productId) {
    query = query.eq("product_id", productId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Stock history query failed:", error.code);
    throw new Error("Impossible de charger l’historique du stock.");
  }

  return (data ?? []) as StockMovement[];
}