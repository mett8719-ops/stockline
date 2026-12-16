import apiClient from "@/core/api/client.js";
import { fetchPlatformPlans } from "@/apps/platform/features/shared/api.js";

export async function fetchShops({
  page = 1,
  limit = 20,
  q = "",
  statut = "",
  planId = "",
  signal,
} = {}) {
  const params = { page, limit };
  if (q) params.q = q;
  if (statut) params.statut = statut;
  if (planId) params.planId = planId;

  const { data } = await apiClient.get("/platform/shops", { params, signal });
  return {
    boutiques: data?.data?.boutiques ?? [],
    repartitionParPlan: data?.data?.repartitionParPlan ?? [],
    avertissementConfidentialite: data?.data?.avertissementConfidentialite ?? "",
    meta: data?.meta ?? { page: 1, limit, total: 0, totalPages: 1 },
  };
}

export async function fetchShopDetail(id, { signal } = {}) {
  const { data } = await apiClient.get(`/platform/shops/${id}`, { signal });
  return data?.data ?? null;
}

export async function updateShopStatus({ id, statut, motif, dureeHeures }) {
  const payload = { statut };
  if (motif) payload.motif = motif;
  if (dureeHeures !== undefined && dureeHeures !== null) {
    payload.dureeHeures = dureeHeures;
  }
  const { data } = await apiClient.patch(`/platform/shops/${id}/status`, payload);
  return data?.data ?? null;
}

export async function changeShopPlan({ id, planId }) {
  const { data } = await apiClient.patch(`/platform/shops/${id}/plan`, { planId });
  return data?.data ?? null;
}

export async function createShop(payload) {
  const { data } = await apiClient.post("/platform/shops", payload);
  return data?.data ?? null;
}

export async function updateShop({ id, ...payload }) {
  const { data } = await apiClient.patch(`/platform/shops/${id}`, payload);
  return data?.data ?? null;
}

export async function importShops(shops) {
  const { data } = await apiClient.post("/platform/shops/import", { shops });
  return data?.data ?? null;
}

export { fetchPlatformPlans };
