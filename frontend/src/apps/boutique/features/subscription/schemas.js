import { z } from "zod";

export const MOBILE_OPERATORS = [
  { id: "mtn", label: "MTN Mobile Money" },
  { id: "airtel", label: "Airtel Money" },
];

export const paySubscriptionSchema = z.object({
  invoiceId: z.string().optional(),
  operateur: z.enum(["mtn", "airtel"], {
    message: "Sélectionnez un opérateur Mobile Money.",
  }),
  telephone: z
    .string()
    .trim()
    .refine(
      (value) => {
        const digits = value.replace(/[\s\-()]/g, "").replace(/^\+/, "");
        return /^\d{9,15}$/.test(digits);
      },
      {
        message: "Numéro invalide — 9 à 15 chiffres attendus.",
      },
    ),
});

export const shopSubscriptionStatusMeta = {
  active: {
    label: "Actif",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  suspended: {
    label: "Suspendu (impayé)",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  frozen: {
    label: "Gelé",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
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

export const subscriptionInvoiceStatusMeta = {
  paye: {
    label: "Payée",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  en_attente: {
    label: "En attente",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  en_retard: {
    label: "En retard",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  annule: {
    label: "Annulée",
    badgeClass: "bg-slate-100 text-slate-500 border-slate-200",
  },
};

export function normalizePlanPrice(plan, cycle = "monthly") {
  if (!plan) return 0;
  if (typeof plan.prix === "number") return plan.prix;
  if (plan.prix && typeof plan.prix === "object") {
    if (cycle === "yearly" && typeof plan.prix.annuel === "number") {
      return plan.prix.annuel;
    }
    return Number(plan.prix.mensuel ?? plan.prix.annuel ?? 0);
  }
  return 0;
}

export function formatSubscriptionAmount(amount, devise = "CDF") {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "—";
  const formatted = new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formatted} ${devise || "CDF"}`;
}

const shortDateFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatSubscriptionDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return shortDateFmt.format(date);
}

export function formatQuotaValue(value, unit = "") {
  if (value === -1) return "Illimité";
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return `${value.toLocaleString("fr-FR")}${unit ? ` ${unit}` : ""}`;
}
