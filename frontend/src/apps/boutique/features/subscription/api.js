import apiClient from "@/core/api/client.js";

export async function fetchMySubscription({ signal } = {}) {
  const { data } = await apiClient.get("/subscription", { signal });
  return data?.data ?? null;
}

export async function payMySubscription({ invoiceId, telephone, operateur }) {
  const payload = { telephone, operateur };
  if (invoiceId) payload.invoiceId = invoiceId;
  const { data } = await apiClient.post("/subscription/pay", payload);
  return data?.data ?? null;
}

export async function checkSubscriptionPaymentStatus(paymentId, { signal } = {}) {
  const { data } = await apiClient.get(`/subscription/payment-status/${paymentId}`, {
    signal,
  });
  return data?.data ?? null;
}
