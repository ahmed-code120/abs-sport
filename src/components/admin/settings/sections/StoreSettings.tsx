import type { StoreSettingsRecord } from "@/types/settings";
import { saveStoreSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";

interface Props {
  settings: StoreSettingsRecord;
}

export default function StoreSettings({ settings }: Props) {
  return (
    <SettingsCard
      title="Informations de la boutique"
      description="Gérez l’identité et les coordonnées de votre boutique."
    >
      <form action={saveStoreSettings} className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nom de la boutique (arabe)" name="store_name_ar" defaultValue={settings.store_name_ar} />
          <Field label="Nom de la boutique (français)" name="store_name_fr" defaultValue={settings.store_name_fr} />
          <Field label="E-mail d’assistance" name="support_email" type="email" defaultValue={settings.support_email} />
          <Field label="Téléphone d’assistance" name="support_phone" defaultValue={settings.support_phone} />
        </div>

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Adresse de la boutique
          </label>
          <input
            name="address"
            defaultValue={settings.address}
            maxLength={300}
            className="settings-input"
            placeholder="Adresse de la boutique"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <TextArea
            label="Description (arabe)"
            name="store_description_ar"
            defaultValue={settings.store_description_ar}
          />
          <TextArea
            label="Description (français)"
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
      <label className="mb-2 block text-sm text-gray-300">{label}</label>
      <input
        name={name}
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
      <label className="mb-2 block text-sm text-gray-300">{label}</label>
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={4}
        maxLength={1000}
        className="settings-input resize-y"
      />
    </div>
  );
}