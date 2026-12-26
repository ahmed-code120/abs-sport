"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export default function LocaleSwitcher({
  id = "locale-switcher",
  className = "",
  compact = false,
}: {
  id?: string;
  className?: string;
  compact?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  async function changeLocale(nextLocale: "ar" | "fr") {
    setError("");

    try {
      const response = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextLocale }),
      });

      if (!response.ok) {
        throw new Error(`Locale preference request failed (${response.status}).`);
      }

      document.documentElement.lang = nextLocale;
      document.documentElement.dir = nextLocale === "ar" ? "rtl" : "ltr";
      startTransition(() => router.refresh());
    } catch (cause) {
      console.error("Could not save locale preference.", cause);
      setError(t("saveLanguageError"));
    }
  }

  return (
    <div
      className={`flex flex-col items-start gap-1 ${compact ? "md:items-center" : ""} ${className}`}
      title={compact ? t("language") : undefined}
    >
      <label className="sr-only" htmlFor={id}>
        {t("language")}
      </label>
      <select
        id={id}
        value={locale}
        disabled={pending}
        onChange={(event) => {
          const value = event.target.value;
          if (value === "ar" || value === "fr") void changeLocale(value);
        }}
        className={`min-h-10 rounded-lg border border-current/20 bg-transparent px-2 text-sm font-semibold disabled:opacity-60 ${
          compact ? "w-12 px-1 text-center text-xs md:w-12" : ""
        }`}
      >
        <option value="fr">{compact ? "FR" : t("french")}</option>
        <option value="ar">{compact ? "ع" : t("arabic")}</option>
      </select>
      {error && (
        <span role="alert" className="max-w-40 text-xs text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}
