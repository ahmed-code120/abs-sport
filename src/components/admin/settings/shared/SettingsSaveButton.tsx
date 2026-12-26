interface SettingsSaveButtonProps {
  label?: string;
}

export default function SettingsSaveButton({
  label = "Enregistrer les modifications",
}: SettingsSaveButtonProps) {
  return (
    <div className="flex justify-end border-t border-white/10 pt-5">
      <button
        type="submit"
        className="inline-flex items-center justify-center rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 focus:ring-offset-[#111111]"
      >
        {label}
      </button>
    </div>
  );
}