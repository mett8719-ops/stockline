import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkSubscriptionPaymentStatus,
  fetchMySubscription,
  payMySubscription,
} from "./api.js";

export const subscriptionKeys = {
  all: ["boutique", "subscription"],
  detail: ["boutique", "subscription", "detail"],
  paymentStatus: (paymentId) => ["boutique", "subscription", "payment", paymentId],
};

export function useMySubscription() {
  return useQuery({
    queryKey: subscriptionKeys.detail,
    queryFn: ({ signal }) => fetchMySubscription({ signal }),
  });
}

export function usePaySubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: payMySubscription,
    onSuccess: (data) => {
      if (data?.statut === "SUCCESS") {
        queryClient.invalidateQueries({ queryKey: subscriptionKeys.all });
      }
    },
  });
}

export function usePaymentStatusPolling(paymentId, { enabled = false } = {}) {
  return useQuery({
    queryKey: subscriptionKeys.paymentStatus(paymentId),
    queryFn: ({ signal }) => checkSubscriptionPaymentStatus(paymentId, { signal }),
    enabled: enabled && Boolean(paymentId),
    refetchInterval: (query) => {
      const status = query.state.data?.statut;
      if (status === "SUCCESS" || status === "FAILED") {
        return false;
      }
      return 5_000;
    },
  });
}
