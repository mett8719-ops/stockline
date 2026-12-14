/**
 * Calcul des paiements d'une vente en caisse (logique pure, sans React ni API).
 *
 * Règles imposées par `POST /sales` côté backend :
 *  - la somme des paiements (réglé + crédit) doit être égale au total ;
 *  - la monnaie ne se rend que sur la part en espèces :
 *    monnaie = montantRemis - montant espèces enregistré ;
 *  - une vente à crédit doit être rattachée à un client identifié.
 *
 * Le client peut donc remettre plus que le total en espèces, mais le paiement
 * « espèces » envoyé au serveur est plafonné à ce qui reste dû.
 */

export const PAYMENT_MODES = ["especes", "mobile_money", "carte", "credit"];

export const emptyPaymentBreakdown = Object.freeze({
  especes: 0,
  mobile_money: 0,
  carte: 0,
  credit: 0,
});

export const checkoutPaymentOptions = Object.freeze([
  { key: "especes", label: "Espèces" },
  { key: "mobile_money", label: "Mobile Money" },
  { key: "credit", label: "Crédit" },
  { key: "mixed", label: "Mixte" },
]);

export function toMoney(value) {
  const numeric = Number(value ?? 0);
  return Number.isFinite(numeric) ? Math.max(0, Math.round(numeric * 100) / 100) : 0;
}

function round(value) {
  return Math.round(value * 100) / 100;
}

export function getPaymentLabel(mode) {
  return checkoutPaymentOptions.find((option) => option.key === mode)?.label ?? "Espèces";
}

/**
 * @returns {{
 *   paiements: Array<{mode: string, montant: number}>,
 *   paid: number, change: number, cashTendered: number, creditAmount: number,
 *   error: string|null
 * }}
 */
export function resolvePayments({ selectedPayment = "especes", paymentBreakdown = {}, total = 0 } = {}) {
  const saleTotal = toMoney(total);

  if (selectedPayment === "credit") {
    return {
      paiements: [{ mode: "credit", montant: saleTotal }],
      paid: 0,
      change: 0,
      cashTendered: 0,
      creditAmount: saleTotal,
      error: null,
    };
  }

  let cash = toMoney(paymentBreakdown.especes);
  let mobile = toMoney(paymentBreakdown.mobile_money);
  let card = toMoney(paymentBreakdown.carte);

  // Rien de saisi : le client règle exactement le total avec le mode choisi.
  if (cash + mobile + card === 0) {
    if (selectedPayment === "mobile_money") mobile = saleTotal;
    else if (selectedPayment === "carte") card = saleTotal;
    else cash = saleTotal;
  }

  const paid = round(cash + mobile + card);
  const base = { paid, cashTendered: cash, creditAmount: 0 };

  if (paid < saleTotal) {
    return {
      ...base,
      paiements: [],
      change: 0,
      error: `Il manque ${round(saleTotal - paid)} pour couvrir le total de la vente.`,
    };
  }

  const overage = round(paid - saleTotal);

  if (overage > cash) {
    return {
      ...base,
      paiements: [],
      change: 0,
      error: "Seuls les paiements en espèces peuvent dépasser le total (rendu de monnaie).",
    };
  }

  const cashApplied = round(cash - overage);
  const paiements = [
    { mode: "especes", montant: cashApplied },
    { mode: "mobile_money", montant: mobile },
    { mode: "carte", montant: card },
  ].filter((line) => line.montant > 0);

  return {
    ...base,
    paiements: paiements.length > 0 ? paiements : [{ mode: "especes", montant: 0 }],
    change: overage,
    error: null,
  };
}

/** Contrôles à faire AVANT d'appeler l'API (évite une vente créée puis une erreur locale). */
export function validateCheckout({ items, total, selectedPayment, paymentBreakdown, clientId } = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    return "Le panier est vide.";
  }

  if (items.some((item) => !(Number(item?.quantity) > 0))) {
    return "Une ligne du panier a une quantité invalide.";
  }

  if (selectedPayment === "credit" && !clientId) {
    return "Choisissez un client enregistré pour une vente à crédit.";
  }

  return resolvePayments({ selectedPayment, paymentBreakdown, total }).error;
}
