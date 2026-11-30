import apiClient from "@/core/api/client.js";

/**
 * GET /platform/billing
 * Retourne : kpis, comptesEnRetard, dernieresFactures, passerellesPaiement
 */
export async function fetchBillingOverview({ signal } = {}) {
  const { data } = await apiClient.get("/platform/billing", { signal });
  return data?.data ?? null;
}

/**
 * GET /platform/invoices
 */
export async function fetchInvoices(
  { page = 1, limit = 20, statut = "", shopId = "", planId = "", q = "", from = "", to = "", signal } = {}
) {
  const params = { page, limit };
  if (statut) params.statut = statut;
  if (shopId) params.shopId = shopId;
  if (planId) params.planId = planId;
  if (q) params.q = q;
  if (from) params.from = from;
  if (to) params.to = to;

  const { data } = await apiClient.get("/platform/invoices", { params, signal });
  return {
    factures: data?.data?.factures ?? [],
    totaux: data?.data?.totaux ?? { selection: 0, encaisse: 0, enAttente: 0, enRetard: 0 },
    meta: data?.meta ?? { page: 1, limit, total: 0, totalPages: 1 },
  };
}

/**
 * POST /platform/invoices/:id/remind
 */
export async function sendPaymentReminder(invoiceId) {
  const { data } = await apiClient.post(`/platform/invoices/${invoiceId}/remind`);
  return data?.data ?? null;
}

/**
 * POST /platform/billing/charge — déclenche un paiement Mobile Money
 */
export async function initiatePayment({ factureId, telephone, operateur }) {
  const payload = { factureId, telephone };
  if (operateur) payload.operateur = operateur;
  const { data } = await apiClient.post("/platform/billing/charge", payload);
  return data?.data ?? null;
}

/**
 * GET /platform/billing/payments/:id/status
 */
export async function checkPaymentStatus(paymentId, { signal } = {}) {
  const { data } = await apiClient.get(
    `/platform/billing/payments/${paymentId}/status`,
    { signal }
  );
  return data?.data ?? null;
}
