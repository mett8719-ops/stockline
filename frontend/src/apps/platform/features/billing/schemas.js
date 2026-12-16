/** Nombre de jours depuis une date ISO (ou timestamp). Retourne 0 si future. */
export function computeDaysOverdue(dateEcheance, now = Date.now()) {
  if (!dateEcheance) return 0;
  const ts = new Date(dateEcheance).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((now - ts) / 864e5));
}

/** Formate un montant en FCFA, sans décimales. */
export function formatCdf(amount, devise = "FCFA") {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "—";
  const label = devise === "XAF" ? "FCFA" : devise || "FCFA";
  return (
    new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(amount) + ` ${label}`
  );
}

const shortDateFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatBillingDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return shortDateFmt.format(d);
}

export function formatMrrGrowth(percent) {
  if (typeof percent !== "number" || !Number.isFinite(percent)) return null;
  const sign = percent >= 0 ? "+" : "";
  return `${sign}${percent.toFixed(1)}% ce mois`;
}

/** Méta affichage par statut de facture. */
export const invoiceStatusMeta = {
  paye: { label: "Payé", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  en_attente: { label: "En attente", badgeClass: "bg-amber-50 text-amber-700 border-amber-200" },
  en_retard: { label: "En retard", badgeClass: "bg-rose-50 text-rose-700 border-rose-200" },
  annule: { label: "Annulé", badgeClass: "bg-slate-100 text-slate-500 border-slate-200" },
};

/** Méta affichage par statut de passerelle. */
export const gatewayStatusMeta = {
  ok: { label: "ok", dotClass: "bg-emerald-500", textClass: "text-emerald-700" },
  degraded: { label: "dégradé", dotClass: "bg-amber-500", textClass: "text-amber-600" },
  down: { label: "hors ligne", dotClass: "bg-rose-500", textClass: "text-rose-700" },
};

/** Couleur de la barre d'uptime selon le pourcentage. */
export function getUptimeBarClass(uptime) {
  const pct = Number(uptime) || 0;
  if (pct >= 99) return "bg-emerald-500";
  if (pct >= 95) return "bg-amber-500";
  return "bg-rose-500";
}

/** Validation : un numéro de téléphone mobile money (accepte +, espaces, chiffres). */
export function validatePhoneNumber(value) {
  if (!value || typeof value !== "string") return "Le numéro est obligatoire.";
  const digits = value.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  if (!/^\d{9,15}$/.test(digits)) {
    return "Numéro invalide — 9 à 15 chiffres attendus.";
  }
  return null;
}
