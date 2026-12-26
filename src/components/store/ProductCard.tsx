"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { useCart, type CartProduct } from "@/components/store/cart/CartProvider";

export default function ProductCard({ product }: { product: CartProduct }) {
  const { add } = useCart();

  return (
    <article className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:border-orange-200 hover:shadow-lg">
      <Link href={`/products/${product.id}`} className="block">
        <div className="relative aspect-[4/4.5] overflow-hidden bg-zinc-100">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name_fr}
              fill
              sizes="(max-width:768px) 50vw,25vw"
              unoptimized
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-4xl font-black text-zinc-300 sm:text-5xl">
              ABS
            </div>
          )}
        </div>
        <div className="p-3 sm:p-4">
          <h3 className="line-clamp-1 text-sm font-bold sm:text-base">
            {product.name_fr}
          </h3>
          <p className="mt-2 text-sm font-black text-orange-700">
            {Number(product.price).toFixed(3)} TND
          </p>
        </div>
      </Link>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <button
          onClick={() => add(product)}
          disabled={product.stock < 1}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#101923] py-3 text-[11px] font-bold text-white transition hover:bg-orange-600 disabled:opacity-40 sm:text-xs"
        >
          <ShoppingBag size={15} />
          Ajouter au panier
        </button>
      </div>
    </article>
  );
}
