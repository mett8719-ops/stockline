import apiClient from "@/core/api/client.js";
import {
  validateSuggestionListResponse,
  validateSuggestionVoteResponse,
} from "./schemas.js";

export async function fetchSuggestions({ page, limit, module, signal }) {
  const params = { page, limit };
  if (module) params.module = module;

  const { data: response } = await apiClient.get("/suggestions", {
    params,
    signal,
  });

  return validateSuggestionListResponse(response?.data, response?.meta);
}

export async function toggleSuggestionVote(suggestionId) {
  const { data: response } = await apiClient.post(
    `/suggestions/${encodeURIComponent(suggestionId)}/vote`,
  );
  return validateSuggestionVoteResponse(response?.data);
}

export async function createSuggestion({ titre, description, module }) {
  const { data: response } = await apiClient.post("/suggestions", {
    titre,
    description,
    module,
  });
  return response?.data;
}
