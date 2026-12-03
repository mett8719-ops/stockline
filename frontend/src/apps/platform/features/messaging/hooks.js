import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchConversationMessages,
  fetchConversations,
  sendConversationMessage,
} from "./api.js";

export function useConversations() {
  return useQuery({
    queryKey: ["platform", "messaging", "conversations"],
    queryFn: () => fetchConversations({ page: 1, limit: 30 }),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });
}

export function useConversationMessages(conversationId) {
  return useQuery({
    queryKey: ["platform", "messaging", "messages", conversationId],
    queryFn: () => fetchConversationMessages(conversationId, { page: 1, limit: 50 }),
    enabled: Boolean(conversationId),
    refetchInterval: 8_000,
    staleTime: 5_000,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendConversationMessage,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["platform", "messaging", "messages", variables.conversationId],
      });
      queryClient.invalidateQueries({
        queryKey: ["platform", "messaging", "conversations"],
      });
    },
  });
}
