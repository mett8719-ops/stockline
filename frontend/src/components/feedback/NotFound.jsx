import { ArrowLeft, Home, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { StocklineLogo } from "@/components/brand/StocklineLogo.jsx";
import { useAuth } from "@/core/hooks/useAuth.js";

function getHomePath(user) {
  if (!user) return "/";
  if (user.role === "super_admin") return "/platform/overview";
  const perms = user.permissions || [];
  if (perms.includes("dashboard")) return "/dashboard";
  if (perms.includes("pos")) return "/pos";
  if (perms.includes("stock")) return "/stock";
  if (perms.includes("products")) return "/products";
  return "/dashboard";
}

export default function NotFound() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const isPlatform = user?.role === "super_admin";
  const homePath = getHomePath(user);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 dark:bg-navy-900">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-brand-600/10 blur-3xl"
      />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_20px_50px_-20px_rgba(15,23,42,0.14)] dark:border-navy-700 dark:bg-navy-800">
        <div className="mb-6 flex justify-center">
          <StocklineLogo
            variant="vertical"
            theme={isPlatform ? "platform" : "light"}
            size="lg"
          />
        </div>

        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
            isPlatform
              ? "bg-platform-50 text-platform-700"
              : "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300"
          }`}
        >
          Erreur 404
        </span>

        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Page introuvable
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          La page que vous recherchez n’existe pas, a été déplacée ou n’est pas
          accessible depuis votre espace.
        </p>

        <div className="mt-7 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition ${
              isPlatform
                ? "bg-platform-600 hover:bg-platform-700"
                : "bg-brand-600 hover:bg-brand-700"
            }`}
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Revenir à la page précédente
          </button>

          <button
            type="button"
            onClick={() => navigate(homePath, { replace: true })}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-900/60 dark:text-slate-200 dark:hover:bg-navy-900"
          >
            <Home aria-hidden="true" size={16} />
            {isAuthenticated ? "Retour à mon espace" : "Retour à l’accueil"}
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <LogOut aria-hidden="true" size={15} />
              Se déconnecter
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
