import apiClient from "@/core/api/client.js";

export async function fetchTickets(params = {}) {
  const cleanParams = {};
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;
  if (params.statut) cleanParams.statut = params.statut;
  if (params.priorite) cleanParams.priorite = params.priorite;

  const { data } = await apiClient.get("/tickets", { params: cleanParams });
  return data;
}

export async function fetchTicketById(id) {
  const { data } = await apiClient.get(`/tickets/${encodeURIComponent(id)}`);
  return data;
}

export async function replyToTicket({ id, texte }) {
  const { data } = await apiClient.post(`/tickets/${encodeURIComponent(id)}/reply`, {
    texte,
  });
  return data;
}

export async function updateTicketStatus({ id, statut }) {
  const { data } = await apiClient.patch(`/tickets/${encodeURIComponent(id)}/status`, {
    statut,
  });
  return data;
}
