import Link from "next/link";
import { useTranslations } from "next-intl";

export default function StoreFooter() {
  const t = useTranslations("store.footer");
  const nav = useTranslations("store.nav");
  const cart = useTranslations("store.cart");
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#101923] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:gap-10 sm:py-12 md:grid-cols-3 md:px-8">
        <div>
          <p className="text-2xl font-black">
            ABS <span className="text-orange-500">SPORT</span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-zinc-400">
            {t("description")}
          </p>
        </div>
        <div>
          <h3 className="font-bold">{t("discover")}</h3>
          <div className="mt-4 flex flex-col gap-3 text-sm text-zinc-400">
            <Link href="/products" className="hover:text-orange-400">
              {nav("shop")}
            </Link>
            <Link href="/cart" className="hover:text-orange-400">
              {cart("title")}
            </Link>
            <Link href="/track" className="hover:text-orange-400">
              {nav("tracking")}
            </Link>
          </div>
        </div>
        <div>
          <h3 className="font-bold">{t("help")}</h3>
          <p className="mt-4 text-sm leading-6 text-zinc-400">
            {t("contact")}
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-zinc-500">
        © {year} ABS SPORT. {t("rights")}
      </div>
    </footer>
  );
}
