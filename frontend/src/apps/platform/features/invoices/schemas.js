export function formatCdf(amount, devise = "FCFA") {
  const n = Number(amount);
  const label = devise === "XAF" ? "FCFA" : devise || "FCFA";
  if (!Number.isFinite(n)) return `0 ${label}`;
  return `${Math.round(n).toLocaleString("fr-FR")} ${label}`;
}

export function formatInvoiceDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatPeriodLabel(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const formatted = new Intl.DateTimeFormat("fr-FR", {
    month: "short",
    year: "numeric",
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function getInvoiceStatusMeta(statut) {
  const map = {
    paye: { label: "Payé", cls: "bg-emerald-50 text-emerald-700" },
    en_attente: { label: "En attente", cls: "bg-blue-50 text-blue-700" },
    en_retard: { label: "En retard", cls: "bg-red-50 text-red-700" },
    annule: { label: "Annulé", cls: "bg-slate-100 text-slate-600" },
  };
  return map[statut] ?? { label: statut || "Inconnu", cls: "bg-slate-100 text-slate-600" };
}

export function buildInvoicesCsv(factures = []) {
  const header = ["N° Facture", "Boutique", "Plan", "Période", "Montant (CDF)", "Échéance", "Statut"];
  const escapeCsv = (val) => {
    const str = String(val ?? "");
    const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = factures.map((f) => [
    f.numero ?? f._id ?? "",
    f.shopNom ?? f.boutique?.nom ?? "",
    f.planNom ?? f.plan?.nom ?? "",
    f.periode ?? formatPeriodLabel(f.dateEmission),
    f.montant ?? 0,
    formatInvoiceDate(f.dateEcheance),
    getInvoiceStatusMeta(f.statut).label,
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsv).join(";")).join("\n");
}
