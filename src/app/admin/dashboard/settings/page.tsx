import { Suspense } from "react";
import SettingsPageHeader from "@/components/admin/settings/SettingsPageHeader";
import SettingsNavigation from "@/components/admin/settings/SettingsNavigation";

import StoreSettings from "@/components/admin/settings/sections/StoreSettings";
import LocalizationSettings from "@/components/admin/settings/sections/LocalizationSettings";
import DeliverySettings from "@/components/admin/settings/sections/DeliverySettings";
import PaymentSettings from "@/components/admin/settings/sections/PaymentSettings";
import OrderSettings from "@/components/admin/settings/sections/OrderSettings";
import AccountSettings from "@/components/admin/settings/sections/AccountSettings";

import {
  getStoreSettings,
  getAccountSettings,
} from "./actions";

import type { SettingsSectionKey } from "@/types/settings";
import { getTranslations } from "next-intl/server";

interface PageProps {
  searchParams: Promise<{
    section?: string;
    saved?: string;
    error?: string;
  }>;
}

const validSections: SettingsSectionKey[] = [
  "store",
  "localization",
  "delivery",
  "payment",
  "orders",
  "account",
];

export default async function SettingsPage({ searchParams }: PageProps) {
  const t = await getTranslations("admin.settings");
  const params = await searchParams;

  const section = validSections.includes(
    params.section as SettingsSectionKey
  )
    ? (params.section as SettingsSectionKey)
    : "store";

  const [settings, account] = await Promise.all([
    getStoreSettings(),
    getAccountSettings(),
  ]);

  function renderSection() {
    switch (section) {
      case "localization":
        return <LocalizationSettings settings={settings} />;

      case "delivery":
        return <DeliverySettings settings={settings} />;

      case "payment":
        return <PaymentSettings settings={settings} />;

      case "orders":
        return <OrderSettings settings={settings} />;

      case "account":
        return <AccountSettings account={account} />;

      default:
        return <StoreSettings settings={settings} />;
    }
  }

  return (
    <div className="space-y-8">
      <SettingsPageHeader />

      <Suspense fallback={null}>
        <SettingsNavigation activeSection={section} />
      </Suspense>

      {params.saved === "1" && (
        <div
          role="status"
          className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400"
        >
          {t("saved")}
        </div>
      )}

      {params.error === "validation" && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {t("validationError")}
        </div>
      )}

      {params.error === "cod_required" && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {t("cashRequired")}
        </div>
      )}

      {renderSection()}
    </div>
  );
}