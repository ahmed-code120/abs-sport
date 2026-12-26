import type { AccountSettingsData } from "@/types/settings";
import { saveAccountSettings } from "@/app/admin/dashboard/settings/actions";
import SettingsCard from "../shared/SettingsCard";
import SettingsSaveButton from "../shared/SettingsSaveButton";
import { getTranslations } from "next-intl/server";

export default async function AccountSettings({
  account,
}: {
  account: AccountSettingsData;
}) {
  const t = await getTranslations("admin.settings");
  return (
    <div className="space-y-6">
      <SettingsCard
        title={t("accountTitle")}
        description={t("accountDescription")}
      >
        <form action={saveAccountSettings} className="space-y-6">
          <div>
            <label htmlFor="full_name" className="mb-2 block text-sm text-gray-300">
              {t("fullName")}
            </label>

            <input
              type="text"
              name="full_name"
              id="full_name"
              defaultValue={account.full_name}
              required
              minLength={2}
              maxLength={120}
              className="settings-input"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-2 block text-sm text-gray-300">
              {t("email")}
            </label>

            <input
              type="email"
              id="email"
              value={account.email}
              readOnly
              className="settings-input cursor-not-allowed opacity-60"
            />

            <p className="mt-2 text-xs text-gray-500">
              {t("emailManaged")}
            </p>
          </div>

          <SettingsSaveButton label={t("saveProfile")} />
        </form>
      </SettingsCard>

      <SettingsCard
        title={t("changePassword")}
        description={t("passwordDescription")}
      >
        <form action={saveAccountSettings} className="space-y-6">
          <input
            type="hidden"
            name="full_name"
            value={account.full_name}
          />

          <div>
            <label htmlFor="new_password" className="mb-2 block text-sm text-gray-300">
              {t("newPassword")}
            </label>

            <input
              type="password"
              name="new_password"
              id="new_password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              className="settings-input"
              placeholder={t("passwordPlaceholder")}
            />
          </div>

          <p className="text-xs text-gray-500">
            {t("passwordHint")}
          </p>

          <SettingsSaveButton label={t("updatePassword")} />
        </form>
      </SettingsCard>
    </div>
  );
}