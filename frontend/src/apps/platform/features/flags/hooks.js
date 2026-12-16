import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ACTIVE_FEATURES_QUERY_KEY } from "@/core/hooks/useActiveFeatures.js";
import { fetchFeatureFlags, upsertFeatureFlag } from "./api.js";

const featureFlagKeys = {
  all: ["platform", "feature-flags"],
};

export function useFeatureFlags() {
  return useQuery({
    queryKey: featureFlagKeys.all,
    queryFn: fetchFeatureFlags,
  });
}

export function useUpsertFeatureFlag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: upsertFeatureFlag,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: featureFlagKeys.all }),
        queryClient.invalidateQueries({ queryKey: ACTIVE_FEATURES_QUERY_KEY }),
      ]);
    },
  });
}
