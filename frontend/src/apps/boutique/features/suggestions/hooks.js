import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createSuggestion, fetchSuggestions, toggleSuggestionVote } from "./api.js";

const suggestionKeys = {
  all: ["suggestions"],
  list: (filters) => [...suggestionKeys.all, filters],
};

export function useSuggestions(filters) {
  return useQuery({
    queryKey: suggestionKeys.list(filters),
    queryFn: ({ signal }) => fetchSuggestions({ ...filters, signal }),
  });
}

export function useToggleSuggestionVote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: toggleSuggestionVote,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: suggestionKeys.all }),
  });
}

export function useCreateSuggestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSuggestion,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: suggestionKeys.all }),
  });
}
