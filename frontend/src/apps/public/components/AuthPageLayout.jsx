import { Link } from "react-router-dom";
import { StocklineLogo } from "@/components/brand/StocklineLogo.jsx";

export default function AuthPageLayout({ children }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10 dark:bg-navy-900">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Link
            to="/"
            aria-label="Stockline, accueil"
            className="rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
          >
            <StocklineLogo variant="vertical" theme="light" size="lg" />
          </Link>
        </div>
        {children}
        <footer className="mt-4 text-center text-xs text-gray-400">
          Stockline v2.4 · © 2024 Stockline Africa
        </footer>
      </div>
    </main>
  );
}
