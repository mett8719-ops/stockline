export const TICKET_STATUS_TABS = [
  { key: "", label: "Tous" },
  { key: "ouvert", label: "Ouvert" },
  { key: "en_cours", label: "En cours" },
  { key: "resolu", label: "Résolu" },
  { key: "ferme", label: "Fermé" },
];

export const TICKET_CATEGORY_OPTIONS = [
  { value: "", label: "Toutes catégories" },
  { value: "technique", label: "Technique" },
  { value: "facturation", label: "Facturation" },
  { value: "formation", label: "Formation" },
  { value: "quota", label: "Quotas" },
  { value: "autre", label: "Autre" },
];

export const TICKET_PRIORITY_OPTIONS = [
  { value: "", label: "Toutes priorités" },
  { value: "urgente", label: "Urgente" },
  { value: "haute", label: "Haute" },
  { value: "normale", label: "Normale" },
  { value: "basse", label: "Basse" },
];

export function getTicketCategoryMeta(categorie) {
  const map = {
    technique: { label: "Technique", cls: "bg-indigo-50 text-indigo-700" },
    facturation: { label: "Facturation", cls: "bg-emerald-50 text-emerald-700" },
    formation: { label: "Formation", cls: "bg-sky-50 text-sky-700" },
    quota: { label: "Quotas", cls: "bg-purple-50 text-purple-700" },
    autre: { label: "Autre", cls: "bg-slate-100 text-slate-600" },
  };
  return map[categorie] ?? { label: categorie || "Autre", cls: "bg-slate-100 text-slate-600" };
}

export function getAuthorRoleLabel(role) {
  const map = {
    admin: "Admin boutique",
    gerant: "Gérant",
    caissier: "Caissier",
    magasinier: "Magasinier",
    comptable: "Comptable",
  };
  return map[role] ?? role ?? "Client";
}

export function getTicketStatusMeta(statut) {
  const map = {
    ouvert: { label: "Ouvert", cls: "text-blue-600 bg-blue-50" },
    en_cours: { label: "En cours", cls: "text-amber-600 bg-amber-50" },
    resolu: { label: "Résolu", cls: "text-emerald-600 bg-emerald-50" },
    ferme: { label: "Fermé", cls: "text-slate-600 bg-slate-100" },
  };
  return map[statut] ?? { label: statut || "Ouvert", cls: "text-slate-600 bg-slate-100" };
}

export function getTicketPriorityMeta(priorite) {
  const map = {
    urgente: { label: "Urgente", cls: "text-red-600 font-semibold" },
    haute: { label: "Haute", cls: "text-amber-600 font-semibold" },
    normale: { label: "Normale", cls: "text-blue-600 font-medium" },
    basse: { label: "Basse", cls: "text-slate-500" },
  };
  return map[priorite] ?? { label: priorite || "Normale", cls: "text-slate-600" };
}

export function formatTicketDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatTicketTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
