import type { StoreSettingsRecord } from "@/types/settings";
import { savePaymentSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";
import { Banknote, ShieldCheck } from "lucide-react";

export default function PaymentSettings({
  settings,
}: {
  settings: StoreSettingsRecord;
}) {
  return (
    <SettingsCard
      title="Modes de paiement"
      description="Gérez le mode de paiement proposé à vos clients."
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
                  Paiement à la livraison
                </h3>

                <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs text-green-400">
                  Actif
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-400">
                Les clients paient à la réception de leur commande.
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                <ShieldCheck className="h-4 w-4 text-green-500" />
                Seul le mode de paiement autorisé est activé.
              </div>
            </div>

            <input
              type="checkbox"
              name="cod_enabled"
              defaultChecked={settings.cod_enabled}
              className="settings-checkbox"
              aria-label="Activer le paiement à la livraison"
            />
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Le paiement à la livraison est requis par la configuration actuelle d’ABS SPORT.
        </p>

        <SettingsSaveButton />
      </form>
    </SettingsCard>
  );
}