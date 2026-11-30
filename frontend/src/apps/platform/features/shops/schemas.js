import { z } from "zod";

export const FREEZE_DURATIONS = [
  { key: "24h", label: "24 heures", dureeHeures: 24 },
  { key: "3d", label: "3 jours", dureeHeures: 72 },
  { key: "7d", label: "7 jours", dureeHeures: 168 },
  { key: "14d", label: "14 jours", dureeHeures: 336 },
  { key: "30d", label: "30 jours", dureeHeures: 720 },
  { key: "indefinite", label: "Indéfini", dureeHeures: null },
];

export const SUPPORT_CONTACT_EMAIL = "mett8497@gmail.com";

export const freezeShopSchema = z.object({
  dureeHeures: z.number().int().positive().nullable().optional(),
  motif: z
    .string()
    .trim()
    .min(3, "Le motif doit contenir au moins 3 caractères.")
    .max(500, "Le motif ne peut pas dépasser 500 caractères."),
});

export const banShopSchema = z.object({
  motif: z
    .string()
    .trim()
    .min(5, "Le motif du bannissement doit contenir au moins 5 caractères.")
    .max(500, "Le motif ne peut pas dépasser 500 caractères."),
  confirmation: z
    .string()
    .trim()
    .refine((value) => value === "BANNIR", {
      message: "Tapez exactement BANNIR pour confirmer.",
    }),
});

export const shopStatusMeta = {
  active: {
    label: "Actif",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  overdue: {
    label: "En retard",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  frozen: {
    label: "Gelé",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  suspended: {
    label: "Suspendu",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  banned: {
    label: "Banni",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  pending: {
    label: "En attente",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function isShopOverdue(shop, now = Date.now()) {
  if (!shop || shop.statut !== "active" || !shop.dateProchainRenouvellement) {
    return false;
  }
  const timestamp = new Date(shop.dateProchainRenouvellement).getTime();
  return !Number.isNaN(timestamp) && timestamp < now;
}

export function getShopDisplayStatus(shop, now = Date.now()) {
  if (!shop) return "pending";
  if (isShopOverdue(shop, now)) return "overdue";
  return shop.statut || "pending";
}

export function getPlanBadgeClass(planName) {
  const normalized = (planName || "").toLowerCase();
  if (normalized.includes("enterprise")) {
    return "bg-purple-50 text-purple-700 border-purple-200";
  }
  if (normalized.includes("pro")) {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export function getQuotaBarClass(percent) {
  const value = Number(percent) || 0;
  if (value >= 85) return "bg-rose-500";
  if (value >= 50) return "bg-amber-500";
  return "bg-emerald-500";
}

const shortDateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatShopDate(dateValue) {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";
  return shortDateFormatter.format(date);
}

export function formatFreezeRemainingLabel(gelJusquA, now = Date.now()) {
  if (!gelJusquA) return "Gelé – Indéfini";
  const target = new Date(gelJusquA).getTime();
  if (Number.isNaN(target)) return "Gelé";
  const diffHours = Math.max(1, Math.round((target - now) / (1000 * 60 * 60)));
  if (diffHours <= 24) {
    return `Gelé – ${diffHours} heure${diffHours > 1 ? "s" : ""}`;
  }
  const diffDays = Math.max(1, Math.round(diffHours / 24));
  return `Gelé – ${diffDays} jour${diffDays > 1 ? "s" : ""}`;
}
