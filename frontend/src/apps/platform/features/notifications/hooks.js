import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  broadcastNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./api.js";

export function useNotifications(params = {}) {
  return useQuery({
    queryKey: ["platform", "notifications", params],
    queryFn: () => fetchNotifications(params),
    staleTime: 15_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform", "notifications"] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform", "notifications"] });
    },
  });
}

export function useBroadcastNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: broadcastNotification,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform", "notifications"] });
    },
  });
}
