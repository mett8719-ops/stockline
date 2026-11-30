import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createPlan, fetchPlans, updatePlan } from "./api.js";

export const planKeys = {
  all: ["platform", "plans"],
};

export function usePlans() {
  return useQuery({
    queryKey: planKeys.all,
    queryFn: ({ signal }) => fetchPlans({ signal }),
  });
}

export function useCreatePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all });
    },
  });
}

export function useUpdatePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updatePlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all });
    },
  });
}
