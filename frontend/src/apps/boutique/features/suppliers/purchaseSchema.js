import { z } from "zod";
import { paymentModes } from "../customers/paymentSchema.js";

const objectIdPattern = /^[a-f\d]{24}$/i;

const purchaseLineSchema = z.object({
  produitId: z
    .string()
    .regex(objectIdPattern, "Sélectionnez un produit valide."),
  quantite: z
    .number()
    .finite("Saisissez une quantité valide.")
    .positive("La quantité doit être supérieure à zéro."),
  prixAchat: z
    .number()
    .finite("Saisissez un prix valide.")
    .min(0, "Le prix d’achat ne peut pas être négatif.")
    .transform((value) => Math.round(value * 100) / 100),
});

export function roundPurchaseAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculatePurchaseTotal(lines) {
  return roundPurchaseAmount(
    lines.reduce(
      (total, line) =>
        total + roundPurchaseAmount(line.quantite * line.prixAchat),
      0,
    ),
  );
}

export const createSupplierPurchaseSchema = z
  .object({
    lignes: z.array(purchaseLineSchema).min(1, "Ajoutez au moins un produit."),
    montantPaye: z
      .number()
      .finite("Saisissez un montant valide.")
      .min(0, "Le montant payé ne peut pas être négatif.")
      .transform((value) => Math.round(value * 100) / 100),
    modePaiement: z.enum(paymentModes.map(({ value }) => value)).optional(),
    notes: z
      .string()
      .trim()
      .max(500, "La note ne peut pas dépasser 500 caractères.")
      .refine(
        (value) => !/<[^>]*>/.test(value),
        "Les balises HTML ne sont pas autorisées.",
      )
      .optional(),
  })
  .superRefine((purchase, context) => {
    const total = calculatePurchaseTotal(purchase.lignes);

    if (purchase.montantPaye > total) {
      context.addIssue({
        code: "custom",
        message: "Le montant payé ne peut pas dépasser le total de la réception.",
        path: ["montantPaye"],
      });
    }

    if (purchase.montantPaye > 0 && !purchase.modePaiement) {
      context.addIssue({
        code: "custom",
        message: "Sélectionnez un mode de paiement.",
        path: ["modePaiement"],
      });
    }
  });

export function getPurchaseFieldErrors(error) {
  return error.issues.reduce((errors, issue) => {
    const field = issue.path.join(".");
    if (field && !errors[field]) errors[field] = issue.message;
    return errors;
  }, {});
}
