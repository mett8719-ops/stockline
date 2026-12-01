import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/core/hooks/useAuth.js";
import { getSocket } from "@/core/socket.js";

const notificationKeys = ["platform", "notifications"];

export function useNotificationRealtime() {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!accessToken) return undefined;
    const socket = getSocket();
    if (!socket) return undefined;

    const refreshNotifications = () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys });
    };

    socket.on("notification:new", refreshNotifications);
    socket.on("connect", refreshNotifications);

    return () => {
      socket.off("notification:new", refreshNotifications);
      socket.off("connect", refreshNotifications);
    };
  }, [accessToken, queryClient]);
}
