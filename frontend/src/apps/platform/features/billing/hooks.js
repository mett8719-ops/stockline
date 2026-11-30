import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkPaymentStatus,
  fetchBillingOverview,
  fetchInvoices,
  initiatePayment,
  sendPaymentReminder,
} from "./api.js";

export const billingKeys = {
  overview: ["platform", "billing", "overview"],
  invoices: (filters) => ["platform", "billing", "invoices", filters],
};

export function useBillingOverview() {
  return useQuery({
    queryKey: billingKeys.overview,
    queryFn: ({ signal }) => fetchBillingOverview({ signal }),
    refetchInterval: 60_000, // rafraîchit les KPIs toutes les 60s
  });
}

export function useInvoices(filters = {}) {
  return useQuery({
    queryKey: billingKeys.invoices(filters),
    queryFn: ({ signal }) => fetchInvoices({ ...filters, signal }),
  });
}

export function useSendReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendPaymentReminder,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["platform", "billing"] }),
  });
}

export function useInitiatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: initiatePayment,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["platform", "billing"] }),
  });
}

export function useCheckPaymentStatus(paymentId, { enabled = false } = {}) {
  return useQuery({
    queryKey: ["platform", "billing", "payment", paymentId, "status"],
    queryFn: ({ signal }) => checkPaymentStatus(paymentId, { signal }),
    enabled: enabled && Boolean(paymentId),
    refetchInterval: enabled ? 5_000 : false,
  });
}
