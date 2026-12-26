"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/store/cart/CartProvider";
import { placeOrder } from "@/app/checkout/actions";
import { calculateCheckoutPreview } from "@/lib/checkout-preview";
import TurnstileField from "@/components/store/TurnstileField";

const fieldClass =
  "mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 font-normal outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10";

export default function CheckoutForm({
  deliveryFee,
  freeDeliveryThreshold,
  minOrderAmount,
}: {
  deliveryFee: number;
  freeDeliveryThreshold: number | null;
  minOrderAmount: number;
}) {
  const { items, subtotal } = useCart();
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const verificationRequired =
    Boolean(turnstileSiteKey) || process.env.NODE_ENV === "production";
  const verificationReady =
    !verificationRequired || Boolean(turnstileSiteKey && turnstileToken);
  const cart = JSON.stringify(
    items.map(({ product, quantity }) => ({
      product_id: product.id,
      quantity,
    })),
  );

  const checkoutPreview = calculateCheckoutPreview(
    subtotal,
    deliveryFee,
    freeDeliveryThreshold,
  );

  if (!items.length) {
    return (
      <div className="mt-8 rounded-2xl bg-white p-8 text-center">
        <p>Votre panier est vide.</p>
        <Link href="/products" className="mt-2 inline-block font-bold text-orange-700">
          Découvrir la boutique
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-7 grid gap-5 sm:mt-8 sm:gap-8 lg:grid-cols-[1fr_340px]">
      <form
        action={placeOrder}
        className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6"
      >
        <input type="hidden" name="cart" value={cart} />
        <input type="hidden" name="turnstile_token" value={turnstileToken} />
        <div>
          <h2 className="text-xl font-black">Informations de livraison</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Indiquez vos coordonnées et votre adresse de livraison.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">
            Nom complet
            <input
              name="customer_name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-bold">
            Numéro de téléphone
            <input
              name="customer_phone"
              required
              minLength={8}
              maxLength={24}
              autoComplete="tel"
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-bold sm:col-span-2">
            Ville / Gouvernorat
            <input
              name="customer_city"
              required
              maxLength={100}
              autoComplete="address-level2"
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-bold sm:col-span-2">
            Adresse complète
            <textarea
              name="customer_address"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              autoComplete="street-address"
              className={fieldClass}
            />
          </label>
          <label className="text-sm font-bold sm:col-span-2">
            Note complémentaire{" "}
            <span className="font-normal text-zinc-400">(facultatif)</span>
            <textarea
              name="notes"
              maxLength={500}
              rows={2}
              className={fieldClass}
            />
          </label>
        </div>
        <TurnstileField onToken={setTurnstileToken} />
        {verificationRequired && !turnstileSiteKey && (
          <p role="alert" className="text-sm text-red-600">
            La vérification de sécurité n’est pas configurée. La commande en ligne est temporairement indisponible.
          </p>
        )}
        {turnstileSiteKey && !turnstileToken && (
          <p className="text-sm text-zinc-500">
            Confirmez la vérification anti-robot pour continuer.
          </p>
        )}
        <button
          disabled={subtotal < minOrderAmount || !verificationReady}
          className="min-h-12 w-full rounded-xl bg-orange-500 py-4 font-black text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Confirmer la commande
        </button>
        {subtotal < minOrderAmount && (
          <p className="text-sm text-red-500">
            Montant minimum de commande : {minOrderAmount.toFixed(3)} TND.
          </p>
        )}
        <p className="text-center text-xs text-zinc-400">
          Vos informations sont traitées de manière sécurisée.
        </p>
      </form>

      <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-black">Récapitulatif</h2>
        {items.map(({ product, quantity }) => (
          <div
            key={product.id}
            className="mt-4 flex justify-between gap-3 text-sm"
          >
            <span className="min-w-0 text-zinc-600">
              {product.name_fr} × {quantity}
            </span>
            <b className="shrink-0">
              {(product.price * quantity).toFixed(3)} TND
            </b>
          </div>
        ))}
        <div className="mt-5 flex justify-between text-sm">
          <span className="text-zinc-500">Sous-total</span>
          <b>{checkoutPreview.subtotal.toFixed(3)} TND</b>
        </div>
        <div className="mt-3 flex justify-between text-sm">
          <span className="text-zinc-500">Livraison</span>
          <b>{checkoutPreview.delivery.toFixed(3)} TND</b>
        </div>
        <div className="my-5 border-t" />
        <div className="flex justify-between text-lg font-black">
          <span>Total</span>
          <span>{checkoutPreview.total.toFixed(3)} TND</span>
        </div>
        {freeDeliveryThreshold !== null && (
          <p className="mt-3 text-xs text-zinc-400">
            Livraison offerte dès {freeDeliveryThreshold.toFixed(3)} TND d’achats.
          </p>
        )}
      </aside>
    </div>
  );
}
