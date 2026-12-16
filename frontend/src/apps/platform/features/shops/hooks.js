import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeShopPlan,
  createShop,
  fetchPlatformPlans,
  fetchShopDetail,
  fetchShops,
  importShops,
  updateShop,
  updateShopStatus,
} from "./api.js";

export const shopKeys = {
  all: ["platform", "shops"],
  list: (filters) => ["platform", "shops", "list", filters],
  detail: (id) => ["platform", "shops", "detail", id],
  plans: ["platform", "plans"],
};

export function useShops(filters = {}) {
  return useQuery({
    queryKey: shopKeys.list(filters),
    queryFn: ({ signal }) => fetchShops({ ...filters, signal }),
  });
}

export function useShopDetail(id) {
  return useQuery({
    queryKey: shopKeys.detail(id),
    queryFn: ({ signal }) => fetchShopDetail(id, { signal }),
    enabled: Boolean(id),
  });
}

export function usePlatformPlans() {
  return useQuery({
    queryKey: shopKeys.plans,
    queryFn: ({ signal }) => fetchPlatformPlans({ signal }),
  });
}

export function useUpdateShopStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateShopStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopKeys.all });
    },
  });
}

export function useChangeShopPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeShopPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopKeys.all });
    },
  });
}

export function useCreateShop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createShop,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopKeys.all });
    },
  });
}

export function useUpdateShop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateShop,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopKeys.all });
    },
  });
}

export function useImportShops() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: importShops,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopKeys.all });
    },
  });
}
