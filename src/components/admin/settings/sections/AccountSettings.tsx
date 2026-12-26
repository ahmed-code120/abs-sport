import type { AccountSettingsData } from "@/types/settings";
import { saveAccountSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";

export default function AccountSettings({
  account,
}: {
  account: AccountSettingsData;
}) {
  return (
    <div className="space-y-6">
      <SettingsCard
        title="Profil administrateur"
        description="Gérez les informations de votre compte administrateur."
      >
        <form action={saveAccountSettings} className="space-y-6">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Nom complet
            </label>

            <input
              type="text"
              name="full_name"
              defaultValue={account.full_name}
              required
              minLength={2}
              maxLength={120}
              className="settings-input"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Adresse e-mail
            </label>

            <input
              type="email"
              value={account.email}
              readOnly
              className="settings-input cursor-not-allowed opacity-60"
            />

            <p className="mt-2 text-xs text-gray-500">
              L’adresse e-mail est gérée par l’authentification Supabase.
            </p>
          </div>

          <SettingsSaveButton label="Enregistrer le profil" />
        </form>
      </SettingsCard>

      <SettingsCard
        title="Modifier le mot de passe"
        description="Choisissez un mot de passe robuste pour votre compte."
      >
        <form action={saveAccountSettings} className="space-y-6">
          <input
            type="hidden"
            name="full_name"
            value={account.full_name}
          />

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Nouveau mot de passe
            </label>

            <input
              type="password"
              name="new_password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              className="settings-input"
              placeholder="Saisissez un nouveau mot de passe"
            />
          </div>

          <p className="text-xs text-gray-500">
            Le mot de passe doit contenir au moins 8 caractères. Laissez ce champ vide pour le conserver.
          </p>

          <SettingsSaveButton label="Modifier le mot de passe" />
        </form>
      </SettingsCard>
    </div>
  );
}