import { useEffect, useRef } from "react";
import { X } from "lucide-react";

const severityLabels = {
  haute: "Haute",
  moyenne: "Moyenne",
  info: "Info",
};

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
});

const eventLabels = {
  "auth.login_failed": "Tentative de connexion échouée",
  "auth.login_success": "Connexion réussie",
  "auth.logout": "Déconnexion",
  "auth.password_changed": "Mot de passe modifié",
  "ip.blocked": "Adresse IP bloquée",
  "ip.unblocked": "Adresse IP débloquée",
  "platform_settings.updated": "Paramètres plateforme modifiés",
  "feature_flag.updated": "Feature flag modifié",
  "shop.created": "Boutique créée",
  "shop.updated": "Boutique mise à jour",
  "shop.imported": "Importation de boutiques",
  "shop.frozen": "Boutique gelée",
  "shop.unfrozen": "Boutique dégelée",
  "shop.banned": "Boutique bannie",
  "shop.status_changed": "Statut de boutique modifié",
  "signup.approved": "Demande d’inscription approuvée",
  "signup.rejected": "Demande d’inscription rejetée",
  "signup.info_requested": "Informations complémentaires demandées",
  "invoice.created": "Facture boutique émise",
  "invoice.status_updated": "Statut de facture modifié",
  "invoice.verified": "Authenticité de facture vérifiée",
  "plan.created": "Plan tarifaire créé",
  "plan.updated": "Plan tarifaire modifié",
  "broadcast.sent": "Notification globale envoyée",
};

const targetLabels = {
  PlatformInvoice: "Facture plateforme",
  SignupRequest: "Demande d’inscription",
  Shop: "Boutique",
  FeatureFlag: "Feature flag",
  PlatformSettings: "Paramètres plateforme",
  PlatformPlan: "Plan tarifaire",
  Security: "Sécurité",
  User: "Utilisateur",
};

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date inconnue" : dateFormat.format(date);
}

function formatAction(action = "") {
  return (
    eventLabels[action] ||
    action
      .split(/[._]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

function formatShop(shop) {
  if (!shop) return "Événement plateforme";
  if (typeof shop === "object") {
    return [shop.nom, shop.code ? `(${shop.code})` : ""].filter(Boolean).join(" ") || "Boutique";
  }
  return String(shop);
}

function formatTarget(cible, cibleId) {
  const label = targetLabels[cible] || cible;
  if (!label && !cibleId) return "—";
  if (!cibleId) return label;
  const shortId = String(cibleId).length > 10 ? `#${String(cibleId).slice(-6)}` : String(cibleId);
  return `${label} · ${shortId}`;
}

function formatContextValue(val) {
  if (val === undefined || val === null) return null;
  if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
    return String(val);
  }
  return JSON.stringify(val, null, 2);
}

export default function LogDetailsDialog({ log, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      aria-labelledby="audit-log-detail-title"
      aria-modal="true"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-slate-950/50"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      ref={dialogRef}
    >
      <div className="flex min-h-full items-start justify-center px-3 py-5 sm:items-center sm:px-5">
        <section className="my-auto w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-modal">
          <header className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900" id="audit-log-detail-title">
                Détail de l’événement
              </h2>
              <p className="mt-1 text-xs text-slate-500">{formatDate(log.createdAt)}</p>
            </div>
            <button
              aria-label="Fermer le détail"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-platform-300"
              onClick={onClose}
              type="button"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </header>

          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500">Événement</dt>
              <dd className="mt-1 break-words text-sm text-slate-900">
                {formatAction(log.action)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Sévérité</dt>
              <dd className="mt-1 text-sm text-slate-900">
                {severityLabels[log.severite] || log.severite || "Inconnue"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Auteur</dt>
              <dd className="mt-1 break-words text-sm text-slate-900">
                {log.auteurNom || "Système"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Cible</dt>
              <dd className="mt-1 break-words text-sm text-slate-900">
                {formatTarget(log.cible, log.cibleId)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Adresse IP</dt>
              <dd className="mt-1 break-all font-mono text-sm text-slate-900">
                {log.ip || "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500">Boutique concernée</dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-900">
                {formatShop(log.shopId)}
              </dd>
            </div>
            {(log.avant || log.apres || log.details) && (
              <div className="sm:col-span-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <dt className="text-xs font-semibold text-slate-700">
                  Contexte &amp; changements
                </dt>
                {log.avant && (
                  <div className="text-xs">
                    <span className="font-medium text-slate-500">Avant : </span>
                    <pre className="mt-1 overflow-x-auto rounded bg-white p-2 font-mono text-[11px] text-slate-700">
                      {formatContextValue(log.avant)}
                    </pre>
                  </div>
                )}
                {log.apres && (
                  <div className="text-xs">
                    <span className="font-medium text-slate-500">Après : </span>
                    <pre className="mt-1 overflow-x-auto rounded bg-white p-2 font-mono text-[11px] text-slate-700">
                      {formatContextValue(log.apres)}
                    </pre>
                  </div>
                )}
                {log.details && (
                  <div className="text-xs">
                    <span className="font-medium text-slate-500">Détails : </span>
                    <pre className="mt-1 overflow-x-auto rounded bg-white p-2 font-mono text-[11px] text-slate-700">
                      {formatContextValue(log.details)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </dl>
        </section>
      </div>
    </dialog>
  );
}
