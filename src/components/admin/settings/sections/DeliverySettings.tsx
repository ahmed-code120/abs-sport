import type { StoreSettingsRecord } from "@/types/settings";
import { saveDeliverySettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";
import { getTranslations } from "next-intl/server";

export default async function DeliverySettings({
  settings,
}: {
  settings: StoreSettingsRecord;
}) {
  const t = await getTranslations("admin.settings");
  return (
    <SettingsCard
      title={t("deliveryTitle")}
      description={t("deliveryDescription")}
    >
      <form action={saveDeliverySettings} className="space-y-6">
        <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
          <div>
            <p className="font-medium text-white">{t("enableDelivery")}</p>
            <p className="mt-1 text-xs text-gray-400">
              {t("deliveryEnabledDescription")}
            </p>
          </div>

          <input
            type="checkbox"
            name="delivery_enabled"
            defaultChecked={settings.delivery_enabled}
            className="settings-checkbox"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              {t("deliveryFee")}
            </label>
            <input
              type="number"
              name="delivery_fee"
              min="0"
              max="10000"
              step="0.001"
              defaultValue={settings.delivery_fee}
              required
              className="settings-input"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              {t("freeDeliveryThreshold")}
            </label>
            <input
              type="number"
              name="free_delivery_threshold"
              min="0"
              max="1000000"
              step="0.001"
              defaultValue={settings.free_delivery_threshold ?? ""}
              className="settings-input"
              placeholder={t("emptyDisables")}
            />
          </div>
        </div>

        <p className="text-xs text-gray-500">
          {t("freeDeliveryHint")}
        </p>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}