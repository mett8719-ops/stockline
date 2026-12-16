import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { StocklineLogo } from "@/components/brand/StocklineLogo.jsx";

const CURRENT_YEAR = new Date().getFullYear();

export default function AuthPageLayout({ children }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 dark:bg-navy-900">
      {/* Halo lumineux discret aux couleurs officielles Stockline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-brand-600/10 blur-3xl dark:bg-brand-500/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl dark:bg-amber-500/10"
      />

      <div className="relative z-10 w-full max-w-[420px]">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.16)] backdrop-blur dark:border-navy-700 dark:bg-navy-800/95">
          <div className="h-1.5 w-full bg-gradient-to-r from-brand-600 via-brand-500 to-amber-500" />
          <div className="p-7 sm:p-8">
            <div className="mb-7 flex justify-center">
              <Link
                to="/"
                aria-label="Stockline, accueil"
                className="rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
              >
                <StocklineLogo variant="vertical" theme="light" size="lg" />
              </Link>
            </div>
            {children}
          </div>
        </div>

        <footer className="mt-5 flex flex-col items-center gap-1.5 text-center text-xs text-slate-400 dark:text-slate-500">
          <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <ShieldCheck aria-hidden="true" size={14} className="text-brand-600 dark:text-brand-400" />
            Connexion chiffrée & isolation multi-tenant
          </span>
          <span>Stockline · © {CURRENT_YEAR} Stockline Africa</span>
        </footer>
      </div>
    </main>
  );
}
