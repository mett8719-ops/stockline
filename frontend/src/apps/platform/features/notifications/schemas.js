export const NOTIFICATION_CATEGORY_TABS = [
  { key: "", label: "Toutes" },
  { key: "compte", label: "Comptes" },
  { key: "facturation", label: "Facturation" },
  { key: "securite", label: "Sécurité" },
  { key: "systeme", label: "Système" },
];

export const BROADCAST_TARGET_TYPES = [
  { key: "tous", label: "Tous les comptes (boutiques + plateforme)" },
  { key: "boutiques", label: "Toutes les boutiques uniquement" },
  { key: "roles", label: "Par type de compte / rôle" },
  { key: "plans", label: "Par plan tarifaire" },
  { key: "plateforme", label: "Staff plateforme uniquement" },
];

export const ACCOUNT_ROLE_OPTIONS = [
  { key: "admin", label: "Gérants / Admins boutique" },
  { key: "caissier", label: "Caissiers" },
  { key: "magasinier", label: "Magasiniers" },
  { key: "comptable", label: "Comptables" },
  { key: "custom", label: "Rôles personnalisés" },
  { key: "support_agent", label: "Agents support plateforme" },
  { key: "super_admin", label: "Super-Admins" },
];

export function validateBroadcastForm({
  titre = "",
  message = "",
  cibleType = "tous",
  rolesCibles = [],
  plansCibles = [],
}) {
  const errors = {};
  if (titre.trim().length < 3) {
    errors.titre = "Le titre doit contenir au moins 3 caractères.";
  }
  if (message.trim().length < 5) {
    errors.message = "Le message doit contenir au moins 5 caractères.";
  }
  if (cibleType === "roles" && rolesCibles.length === 0) {
    errors.rolesCibles = "Sélectionnez au moins un type de compte.";
  }
  if (cibleType === "plans" && plansCibles.length === 0) {
    errors.plansCibles = "Sélectionnez au moins un plan tarifaire.";
  }
  return errors;
}

export function formatRelativeNotificationTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Il y a ${diffDays}j`;
}
