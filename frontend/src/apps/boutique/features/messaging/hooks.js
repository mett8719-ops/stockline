import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createBoutiqueConversation,
  fetchBoutiqueConversations,
  fetchBoutiqueMessages,
  fetchShopUsers,
  sendBoutiqueMessage,
} from "./api.js";

export function useBoutiqueConversations() {
  return useQuery({
    queryKey: ["boutique", "messaging", "conversations"],
    queryFn: () => fetchBoutiqueConversations({ page: 1, limit: 30 }),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });
}

export function useBoutiqueMessages(conversationId) {
  return useQuery({
    queryKey: ["boutique", "messaging", "messages", conversationId],
    queryFn: () => fetchBoutiqueMessages(conversationId, { page: 1, limit: 50 }),
    enabled: Boolean(conversationId),
    refetchInterval: 8_000,
    staleTime: 5_000,
  });
}

export function useCreateBoutiqueConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBoutiqueConversation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["boutique", "messaging", "conversations"] });
    },
  });
}

export function useSendBoutiqueMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendBoutiqueMessage,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["boutique", "messaging", "messages", variables.conversationId],
      });
      queryClient.invalidateQueries({ queryKey: ["boutique", "messaging", "conversations"] });
    },
  });
}

export function useShopColleagues(enabled = false) {
  return useQuery({
    queryKey: ["boutique", "messaging", "colleagues"],
    queryFn: fetchShopUsers,
    enabled,
    staleTime: 60_000,
  });
}
