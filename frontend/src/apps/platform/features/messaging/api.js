import apiClient from "@/core/api/client.js";

export async function fetchConversations(params = { page: 1, limit: 30 }) {
  const { data } = await apiClient.get("/messaging/conversations", { params });
  return data;
}

export async function fetchConversationMessages(conversationId, params = { page: 1, limit: 50 }) {
  const { data } = await apiClient.get(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/messages`,
    { params },
  );
  return data;
}

export async function createSupportConversation(payload) {
  const { data } = await apiClient.post("/messaging/conversations", {
    type: "support",
    ...payload,
  });
  return data;
}

export async function sendConversationMessage({ conversationId, texte }) {
  const { data } = await apiClient.post(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/messages`,
    { texte },
  );
  return data;
}
