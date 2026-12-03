import apiClient from "@/core/api/client.js";

export async function fetchNotifications(params = {}) {
  const cleanParams = {};
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;
  if (params.categorie) cleanParams.categorie = params.categorie;
  if (params.lu !== undefined) cleanParams.lu = params.lu;

  const { data } = await apiClient.get("/notifications", { params: cleanParams });
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await apiClient.patch(`/notifications/${encodeURIComponent(id)}/read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.patch("/notifications/read-all");
  return data;
}

export async function broadcastNotification(payload) {
  const { data } = await apiClient.post("/platform/notifications/broadcast", payload);
  return data;
}
