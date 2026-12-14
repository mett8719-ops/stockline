import { resolvePayments, toMoney } from "./payments.js";

function newOperationId() {
  return globalThis.crypto?.randomUUID?.() ?? `op-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Construit le corps de `POST /sales`.
 *
 * `clientOperationId` doit être conservé par l'appelant entre deux tentatives
 * d'une même vente : c'est ce qui permet au serveur de ne l'enregistrer qu'une
 * seule fois si la réponse s'est perdue (coupure réseau, double clic).
 */
export function buildSalePayload(cartState = {}, { clientOperationId } = {}) {
  const items = Array.isArray(cartState.items) ? cartState.items : [];
  const total = toMoney(cartState.total);
  const customerName = (cartState.client ?? "").trim();
  const selectedPayment = cartState.selectedPayment ?? "especes";

  const { paiements, cashTendered, error } = resolvePayments({
    selectedPayment,
    paymentBreakdown: cartState.paymentBreakdown ?? {},
    total,
  });

  if (error) {
    throw new Error(error);
  }

  return {
    lignes: items.map((item) => ({
      produitId: item?.id ?? item?._id,
      quantite: Number(item?.quantity ?? 0),
      prixUnitaire: toMoney(item?.price ?? 0),
      remise: 0,
    })),
    clientId: cartState.clientId || null,
    paiements,
    remiseGlobale: 0,
    montantRemis: cashTendered,
    notes: !cartState.clientId && customerName ? `Client: ${customerName}` : undefined,
    clientOperationId: clientOperationId ?? newOperationId(),
    dateVente: new Date().toISOString(),
  };
}

export function getStockIssueNames(error) {
  const details = error?.response?.data?.error?.details ?? error?.details ?? [];

  if (!Array.isArray(details)) {
    return [];
  }

  const names = details
    .map((item) => item?.produit ?? item?.name ?? item?.nom)
    .filter((value) => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim());

  return [...new Set(names)];
}

export async function submitSaleToApi(cartState = {}, options = {}) {
  const { default: apiClient } = await import("../../../../../core/api/client.js");
  const payload = buildSalePayload(cartState, options);
  const response = await apiClient.post("/sales", payload);
  const sale = response.data?.data?.vente ?? response.data?.vente;

  if (!sale || typeof sale !== "object") {
    throw new TypeError("La réponse du serveur ne contient pas la vente enregistrée.");
  }

  return { sale, payload, raw: response.data };
}
