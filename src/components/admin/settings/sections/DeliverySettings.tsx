import type { StoreSettingsRecord } from "@/types/settings";
import { saveDeliverySettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";

export default function DeliverySettings({
  settings,
}: {
  settings: StoreSettingsRecord;
}) {
  return (
    <SettingsCard
      title="Configuration de la livraison"
      description="Définissez les frais et les conditions de livraison gratuite."
    >
      <form action={saveDeliverySettings} className="space-y-6">
        <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
          <div>
            <p className="font-medium text-white">Activer la livraison</p>
            <p className="mt-1 text-xs text-gray-400">
              Permettre aux clients de recevoir leurs commandes.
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
              Frais de livraison (TND)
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
              Livraison gratuite à partir de (TND)
            </label>
            <input
              type="number"
              name="free_delivery_threshold"
              min="0"
              max="1000000"
              step="0.001"
              defaultValue={settings.free_delivery_threshold ?? ""}
              className="settings-input"
              placeholder="Laisser vide pour désactiver"
            />
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Laissez le seuil vide si vous ne proposez pas la livraison gratuite.
        </p>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}