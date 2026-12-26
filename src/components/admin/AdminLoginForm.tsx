"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

export default function AdminLoginForm({
  initialError,
}: {
  initialError: string;
}) {
  const t = useTranslations("admin.login");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });

      if (response.status === 429) {
        setError(
          t("tooMany", { seconds: response.headers.get("Retry-After") ?? "quelques" }),
        );
        return;
      }

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(
          result.error === "unauthorized"
            ? t("unauthorized")
            : result.error === "security_unavailable"
              ? t("securityUnavailable")
              : result.error === "validation"
                ? t("missing")
                : t("invalid"),
        );
        return;
      }

      window.location.assign("/admin/dashboard");
    } catch {
      setError(t("connectionUnavailable"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        >
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm text-gray-300">
            {t("email")}
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              placeholder="admin@example.com"
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#202020] px-4 py-3 text-white outline-none transition focus:border-[#ff5722]"
            />
          </label>
        </div>

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            {t("password")}
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder={t("passwordPlaceholder")}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#202020] px-4 py-3 text-white outline-none transition focus:border-[#ff5722]"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-[#ff5722] py-3 font-semibold text-white transition hover:bg-[#e64a19] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? t("connecting") : t("connect")}
        </button>
      </form>
    </>
  );
}
