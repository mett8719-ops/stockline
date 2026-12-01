import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSupplierPurchase,
  fetchSupplier,
  fetchSuppliers,
} from "./api.js";

const supplierKeys = {
  all: ["suppliers"],
  list: (filters) => [...supplierKeys.all, "list", filters],
  detail: (supplierId) => [...supplierKeys.all, "detail", supplierId],
};

export function useSuppliers(filters) {
  return useQuery({
    queryKey: supplierKeys.list(filters),
    queryFn: ({ signal }) => fetchSuppliers({ ...filters, signal }),
    placeholderData: (previousData) => previousData,
  });
}

export function useSupplier(supplierId) {
  return useQuery({
    queryKey: supplierKeys.detail(supplierId),
    queryFn: ({ signal }) => fetchSupplier(supplierId, { signal }),
    enabled: Boolean(supplierId),
  });
}

export function useCreateSupplierPurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSupplierPurchase,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: supplierKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["stock"] }),
        queryClient.invalidateQueries({ queryKey: ["inventories"] }),
        queryClient.invalidateQueries({ queryKey: ["treasury"] }),
        queryClient.invalidateQueries({ queryKey: ["reports"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    },
  });
}
