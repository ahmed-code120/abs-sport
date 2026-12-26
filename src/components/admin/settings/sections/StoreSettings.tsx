import type { StoreSettingsRecord } from "@/types/settings";
import { saveStoreSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";
import { getTranslations } from "next-intl/server";

interface Props {
  settings: StoreSettingsRecord;
}

export default async function StoreSettings({ settings }: Props) {
  const t = await getTranslations("admin.settings");
  return (
    <SettingsCard
      title={t("storeCardTitle")}
      description={t("storeCardDescription")}
    >
      <form action={saveStoreSettings} className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("storeNameArabic")} name="store_name_ar" defaultValue={settings.store_name_ar} />
          <Field label={t("storeNameFrench")} name="store_name_fr" defaultValue={settings.store_name_fr} />
          <Field label={t("supportEmail")} name="support_email" type="email" defaultValue={settings.support_email} />
          <Field label={t("supportPhone")} name="support_phone" defaultValue={settings.support_phone} />
        </div>

        <div>
          <label htmlFor="address" className="mb-2 block text-sm text-gray-300">
            {t("address")}
          </label>
          <input
            name="address"
            id="address"
            defaultValue={settings.address}
            maxLength={300}
            className="settings-input"
            placeholder={t("address")}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <TextArea
            label={t("descriptionArabic")}
            name="store_description_ar"
            defaultValue={settings.store_description_ar}
          />
          <TextArea
            label={t("descriptionFrench")}
            name="store_description_fr"
            defaultValue={settings.store_description_fr}
          />
        </div>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue: string;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm text-gray-300">{label}</label>
      <input
        name={name}
        id={name}
        type={type}
        defaultValue={defaultValue}
        className="settings-input"
        maxLength={name === "support_phone" ? 30 : 120}
      />
    </div>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm text-gray-300">{label}</label>
      <textarea
        name={name}
        id={name}
        defaultValue={defaultValue}
        rows={4}
        maxLength={1000}
        className="settings-input resize-y"
      />
    </div>
  );
}