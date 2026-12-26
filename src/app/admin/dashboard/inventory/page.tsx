import { createClient } from "@/lib/supabase/server";

import InventoryOverview from "@/components/admin/inventory/InventoryOverview";
import InventoryTable from "@/components/admin/inventory/InventoryTable";

import type { InventoryProduct } from "@/types/inventory";

export default async function InventoryPage() {
  const supabase = await createClient();

  const {
    data: products,
    error,
  } = await supabase
    .from("products")
    .select(`
      id,
      name_fr,
      name_ar,
      sku,
      price,
      stock,
      low_stock_threshold,
      image_url,
      is_active,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5">
        <h2 className="font-bold text-red-400">
          Failed to load inventory
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          {error.message}
        </p>
      </div>
    );
  }

  const inventory = (products ?? []) as InventoryProduct[];

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-7">

      <InventoryOverview products={inventory} />

      <InventoryTable products={inventory} />

    </div>
  );
}