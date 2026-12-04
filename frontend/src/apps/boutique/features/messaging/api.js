import apiClient from "@/core/api/client.js";

export async function fetchBoutiqueConversations(params = { page: 1, limit: 30 }) {
  const { data } = await apiClient.get("/messaging/conversations", { params });
  return data;
}

export async function createBoutiqueConversation({ type, participantIds = [], titre }) {
  const payload = { type, participantIds };
  if (titre?.trim()) payload.titre = titre.trim();
  const { data } = await apiClient.post("/messaging/conversations", payload);
  return data;
}

export async function fetchBoutiqueMessages(conversationId, params = { page: 1, limit: 50 }) {
  const { data } = await apiClient.get(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/messages`,
    { params },
  );
  return data;
}

export async function sendBoutiqueMessage({ conversationId, texte }) {
  const { data } = await apiClient.post(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/messages`,
    { texte },
  );
  return data;
}

export async function fetchShopUsers() {
  const { data } = await apiClient.get("/users", { params: { page: 1, limit: 50 } });
  return data;
}
