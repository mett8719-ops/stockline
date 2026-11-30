import apiClient from "@/core/api/client.js";

export async function fetchPlans({ signal } = {}) {
  const { data } = await apiClient.get("/platform/plans", { signal });
  return data?.data ?? [];
}

export async function createPlan(payload) {
  const { data } = await apiClient.post("/platform/plans", payload);
  return data?.data ?? null;
}

export async function updatePlan({ id, ...payload }) {
  const { data } = await apiClient.patch(`/platform/plans/${id}`, payload);
  return data?.data ?? null;
}
