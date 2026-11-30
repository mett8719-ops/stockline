import { useQuery } from "@tanstack/react-query";
import { fetchOverview, fetchAnalytics } from "./api.js";

export function useOverview() {
  return useQuery({
    queryKey: ["platform", "overview"],
    queryFn: fetchOverview,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

export function useAnalytics(jours = 30) {
  return useQuery({
    queryKey: ["platform", "analytics", jours],
    queryFn: () => fetchAnalytics(jours),
    staleTime: 5 * 60_000,
  });
}
