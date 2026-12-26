import type { StoreSettingsRecord } from "@/types/settings";
import { savePaymentSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";
import { Banknote, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";

export default async function PaymentSettings({
  settings,
}: {
  settings: StoreSettingsRecord;
}) {
  const t = await getTranslations("admin.settings");
  return (
    <SettingsCard
      title={t("paymentTitle")}
      description={t("paymentDescription")}
    >
      <form action={savePaymentSettings} className="space-y-6">
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-5">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-orange-500/10 p-3">
              <Banknote className="h-6 w-6 text-orange-500" />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-white">
                  {t("cashOnDelivery")}
                </h3>

                <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs text-green-400">
                  {t("active")}
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-400">
                {t("cashDescription")}
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                <ShieldCheck className="h-4 w-4 text-green-500" />
                {t("paymentAllowed")}
              </div>
            </div>

            <input
              type="checkbox"
              name="cod_enabled"
              defaultChecked={settings.cod_enabled}
              className="settings-checkbox"
              aria-label={t("enableCash")}
            />
          </div>
        </div>

        <p className="text-xs text-gray-500">
          {t("cashRequired")}
        </p>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}