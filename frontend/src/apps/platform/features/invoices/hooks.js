import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchInvoices, remindInvoice } from "./api.js";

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
