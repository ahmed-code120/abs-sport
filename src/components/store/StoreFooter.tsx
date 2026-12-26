import Link from "next/link";

export default function StoreFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#101923] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:gap-10 sm:py-12 md:grid-cols-3 md:px-8">
        <div>
          <p className="text-2xl font-black">
            ABS <span className="text-orange-500">SPORT</span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-zinc-400">
            Des essentiels de sport pour accompagner chacun de vos mouvements.
          </p>
        </div>
        <div>
          <h3 className="font-bold">Découvrir</h3>
          <div className="mt-4 flex flex-col gap-3 text-sm text-zinc-400">
            <Link href="/products" className="hover:text-orange-400">
              La boutique
            </Link>
            <Link href="/cart" className="hover:text-orange-400">
              Mon panier
            </Link>
            <Link href="/track" className="hover:text-orange-400">
              Suivi de commande
            </Link>
          </div>
        </div>
        <div>
          <h3 className="font-bold">Besoin d’aide ?</h3>
          <p className="mt-4 text-sm leading-6 text-zinc-400">
            Pour toute question concernant une commande, contactez notre équipe.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-zinc-500">
        © {year} ABS SPORT. Tous droits réservés.
      </div>
    </footer>
  );
}
