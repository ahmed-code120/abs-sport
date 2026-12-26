import Link from "next/link";
import { CheckCircle2, PackageCheck } from "lucide-react";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";
import OrderSuccessCleanup from "@/components/store/OrderSuccessCleanup";
import { getTranslations } from "next-intl/server";

export default async function OrderSuccess({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const params = await searchParams;
  const t = await getTranslations("store.success");

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900">
      <StoreHeader />
      <OrderSuccessCleanup />
      <main className="mx-auto max-w-xl px-4 py-14 text-center sm:px-5 sm:py-20">
        <CheckCircle2 className="mx-auto text-green-600" size={60} />
        <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-orange-700">
          {t("received")}
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">{t("thanks")}</h1>
        <p className="mt-3 text-zinc-500">
          {t("saved")}
        </p>
        <div className="mt-7 rounded-2xl border border-zinc-200 bg-white p-5 sm:mt-8 sm:p-6">
          <p className="text-xs text-zinc-500">{t("reference")}</p>
          <p className="mt-2 break-all text-xl font-black sm:text-2xl">
            {params.order || "—"}
          </p>
        </div>
        <Link
          href={`/track?order=${encodeURIComponent(params.order || "")}`}
          className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-4 font-black text-white"
        >
          <PackageCheck size={18} />
          {t("track")}
        </Link>
        <p className="mt-4 text-xs text-zinc-400">
          {t("phoneNote")}
        </p>
      </main>
      <StoreFooter />
    </div>
  );
}
