import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  const messages: Record<string, string> = {
    missing: "Saisissez votre adresse e-mail et votre mot de passe.",
    invalid: "Adresse e-mail ou mot de passe incorrect.",
    unauthorized: "Vous n’êtes pas autorisé à accéder à ce tableau de bord.",
    rate_limited: "Trop de tentatives. Réessayez plus tard.",
    security_unavailable: "Le service de sécurité est temporairement indisponible.",
  };

  return (
    <main className="w-full bg-[#0b0b0b] flex items-center justify-center px-4">

      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151515] p-8 shadow-2xl">

        <div className="mb-8 text-center">

          <h1 className="text-5xl font-black tracking-tight text-white">
            ABS<span className="text-[#ff5722]">.</span>
          </h1>

          <p className="mt-2 text-sm tracking-[0.35em] text-[#ff5722]">
            SPORT
          </p>

          <div className="mt-8">
            <h2 className="text-xl font-semibold text-white">
              Administration
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Connectez-vous pour gérer votre boutique
            </p>
          </div>
        </div>

        {error && messages[error] && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {messages[error]}
          </div>
        )}

        <form action={login} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Adresse e-mail
            </label>

            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              placeholder="admin@example.com"
              className="w-full rounded-lg border border-white/10 bg-[#202020] px-4 py-3 text-white outline-none transition focus:border-[#ff5722]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Mot de passe
            </label>

            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Saisissez votre mot de passe"
              className="w-full rounded-lg border border-white/10 bg-[#202020] px-4 py-3 text-white outline-none transition focus:border-[#ff5722]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#ff5722] py-3 font-semibold text-white transition hover:bg-[#e64a19]"
          >
            Se connecter
          </button>

        </form>

        <p className="mt-8 text-center text-xs text-gray-500">
          ABS SPORT © {new Date().getFullYear()} — Administration
        </p>

      </div>
    </main>
  );
}