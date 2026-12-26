"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useCart } from "@/components/store/cart/CartProvider";
import { calculateCheckoutPreview } from "@/lib/checkout-preview";
import { TUNISIAN_GOVERNORATES } from "@/lib/tunisian-governorates";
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
  const locale = useLocale();
  const t = useTranslations("store.checkout");
  const cartText = useTranslations("store.cart");
  const formatMoney = (value: number) =>
    `${value.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;
  const { items, subtotal } = useCart();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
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

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setSubmissionError("");

    try {
      const payload = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        error?: string;
        redirectUrl?: string;
      };

      if (response.status === 429) {
        const retryAfter = response.headers.get("Retry-After");
        setSubmissionError(
          t("tooMany", { seconds: retryAfter ?? "quelques" }),
        );
        return;
      }

      if (!response.ok) {
        setSubmissionError(
          result.error === "verification"
            ? t("verification")
            : result.error === "security_unavailable"
              ? t("securityUnavailable")
              : result.error === "service_unavailable"
                ? t("serviceUnavailable")
                : result.error === "validation" || result.error === "invalid_cart"
                  ? t("checkDetails")
                  : t("failed"),
        );
        return;
      }

      if (!result.redirectUrl) {
        setSubmissionError(t("confirmUnavailable"));
        return;
      }
      window.location.assign(result.redirectUrl);
    } catch {
      setSubmissionError(t("serviceUnavailable"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!items.length) {
    return (
      <div className="mt-8 rounded-2xl bg-white p-8 text-center">
        <p>{t("emptyCart")}</p>
        <Link href="/products" className="mt-2 inline-block font-bold text-orange-700">
          {cartText("discover")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-7 grid gap-5 sm:mt-8 sm:gap-8 lg:grid-cols-[1fr_340px]">
      <form
        onSubmit={submitOrder}
        className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6"
      >
        <input type="hidden" name="cart" value={cart} />
        <input type="hidden" name="turnstile_token" value={turnstileToken} />
        <div>
          <h2 className="text-xl font-black">{t("deliveryInfo")}</h2>
          <p className="mt-1 text-sm text-zinc-500">
            {t("deliveryHint")}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">
            {t("fullName")}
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
            {t("phone")}
            <input
              name="customer_phone"
              required
              minLength={8}
              maxLength={24}
              autoComplete="tel"
              className={fieldClass}
            />
          </label>
          <label
            htmlFor="customer_governorate"
            className="text-sm font-bold sm:col-span-2"
          >
            {t("governorate")}
            <select
              id="customer_governorate"
              name="customer_governorate"
              required
              defaultValue=""
              autoComplete="address-level1"
              className={fieldClass}
            >
              <option value="" disabled>
                {t("selectGovernorate")}
              </option>
              {TUNISIAN_GOVERNORATES.map(({ id, fr, ar }) => (
                <option key={id} value={id}>
                  {locale === "ar" ? ar : fr}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-bold sm:col-span-2">
            {t("address")}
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
            {t("note")}{" "}
            <span className="font-normal text-zinc-400">{t("optional")}</span>
            <textarea
              name="notes"
              maxLength={500}
              rows={2}
              className={fieldClass}
            />
          </label>
        </div>
        <TurnstileField onToken={setTurnstileToken} />
        {submissionError && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {submissionError}
          </p>
        )}
        {verificationRequired && !turnstileSiteKey && (
          <p role="alert" className="text-sm text-red-600">
            {t("securityNotConfigured")}
          </p>
        )}
        {turnstileSiteKey && !turnstileToken && (
          <p className="text-sm text-zinc-500">
            {t("verifyToContinue")}
          </p>
        )}
        <button
          disabled={subtotal < minOrderAmount || !verificationReady || submitting}
          className="min-h-12 w-full rounded-xl bg-orange-500 py-4 font-black text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? t("processing") : t("confirm")}
        </button>
        {subtotal < minOrderAmount && (
          <p className="text-sm text-red-500">
            {t("minimum", { amount: minOrderAmount.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 }) })}
          </p>
        )}
        <p className="text-center text-xs text-zinc-400">
          {t("secure")}
        </p>
      </form>

      <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-black">{cartText("summary")}</h2>
        {items.map(({ product, quantity }) => (
          <div
            key={product.id}
            className="mt-4 flex justify-between gap-3 text-sm"
          >
            <span className="min-w-0 text-zinc-600">
              {(locale === "ar" ? product.name_ar || product.name_fr : product.name_fr)} × {quantity.toLocaleString(locale)}
            </span>
            <b className="shrink-0">
              {formatMoney(product.price * quantity)}
            </b>
          </div>
        ))}
        <div className="mt-5 flex justify-between text-sm">
          <span className="text-zinc-500">{cartText("subtotal")}</span>
          <b>{formatMoney(checkoutPreview.subtotal)}</b>
        </div>
        <div className="mt-3 flex justify-between text-sm">
          <span className="text-zinc-500">{cartText("delivery")}</span>
          <b>{formatMoney(checkoutPreview.delivery)}</b>
        </div>
        <div className="my-5 border-t" />
        <div className="flex justify-between text-lg font-black">
          <span>{t("total")}</span>
          <span>{formatMoney(checkoutPreview.total)}</span>
        </div>
        {freeDeliveryThreshold !== null && (
          <p className="mt-3 text-xs text-zinc-400">
            {t("freeDelivery", { amount: freeDeliveryThreshold.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 }) })}
          </p>
        )}
      </aside>
    </div>
  );
}
