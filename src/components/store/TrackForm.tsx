"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PackageCheck, Search } from "lucide-react";
import type { TrackedOrder } from "@/types/tracked-order";

const fieldClass =
  "mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 font-normal outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10";

export default function TrackForm({ initialOrder }: { initialOrder: string }) {
  const locale = useLocale();
  const t = useTranslations("store.tracking");
  const [order, setOrder] = useState(initialOrder);
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order, phone }),
      });
      if (response.status === 429) {
        setError(
          t("tooMany", { seconds: response.headers.get("Retry-After") ?? "quelques" }),
        );
      } else if (!response.ok) {
        setError(t("unavailable"));
      } else {
        const { order: data } = (await response.json()) as {
          order: TrackedOrder | null;
        };
        if (!data) {
          setError(
            t("notFound"),
          );
        } else {
          setResult(data);
        }
      }
    } catch {
      setError(t("unavailable"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-bold">
          {t("reference")}
          <input
            required
            value={order}
            onChange={(event) => setOrder(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-bold">
          {t("phone")}
          <input
            required
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={fieldClass}
          />
        </label>
        <button
          disabled={busy}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#101923] py-4 font-black text-white transition hover:bg-orange-600 disabled:opacity-50"
        >
          <Search size={17} />
          {busy ? t("searching") : t("search")}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}
      {result && (
        <div className="mt-6 rounded-xl bg-zinc-50 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-green-700">
            <PackageCheck size={20} />
            <b>{t("found")}</b>
          </div>
          <p className="mt-3 text-xs text-zinc-500">{result.order_number}</p>
          <p className="mt-1 text-xl font-black capitalize">
            {t(result.status as "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled")}
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            {t("total", { amount: Number(result.total).toFixed(3) })}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {t("lastUpdate", {
              date: new Date(result.updated_at || result.created_at).toLocaleString(
                locale === "ar" ? "ar-TN" : "fr-TN",
              ),
            })}
          </p>
        </div>
      )}
    </div>
  );
}
