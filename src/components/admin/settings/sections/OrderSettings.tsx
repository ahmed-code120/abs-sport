import type { StoreSettingsRecord } from "@/types/settings";
import { saveOrderSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";
import { getTranslations } from "next-intl/server";

export default async function OrderSettings({
  settings,
}: {
  settings: StoreSettingsRecord;
}) {
  const t = await getTranslations("admin.settings");
  return (
    <SettingsCard
      title={t("orderSettingsTitle")}
      description={t("orderSettingsDescription")}
    >
      <form action={saveOrderSettings} className="space-y-6">
        <div>
          <label className="mb-2 block text-sm text-gray-300">
            {t("minimumOrder")}
          </label>

          <input
            type="number"
            name="min_order_amount"
            min="0"
            max="1000000"
            step="0.001"
            defaultValue={settings.min_order_amount}
            required
            className="settings-input"
          />

          <p className="mt-2 text-xs text-gray-500">
            {t("zeroMinimumHint")}
          </p>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
          <div>
            <p className="font-medium text-white">
              {t("autoConfirm")}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              {t("autoConfirmDescription")}
            </p>
          </div>

          <input
            type="checkbox"
            name="auto_confirm_orders"
            defaultChecked={settings.auto_confirm_orders}
            className="settings-checkbox"
          />
        </label>

        <p className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4 text-xs leading-6 text-gray-400">
          {t("autoConfirmNote")}
        </p>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}