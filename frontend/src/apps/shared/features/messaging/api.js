import apiClient from "@/core/api/client.js";
import {
  validateConversationListResponse,
  validateConversationResponse,
  validateMessageListResponse,
  validateMessageResponse,
} from "./schemas.js";

export async function fetchConversations({ page, limit, signal }) {
  const { data: response } = await apiClient.get("/messaging/conversations", {
    params: { page, limit },
    signal,
  });
  return validateConversationListResponse(response?.data, response?.meta);
}

export async function createSupportConversation() {
  const { data: response } = await apiClient.post("/messaging/conversations", {
    type: "support",
  });
  return validateConversationResponse(response?.data);
}

export async function fetchMessages({ conversationId, page, limit, signal }) {
  const { data: response } = await apiClient.get(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/messages`,
    { params: { page, limit }, signal },
  );
  return validateMessageListResponse(response?.data, response?.meta);
}

export async function sendMessage({ conversationId, texte }) {
  const { data: response } = await apiClient.post(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/messages`,
    { texte },
  );
  return validateMessageResponse(response?.data);
}
