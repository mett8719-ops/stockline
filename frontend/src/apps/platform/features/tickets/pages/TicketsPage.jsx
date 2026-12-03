import { useMemo, useState } from "react";
import { ChevronRight, Search, Send, Shield, X } from "lucide-react";
import {
  useReplyToTicket,
  useTicketDetail,
  useTickets,
  useUpdateTicketStatus,
} from "../hooks.js";
import {
  formatTicketDate,
  formatTicketTime,
  getTicketPriorityMeta,
  getTicketStatusMeta,
  TICKET_STATUS_TABS,
} from "../schemas.js";

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "DK"
  );
}

export default function TicketsPage() {
  const [statutFilter, setStatutFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [replyText, setReplyText] = useState("");

  const { data, isLoading } = useTickets({
    limit: 50,
    statut: statutFilter || undefined,
  });

  const rawTickets = useMemo(() => {
    const list = data?.data?.tickets ?? data?.data ?? data?.tickets ?? [];
    return Array.isArray(list) ? list : [];
  }, [data]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rawTickets;
    return rawTickets.filter((t) => {
      const ref = (t.reference ?? "").toLowerCase();
      const subj = (t.sujet ?? "").toLowerCase();
      const shop = (t.shopNom ?? t.boutique?.nom ?? "").toLowerCase();
      return ref.includes(q) || subj.includes(q) || shop.includes(q);
    });
  }, [rawTickets, search]);

  const activeId = selectedId ?? filteredTickets[0]?._id ?? filteredTickets[0]?.id ?? null;

  const { data: detailData } = useTicketDetail(activeId);
  const replyMutation = useReplyToTicket();
  const statusMutation = useUpdateTicketStatus();

  const selectedTicket = useMemo(() => {
    const fromDetail = detailData?.data?.ticket ?? detailData?.data ?? detailData?.ticket;
    if (fromDetail && (fromDetail._id || fromDetail.id)) return fromDetail;
    return filteredTickets.find((t) => (t._id ?? t.id) === activeId) ?? null;
  }, [detailData, filteredTickets, activeId]);

  const activeCount = rawTickets.filter(
    (t) => t.statut === "ouvert" || t.statut === "en_cours",
  ).length;

  const handleSendReply = async (e) => {
    e.preventDefault();
    const texte = replyText.trim();
    if (!texte || !activeId) return;
    await replyMutation.mutateAsync({ id: activeId, texte });
    setReplyText("");
  };

  const handleStatusChange = async (newStatut) => {
    if (!activeId) return;
    await statusMutation.mutateAsync({ id: activeId, statut: newStatut });
  };

  return (
    <div className="mx-auto max-w-7xl p-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tickets Support</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Demandes de toutes les boutiques · {activeCount} actifs
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-platform-200 bg-platform-50 px-3.5 py-1.5 text-xs font-medium text-platform-700">
          <Shield className="h-3.5 w-3.5" />
          Données protégées / Accès isolé
        </div>
      </div>

      {/* Split Master-Detail layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left list */}
        <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm lg:col-span-5">
          <div className="space-y-3 border-b border-slate-100 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un ticket, une boutique..."
                className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {TICKET_STATUS_TABS.map((tab) => (
                <button
                  key={tab.key || "all"}
                  type="button"
                  onClick={() => setStatutFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    statutFilter === tab.key
                      ? "bg-platform-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[600px] divide-y divide-slate-100 overflow-y-auto">
            {isLoading ? (
              <p className="p-6 text-center text-sm text-slate-400">
                Chargement des tickets...
              </p>
            ) : filteredTickets.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-400">
                Aucun ticket trouvé.
              </p>
            ) : (
              filteredTickets.map((ticket) => {
                const id = ticket._id ?? ticket.id;
                const isSelected = id === activeId;
                const sMeta = getTicketStatusMeta(ticket.statut);
                const pMeta = getTicketPriorityMeta(ticket.priorite);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedId(id)}
                    className={`flex w-full items-center justify-between gap-3 p-4 text-left transition ${
                      isSelected ? "bg-platform-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-slate-400">
                          {ticket.reference ?? id.slice(-6)}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 font-medium ${sMeta.cls}`}>
                          {sMeta.label}
                        </span>
                        <span className={pMeta.cls}>{pMeta.label}</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                        {ticket.sujet}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {ticket.shopNom ?? ticket.boutique?.nom ?? "Boutique"} ·{" "}
                        {formatTicketDate(ticket.updatedAt ?? ticket.createdAt)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right detail + conversation */}
        <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white shadow-sm lg:col-span-7">
          {!selectedTicket ? (
            <div className="flex flex-1 items-center justify-center p-12 text-sm text-slate-400">
              Sélectionnez un ticket pour consulter le fil de discussion.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">
                      {selectedTicket.reference ?? "TICKET"}
                    </span>
                    <select
                      aria-label="Statut du ticket"
                      value={selectedTicket.statut}
                      disabled={statusMutation.isPending}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-platform-500 focus:outline-none"
                    >
                      <option value="ouvert">Ouvert</option>
                      <option value="en_cours">En cours</option>
                      <option value="resolu">Résolu</option>
                      <option value="ferme">Fermé</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h2 className="mt-2 text-lg font-bold text-slate-900">
                  {selectedTicket.sujet}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedTicket.auteurNom ?? "Admin boutique"} ·{" "}
                  {selectedTicket.shopNom ?? selectedTicket.boutique?.nom ?? "Boutique"} ·{" "}
                  {formatTicketDate(selectedTicket.createdAt)}
                </p>

                {selectedTicket.description && (
                  <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                    {selectedTicket.description}
                  </p>
                )}
              </div>

              {/* Conversation thread */}
              <div className="flex-1 space-y-4 overflow-y-auto p-5" style={{ maxHeight: 380 }}>
                {(selectedTicket.reponses ?? []).length === 0 ? (
                  <p className="text-center text-xs text-slate-400">
                    Aucune réponse pour le moment. Répondez ci-dessous en tant que Support Stockline.
                  </p>
                ) : (
                  (selectedTicket.reponses ?? []).map((rep, idx) => {
                    const isPlatform =
                      rep.estPlateforme ||
                      rep.auteurNom === "Support Stockline" ||
                      rep.role === "super_admin" ||
                      rep.role === "support_agent";
                    return (
                      <div
                        key={rep._id ?? idx}
                        className={`flex items-start gap-3 ${isPlatform ? "flex-row-reverse" : ""}`}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                            isPlatform
                              ? "bg-platform-600 text-white"
                              : "bg-slate-600 text-white"
                          }`}
                        >
                          {isPlatform ? "SS" : getInitials(rep.auteurNom)}
                        </div>
                        <div className={`max-w-[78%] ${isPlatform ? "text-right" : ""}`}>
                          <p className="mb-1 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {rep.auteurNom ?? (isPlatform ? "Support Stockline" : "Admin boutique")}
                            </span>{" "}
                            · {formatTicketTime(rep.createdAt ?? rep.date)}
                          </p>
                          <div
                            className={`rounded-2xl px-4 py-2.5 text-sm ${
                              isPlatform
                                ? "bg-platform-600 text-white"
                                : "border border-slate-200 bg-white text-slate-800"
                            }`}
                          >
                            {rep.texte ?? rep.message}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply box */}
              <form
                onSubmit={handleSendReply}
                className="flex items-end gap-3 border-t border-slate-100 p-4"
              >
                <textarea
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Répondre en tant que Support Stockline..."
                  className="flex-1 resize-none rounded-xl border border-slate-200 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || replyMutation.isPending}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-platform-600 text-white transition hover:bg-platform-700 disabled:opacity-40"
                  aria-label="Envoyer la réponse"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
