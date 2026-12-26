"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Languages,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";
import type { SettingsSectionKey } from "@/types/settings";
import { useTranslations } from "next-intl";

const navigation: {
  id: SettingsSectionKey;
  icon: typeof Store;
}[] = [
  { id: "store", icon: Store },
  { id: "localization", icon: Languages },
  { id: "delivery", icon: Truck },
  { id: "payment", icon: Wallet },
  { id: "orders", icon: ShoppingBag },
  { id: "account", icon: UserRound },
];

export default function SettingsNavigation({
  activeSection,
}: {
  activeSection: SettingsSectionKey;
}) {
  const pathname = usePathname();
  const t = useTranslations("admin.settings");

  return (
    <nav
      aria-label={t("sections")}
      className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 sm:grid-cols-3 xl:grid-cols-6"
    >
      {navigation.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;

        return (
          <Link
            key={item.id}
            href={`${pathname}?section=${item.id}`}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-medium transition sm:px-3 sm:text-sm ${
              active
                ? "bg-orange-500 text-white shadow-lg shadow-orange-500/10"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{t(item.id)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
