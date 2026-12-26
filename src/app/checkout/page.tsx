import { createClient } from "@/lib/supabase/server";
import CheckoutForm from "@/components/store/CheckoutForm";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";

type StorefrontSettings = {
  delivery_fee: number;
  delivery_enabled: boolean;
  free_delivery_threshold: number | null;
  min_order_amount: number;
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: settingsResult } = await supabase
    .rpc("get_public_storefront_settings")
    .maybeSingle();
  const settings = settingsResult as StorefrontSettings | null;
  const fee = Number(settings?.delivery_fee ?? 7);

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900">
      <StoreHeader />
      <main className="mx-auto max-w-5xl px-4 py-9 sm:px-5 sm:py-12 md:px-8">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-700">
          Dernière étape
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">Finaliser ma commande</h1>
        {params.error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {params.error === "validation"
              ? "Vérifiez les informations de livraison saisies."
              : params.error === "rate_limited"
                ? "Trop de tentatives de commande. Attendez quelques minutes avant de réessayer."
                : params.error === "verification"
                  ? "La vérification de sécurité a échoué. Réessayez."
                  : params.error === "security_unavailable"
                    ? "La commande en ligne est temporairement indisponible. Réessayez plus tard."
              : "La commande n’a pas pu être créée. Vérifiez le panier et le stock, puis réessayez."}
          </p>
        )}
        {settings?.delivery_enabled === false ? (
          <p className="mt-8 rounded-xl bg-amber-50 p-5 text-amber-800">
            La livraison est temporairement indisponible. Veuillez réessayer plus tard.
          </p>
        ) : (
          <CheckoutForm
            deliveryFee={fee}
            freeDeliveryThreshold={settings?.free_delivery_threshold ?? null}
            minOrderAmount={Number(settings?.min_order_amount ?? 0)}
          />
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
