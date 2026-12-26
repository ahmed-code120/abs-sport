import type { StoreSettingsRecord } from "@/types/settings";
import { saveOrderSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";

export default function OrderSettings({
  settings,
}: {
  settings: StoreSettingsRecord;
}) {
  return (
    <SettingsCard
      title="Configuration des commandes"
      description="Définissez les conditions et le mode de confirmation des commandes."
    >
      <form action={saveOrderSettings} className="space-y-6">
        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Montant minimum de commande (TND)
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
            Saisissez zéro pour accepter les commandes de tout montant.
          </p>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
          <div>
            <p className="font-medium text-white">
              Confirmation automatique des commandes
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Confirmer automatiquement les nouvelles commandes.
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
          La confirmation automatique s’applique désormais aux nouvelles
          commandes.
        </p>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}