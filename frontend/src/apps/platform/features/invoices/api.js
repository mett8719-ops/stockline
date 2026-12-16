import apiClient from "@/core/api/client.js";

export async function fetchInvoices(params = {}) {
  const cleanParams = {};
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;
  if (params.q) cleanParams.q = params.q;
  if (params.planId) cleanParams.planId = params.planId;
  if (params.statut) cleanParams.statut = params.statut;
  if (params.from) cleanParams.from = params.from;
  if (params.to) cleanParams.to = params.to;

  const { data } = await apiClient.get("/platform/invoices", {
    params: cleanParams,
  });
  return data;
}

export async function remindInvoice(id) {
  const { data } = await apiClient.post(`/platform/invoices/${encodeURIComponent(id)}/remind`);
  return data;
}

export async function createInvoice(payload) {
  const { data } = await apiClient.post("/platform/invoices", payload);
  return data?.data ?? data;
}

export async function updateInvoiceStatus({ id, statut }) {
  const { data } = await apiClient.patch(
    `/platform/invoices/${encodeURIComponent(id)}/status`,
    { statut },
  );
  return data?.data ?? data;
}

export async function verifyInvoiceDocument(code) {
  const { data } = await apiClient.post("/platform/invoices/verify", { code });
  return data?.data ?? data;
}

export async function fetchInvoicePdfBlob(id) {
  const response = await apiClient.get(
    `/platform/invoices/${encodeURIComponent(id)}/pdf`,
    { responseType: "blob" },
  );
  return response.data;
}
