import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchTicketById,
  fetchTickets,
  replyToTicket,
  updateTicketStatus,
} from "./api.js";

export function useTickets(params = {}) {
  return useQuery({
    queryKey: ["platform", "tickets", params],
    queryFn: () => fetchTickets(params),
    staleTime: 20_000,
  });
}

export function useTicketDetail(id) {
  return useQuery({
    queryKey: ["platform", "tickets", "detail", id],
    queryFn: () => fetchTicketById(id),
    enabled: Boolean(id),
    staleTime: 10_000,
  });
}

export function useReplyToTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: replyToTicket,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["platform", "tickets"] });
      queryClient.invalidateQueries({
        queryKey: ["platform", "tickets", "detail", variables.id],
      });
    },
  });
}

export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateTicketStatus,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["platform", "tickets"] });
      queryClient.invalidateQueries({
        queryKey: ["platform", "tickets", "detail", variables.id],
      });
    },
  });
}
