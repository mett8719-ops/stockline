import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createInvoice, fetchInvoices, remindInvoice, updateInvoiceStatus } from "./api.js";

export function useInvoices(params = {}) {
  return useQuery({
    queryKey: ["platform", "invoices", params],
    queryFn: () => fetchInvoices(params),
    staleTime: 30_000,
  });
}

export function useRemindInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: remindInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform", "invoices"] });
    },
  });
}

export function useCreateInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform", "invoices"] });
    },
  });
}

export function useUpdateInvoiceStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateInvoiceStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform", "invoices"] });
    },
  });
}
