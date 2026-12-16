import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthPageLayout from "@/apps/public/components/AuthPageLayout.jsx";
import ForcePasswordChangeModal from "@/apps/public/components/ForcePasswordChangeModal.jsx";
import { parseApiError } from "@/core/api/errors.js";
import apiClient from "@/core/api/client.js";
import { authStore } from "@/core/store/authStore.js";
import { useAuth } from "@/core/hooks/useAuth.js";

function defaultDestination(user) {
  return user?.role === "super_admin" ? "/platform/overview" : "/dashboard";
}

function safeDestination(candidate, user) {
  if (
    typeof candidate !== "string" ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    ["/login", "/forgot-password", "/reset-password"].includes(candidate)
  ) {
    return defaultDestination(user);
  }

  return candidate;
}

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isInitialized } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState(location.state?.message || "");
  const [forcePasswordChange, setForcePasswordChange] = useState(false);

  useEffect(() => {
    if (isInitialized && isAuthenticated && !forcePasswordChange) {
      const user = authStore.getState().user;
      navigate(safeDestination(location.state?.from, user), { replace: true });
    }
  }, [forcePasswordChange, isAuthenticated, isInitialized, location.state?.from, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { data: response } = await apiClient.post(
        "/auth/login",
        { identifiant: identifier.trim(), motDePasse: password },
        { skipAuthRefresh: true },
      );
      const session = response?.data;

      if (!session?.accessToken || !session?.utilisateur) {
        throw new Error("La réponse de connexion est incomplète. Réessayez.");
      }

      if (session.utilisateur.doitChangerMotDePasse) {
        setForcePasswordChange(true);
      }

      authStore.getState().setAuth({
        accessToken: session.accessToken,
        user: session.utilisateur,
        shop: session.boutique ?? null,
      });

      if (!session.utilisateur.doitChangerMotDePasse) {
        navigate(
          safeDestination(location.state?.from, session.utilisateur),
          { replace: true },
        );
      }
    } catch (error) {
      const parsedError = parseApiError(error);

      if (error.response?.status === 401) {
        setErrorMessage("Identifiants incorrects. Vérifiez votre email ou téléphone et votre mot de passe.");
      } else if (error.response?.status === 429) {
        setErrorMessage(
          parsedError.message ||
            "Votre compte est temporairement bloqué. Réessayez dans le délai indiqué.",
        );
      } else {
        setErrorMessage(parsedError.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleForcedPasswordLogout() {
    setForcePasswordChange(false);
  }

  return (
    <>
      <AuthPageLayout>
        <section aria-labelledby="login-title">
          <div className="text-center">
            <h1
              className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
              id="login-title"
            >
              Connexion
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Accédez à votre boutique ou à votre espace d’administration.
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
                htmlFor="login-identifier"
              >
                Email ou téléphone
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  autoComplete="username"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-600/10 dark:border-navy-700 dark:bg-navy-900/60 dark:text-slate-100 dark:focus:bg-navy-900"
                  id="login-identifier"
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="email@boutique.cg"
                  required
                  value={identifier}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
                  htmlFor="login-password"
                >
                  Mot de passe
                </label>
                <Link
                  className="text-xs font-medium text-brand-600 transition hover:text-brand-700 dark:text-brand-400"
                  to="/forgot-password"
                >
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  autoComplete="current-password"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-600/10 dark:border-navy-700 dark:bg-navy-900/60 dark:text-slate-100 dark:focus:bg-navy-900"
                  id="login-password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  required
                  type={isPasswordVisible ? "text" : "password"}
                  value={password}
                />
                <button
                  aria-label={
                    isPasswordVisible
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-xl text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  type="button"
                >
                  {isPasswordVisible ? (
                    <EyeOff aria-hidden="true" size={16} />
                  ) : (
                    <Eye aria-hidden="true" size={16} />
                  )}
                </button>
              </div>
            </div>

            {notice && (
              <p
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300"
                role="status"
              >
                {notice}
              </p>
            )}
            {errorMessage && (
              <p
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300"
                role="alert"
              >
                {errorMessage}
              </p>
            )}

            <button
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting || !isInitialized}
              type="submit"
            >
              {isSubmitting ? (
                <>
                  <Loader2 aria-hidden="true" size={16} className="animate-spin" />
                  Connexion en cours...
                </>
              ) : isInitialized ? (
                <>
                  Se connecter
                  <ArrowRight aria-hidden="true" size={16} />
                </>
              ) : (
                "Vérification de la session..."
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500 dark:border-navy-700 dark:text-slate-400">
            <p>
              Pas encore de boutique ?{" "}
              <Link
                className="font-semibold text-brand-600 transition hover:text-brand-700 dark:text-brand-400"
                to="/inscription"
              >
                Créer un compte
              </Link>
            </p>
            <p className="mt-2.5">
              <Link
                className="inline-flex items-center gap-1 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                to="/"
              >
                ← Retour à l’accueil Stockline
              </Link>
            </p>
          </div>
        </section>
      </AuthPageLayout>

      {forcePasswordChange && (
        <ForcePasswordChangeModal
          onComplete={() => {
            setForcePasswordChange(false);
            setNotice(
              "Votre mot de passe a été modifié. Reconnectez-vous avec votre nouveau mot de passe.",
            );
            navigate("/login", { replace: true });
          }}
          onLogout={handleForcedPasswordLogout}
        />
      )}
    </>
  );
}
