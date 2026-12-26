import type { StoreSettingsRecord } from "@/types/settings";
import { saveLocalizationSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";

export default function LocalizationSettings({
  settings,
}: {
  settings: StoreSettingsRecord;
}) {
  return (
    <SettingsCard
      title="Langue et localisation"
      description="Choisissez la langue par défaut et la devise de la boutique."
    >
      <form action={saveLocalizationSettings} className="space-y-6">
        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Langue par défaut de la boutique
          </label>
          <select
            name="default_locale"
            defaultValue={settings.default_locale}
            className="settings-input"
          >
            <option value="fr">Français</option>
            <option value="ar">Arabe</option>
          </select>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-white">Devise</p>
              <p className="mt-1 text-xs text-gray-400">Dinar tunisien</p>
            </div>
            <span className="rounded-lg bg-orange-500/10 px-4 py-2 font-semibold text-orange-500">
              TND
            </span>
          </div>
        </div>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}
