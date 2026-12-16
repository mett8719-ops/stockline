import { useQuery } from "@tanstack/react-query";
import apiClient from "@/core/api/client.js";
import { useAuth } from "./useAuth.js";

export const ACTIVE_FEATURES_QUERY_KEY = ["features", "active"];

/**
 * Récupère les feature flags actifs pour l'utilisateur/boutique connecté.
 * Retourne un dictionnaire `{ cle: boolean }`.
 * Tant que la requête est en cours ou en cas d'indisponibilité réseau,
 * `isFeatureEnabled(cle, defaultValue)` renvoie `defaultValue`.
 */
export function useActiveFeatures() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ACTIVE_FEATURES_QUERY_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get("/features");
      return data?.data ?? data ?? {};
    },
    enabled: Boolean(user),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const features = query.data || {};

  function isFeatureEnabled(key, defaultValue = true) {
    if (!query.isSuccess) return defaultValue;
    if (Object.prototype.hasOwnProperty.call(features, key)) {
      return Boolean(features[key]);
    }
    return false;
  }

  return {
    ...query,
    features,
    isFeatureEnabled,
  };
}
