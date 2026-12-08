import { useEffect } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuth } from "@/core/hooks/useAuth.js";
import { getSocket } from "@/core/socket.js";
import {
  createSupportConversation,
  fetchConversations,
  fetchMessages,
  sendMessage,
} from "./api.js";

const pageSize = 30;
const conversationKeys = {
  all: ["messaging", "conversations"],
  list: (page) => [...conversationKeys.all, page],
  messages: (conversationId) => ["messaging", "messages", conversationId],
};

export function useConversations(page = 1) {
  return useQuery({
    queryKey: conversationKeys.list(page),
    queryFn: ({ signal }) =>
      fetchConversations({ page, limit: pageSize, signal }),
  });
}

export function useCreateSupportConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSupportConversation,
    onSuccess: async (conversation) => {
      await queryClient.invalidateQueries({ queryKey: conversationKeys.all });
      return conversation;
    },
  });
}

export function useConversationMessages(conversationId) {
  return useInfiniteQuery({
    queryKey: conversationKeys.messages(conversationId),
    queryFn: ({ pageParam, signal }) =>
      fetchMessages({
        conversationId,
        page: pageParam,
        limit: pageSize,
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
    enabled: Boolean(conversationId),
  });
}

export function useSendMessage(conversationId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (texte) => sendMessage({ conversationId, texte }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: conversationKeys.messages(conversationId),
        }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
      ]);
    },
  });
}

export function useConversationRealtime(conversationId) {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!accessToken || !conversationId) return undefined;
    const socket = getSocket();
    if (!socket) return undefined;

    const joinConversation = () => {
      socket.emit("conversation:join", conversationId);
      void queryClient.invalidateQueries({
        queryKey: conversationKeys.messages(conversationId),
      });
    };

    const handleMessage = (message) => {
      if (String(message?.conversationId) !== String(conversationId)) return;
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: conversationKeys.messages(conversationId),
        }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
      ]);
    };

    const handleConversationUpdate = (update) => {
      if (String(update?.conversationId) !== String(conversationId)) return;
      void queryClient.invalidateQueries({ queryKey: conversationKeys.all });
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

export { pageSize as messagingPageSize };
