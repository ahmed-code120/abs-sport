import { Settings } from "lucide-react";

export default function SettingsPageHeader() {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="mb-2 flex items-center gap-2">
          <Settings className="h-5 w-5 text-orange-500" />
          <span className="text-sm font-medium text-orange-500">
            ADMINISTRATION
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Paramètres
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Gérez les préférences et la configuration de votre boutique.
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111111] px-4 py-3">
        <p className="text-xs text-gray-500">Boutique</p>
        <p className="font-semibold text-white">ABS SPORT</p>
      </div>
    </div>
  );
}