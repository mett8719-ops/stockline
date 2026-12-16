import { ArrowLeft, Home, LogOut, ShieldAlert } from "lucide-react";
import { Outlet, useNavigate } from "react-router-dom";
import { StocklineLogo } from "@/components/brand/StocklineLogo.jsx";
import { useAuth } from "@/core/hooks/useAuth.js";
import { usePermission } from "@/core/hooks/usePermission.js";

function getSafeSpacePath(user) {
  if (!user) return "/login";
  if (user.role === "super_admin") return "/platform/overview";
  const perms = user.permissions || [];
  if (perms.includes("dashboard")) return "/dashboard";
  if (perms.includes("pos")) return "/pos";
  if (perms.includes("stock")) return "/stock";
  if (perms.includes("products")) return "/products";
  return "/dashboard";
}

export function AccessDenied() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const isPlatform = user?.role === "super_admin";
  const safePath = getSafeSpacePath(user);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-navy-900">
      <section
        aria-labelledby="access-denied-title"
        className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_20px_50px_-20px_rgba(15,23,42,0.14)] dark:border-navy-700 dark:bg-navy-800"
      >
        <div className="mb-5 flex justify-center">
          <StocklineLogo
            variant="vertical"
            theme={isPlatform ? "platform" : "light"}
            size="md"
          />
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
          <ShieldAlert aria-hidden="true" size={14} />
          Accès refusé
        </span>

        <h1
          id="access-denied-title"
          className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          Droits insuffisants
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          Votre rôle actuel ne dispose pas des autorisations nécessaires pour
          accéder à cette URL.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Revenir à la page précédente
          </button>
          <button
            type="button"
            onClick={() => navigate(safePath, { replace: true })}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-900/60 dark:text-slate-200"
          >
            <Home aria-hidden="true" size={16} />
            Retour à mon espace autorisé
          </button>
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400"
            >
              <LogOut aria-hidden="true" size={15} />
              Se déconnecter
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

export default function PermissionRoute({ permission, children }) {
  const hasPermission = usePermission(permission);

  if (!hasPermission) {
    return <AccessDenied />;
  }

  return children || <Outlet />;
}
