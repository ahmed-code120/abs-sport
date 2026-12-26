import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";
import TrackForm from "@/components/store/TrackForm";

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900">
      <StoreHeader />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-5 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-700">
          Informations de commande
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">
          Suivre ma commande
        </h1>
        <p className="mt-3 text-sm text-zinc-500">
          Saisissez votre référence de commande et le numéro de téléphone utilisé
          lors de l’achat.
        </p>
        <div className="mt-7 sm:mt-8">
          <TrackForm initialOrder={params.order || ""} />
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
