import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/core/hooks/useAuth.js";
import { getSocket } from "@/core/socket.js";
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

export function useBoutiqueConversationRealtime(conversationId) {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!accessToken || !conversationId) return undefined;
    const socket = getSocket();
    if (!socket) return undefined;

    const joinConversation = () => {
      socket.emit("conversation:join", conversationId);
      void queryClient.invalidateQueries({
        queryKey: ["boutique", "messaging", "messages", conversationId],
      });
    };

    const handleMessage = (message) => {
      if (String(message?.conversationId) !== String(conversationId)) return;
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["boutique", "messaging", "messages", conversationId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["boutique", "messaging", "conversations"],
        }),
      ]);
    };

    const handleConversationUpdate = (update) => {
      if (String(update?.conversationId) !== String(conversationId)) return;
      void queryClient.invalidateQueries({
        queryKey: ["boutique", "messaging", "conversations"],
      });
    };

    socket.on("connect", joinConversation);
    socket.on("message:new", handleMessage);
    socket.on("conversation:updated", handleConversationUpdate);
    if (socket.connected) joinConversation();

    return () => {
      socket.off("connect", joinConversation);
      socket.off("message:new", handleMessage);
      socket.off("conversation:updated", handleConversationUpdate);
    };
  }, [accessToken, conversationId, queryClient]);
}
