"use client";

import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCart, type CartProduct } from "@/components/store/cart/CartProvider";

export default function AddToCartButton({
  product,
}: {
  product: CartProduct;
}) {
  const t = useTranslations("store.products");
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <button
      disabled={product.stock < 1}
      onClick={() => {
        add(product);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1500);
      }}
      className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-orange-500 px-6 py-4 font-black text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {added ? <Check size={18} /> : <ShoppingBag size={18} />}
      {product.stock < 1
        ? t("unavailable")
        : added
          ? t("addedToCart")
          : t("addToCart")}
    </button>
  );
}
