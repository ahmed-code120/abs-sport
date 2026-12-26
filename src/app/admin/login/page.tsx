import AdminLoginForm from "@/components/admin/AdminLoginForm";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { getTranslations } from "next-intl/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const t = await getTranslations("admin.login");
  const errors: Record<string, string> = {
    missing: t("missing"),
    invalid: t("invalid"),
    unauthorized: t("unauthorized"),
    security_unavailable: t("securityUnavailable"),
  };
  return (
    <main className="w-full bg-[#0b0b0b] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151515] p-8 shadow-2xl">
        <div className="mb-5 flex justify-end text-white">
          <LocaleSwitcher />
        </div>
        <div className="mb-8 text-center">

          <h1 className="text-5xl font-black tracking-tight text-white">
            ABS<span className="text-[#ff5722]">.</span>
          </h1>

          <p className="mt-2 text-sm tracking-[0.35em] text-[#ff5722]">
            SPORT
          </p>

          <div className="mt-8">
            <h2 className="text-xl font-semibold text-white">
              {t("title")}
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              {t("description")}
            </p>
          </div>
        </div>

        <AdminLoginForm initialError={errors[error ?? ""] ?? ""} />

        <p className="mt-8 text-center text-xs text-gray-500">
          ABS SPORT © {new Date().getFullYear()} — {t("connect")}
        </p>

      </div>
    </main>
  );
}