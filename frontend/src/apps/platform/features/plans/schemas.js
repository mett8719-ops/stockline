import { z } from "zod";

export const PLAN_FEATURES = [
  { key: "pos", label: "Caisse / POS" },
  { key: "products", label: "Gestion des produits" },
  { key: "stock", label: "Gestion du stock" },
  { key: "customers", label: "Clients & Créances" },
  { key: "suppliers", label: "Fournisseurs" },
  { key: "documents", label: "Devis & Factures" },
  { key: "inventory", label: "Inventaires" },
  { key: "treasury", label: "Trésorerie" },
  { key: "dashboard", label: "Tableau de bord" },
  { key: "users", label: "Gestion des utilisateurs" },
  { key: "messaging", label: "Messagerie" },
  { key: "tickets", label: "Tickets support" },
  { key: "suggestions", label: "Suggestions" },
  { key: "settings", label: "Paramètres boutique" },
];

export const PLAN_FEATURE_LABELS = Object.fromEntries(
  PLAN_FEATURES.map((item) => [item.key, item.label]),
);

export const BILLING_CYCLE_OPTIONS = [
  { value: "monthly", label: "Mensuel" },
  { value: "yearly", label: "Annuel" },
];

export const planFormSchema = z.object({
  nom: z
    .string()
    .trim()
    .min(2, "Le nom du plan doit contenir au moins 2 caractères.")
    .max(60, "Le nom du plan ne peut pas dépasser 60 caractères."),
  prix: z.coerce
    .number({ message: "Saisissez un prix valide." })
    .min(0, "Le prix ne peut pas être négatif."),
  cycle: z.enum(["monthly", "yearly"]),
  maxUtilisateurs: z.coerce
    .number({ message: "Saisissez un nombre valide (-1 pour illimité)." })
    .int()
    .refine((val) => val === -1 || val >= 1, {
      message: "Utilisez -1 pour illimité ou au moins 1 utilisateur.",
    }),
  maxProduits: z.coerce
    .number({ message: "Saisissez un nombre valide (-1 pour illimité)." })
    .int()
    .refine((val) => val === -1 || val >= 1, {
      message: "Utilisez -1 pour illimité ou au moins 1 produit.",
    }),
  fonctionnalites: z.array(z.string()),
});

export function formatPlanPrice(price, devise = "FCFA") {
  const label = devise === "XAF" ? "FCFA" : devise || "FCFA";
  if (typeof price !== "number" || !Number.isFinite(price)) return `0 ${label}`;
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(price)} ${label}`;
}

export function formatCycleLabel(cycle) {
  return cycle === "yearly" ? "annuel" : "mensuel";
}

export function formatQuotaCount(value, singular, plural) {
  if (value === -1) return `Illimité ${plural}`;
  if (typeof value !== "number" || !Number.isFinite(value)) return `0 ${plural}`;
  return `${value.toLocaleString("fr-FR")} ${value > 1 ? plural : singular}`;
}
