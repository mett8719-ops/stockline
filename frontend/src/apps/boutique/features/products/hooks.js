import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authStore } from "@/core/store/authStore.js";
import {
  createCategory,
  createProduct,
  createUnit,
  deactivateProduct,
  fetchCategories,
  fetchProducts,
  fetchUnits,
  importProducts,
  updateProduct,
} from "./api.js";

const productKeys = {
  all: ["products"],
  list: (filters) => [...productKeys.all, filters],
  categories: ["categories"],
  units: ["units"],
};

export function useProducts(filters, { enabled = true } = {}) {
  return useQuery({
    queryKey: productKeys.list(filters),
    queryFn: ({ signal }) => fetchProducts({ ...filters, signal }),
    placeholderData: (previousData) => previousData,
    enabled,
  });
}

export function useProductCategories() {
  return useQuery({
    queryKey: productKeys.categories,
    queryFn: fetchCategories,
  });
}

export function useProductUnits() {
  return useQuery({
    queryKey: productKeys.units,
    queryFn: fetchUnits,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: productKeys.categories });
    },
  });
}

export function useCreateUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUnit,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: productKeys.units });
    },
  });
}

export function useDeactivateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deactivateProduct,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
        queryClient.invalidateQueries({ queryKey: productKeys.categories }),
      ]);
    },
  });
}

export function useSaveProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, product }) =>
      productId
        ? updateProduct({ productId, product })
        : createProduct(product),
    onSuccess: async (_data, variables) => {
      if (!variables.productId) {
        authStore.getState().markOnboardingStepComplete("premierProduit");
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
        queryClient.invalidateQueries({ queryKey: productKeys.categories }),
      ]);
    },
  });
}

export function useImportProducts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: importProducts,
    onSuccess: async (report) => {
      if (report.crees > 0) {
        authStore.getState().markOnboardingStepComplete("premierProduit");
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
        queryClient.invalidateQueries({ queryKey: productKeys.categories }),
      ]);
    },
  });
}
