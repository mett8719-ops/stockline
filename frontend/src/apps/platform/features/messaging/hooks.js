import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/core/hooks/useAuth.js";
import { getSocket } from "@/core/socket.js";
import {
  createSupportConversation,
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

export function useCreateSupportConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSupportConversation,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["platform", "messaging", "conversations"],
      });
    },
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

export function usePlatformConversationRealtime(conversationId) {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!accessToken || !conversationId) return undefined;
    const socket = getSocket();
    if (!socket) return undefined;

    const joinConversation = () => {
      socket.emit("conversation:join", conversationId);
      void queryClient.invalidateQueries({
        queryKey: ["platform", "messaging", "messages", conversationId],
      });
    };

    const handleMessage = (message) => {
      if (String(message?.conversationId) !== String(conversationId)) return;
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["platform", "messaging", "messages", conversationId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["platform", "messaging", "conversations"],
        }),
      ]);
    };

    const handleConversationUpdate = (update) => {
      if (String(update?.conversationId) !== String(conversationId)) return;
      void queryClient.invalidateQueries({
        queryKey: ["platform", "messaging", "conversations"],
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
