import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  Send,
  Shield,
  Store,
  User,
  X,
} from "lucide-react";
import { parseApiError } from "@/core/api/errors.js";
import {
  useReplyToTicket,
  useTicketDetail,
  useTickets,
  useUpdateTicketStatus,
} from "../hooks.js";
import {
  formatTicketDate,
  formatTicketTime,
  getAuthorRoleLabel,
  getTicketCategoryMeta,
  getTicketPriorityMeta,
  getTicketStatusMeta,
  TICKET_CATEGORY_OPTIONS,
  TICKET_PRIORITY_OPTIONS,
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

function formatShopLabel(ticket) {
  const code = ticket?.shopId?.code;
  const nom = ticket?.shopId?.nom ?? ticket?.shopNom ?? ticket?.boutique?.nom ?? "Boutique";
  return code ? `${code} · ${nom}` : nom;
}

function TicketToast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const id = window.setTimeout(onDismiss, 3500);
    return () => window.clearTimeout(id);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      aria-live={toast.type === "error" ? "assertive" : "polite"}
      className={`fixed right-4 top-4 z-[70] flex max-w-sm items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
        toast.type === "error" ? "bg-red-700" : "bg-emerald-700"
      }`}
      role={toast.type === "error" ? "alert" : "status"}
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      <span>{toast.message}</span>
    </div>
  );
}

function TicketDetailPanel({
  selectedTicket,
  replyText,
  setReplyText,
  replyMutation,
  statusMutation,
  onStatusChange,
  onSendReply,
  onClose,
}) {
  if (!selectedTicket) {
    return (
      <div className="flex flex-1 items-center justify-center p-12 text-sm text-slate-400">
        Sélectionnez un ticket pour consulter le fil de discussion.
      </div>
    );
  }

  const cMeta = getTicketCategoryMeta(selectedTicket.categorie);
  const pMeta = getTicketPriorityMeta(selectedTicket.priorite);

  return (
    <>
      <div className="border-b border-slate-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-slate-400">
              {selectedTicket.reference ?? "TICKET"}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${cMeta.cls}`}>
              {cMeta.label}
            </span>
            <span className={`text-xs ${pMeta.cls}`}>{pMeta.label}</span>
            <select
              aria-label="Statut du ticket"
              value={selectedTicket.statut}
              disabled={statusMutation.isPending}
              onChange={(e) => onStatusChange(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-platform-500 focus:outline-none"
            >
              <option value="ouvert">Ouvert</option>
              <option value="en_cours">En cours</option>
              <option value="resolu">Résolu</option>
              <option value="ferme">Fermé</option>
            </select>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
              aria-label="Fermer le ticket"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <h2 className="mt-2 text-lg font-bold text-slate-900">
          {selectedTicket.sujet}
        </h2>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
            <User className="h-3 w-3 text-slate-500" />
            {selectedTicket.auteurNom ?? "Client"} · {getAuthorRoleLabel(selectedTicket.auteurRole)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-platform-50 px-2 py-0.5 font-medium text-platform-700">
            <Store className="h-3 w-3" />
            {formatShopLabel(selectedTicket)}
          </span>
          <span className="text-slate-400">{formatTicketDate(selectedTicket.createdAt)}</span>
        </div>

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
              rep.estSupport ||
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
        onSubmit={onSendReply}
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
  );
}

export default function TicketsPage() {
  const [page, setPage] = useState(1);
  const [statutFilter, setStatutFilter] = useState("");
  const [categorieFilter, setCategorieFilter] = useState("");
  const [prioriteFilter, setPrioriteFilter] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [selectedId, setSelectedId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [search]);

  const { data, isLoading, isFetching } = useTickets({
    page,
    limit: 12,
    statut: statutFilter || undefined,
    categorie: categorieFilter || undefined,
    priorite: prioriteFilter || undefined,
    q: debouncedSearch || undefined,
  });

  const rawTickets = useMemo(() => {
    const list = data?.data?.tickets ?? data?.data ?? data?.tickets ?? [];
    return Array.isArray(list) ? list : [];
  }, [data]);

  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages || 1;
  const totalTickets = pagination?.total ?? rawTickets.length;

  const activeId =
    viewMode === "list"
      ? selectedId ?? rawTickets[0]?._id ?? rawTickets[0]?.id ?? null
      : selectedId;

  const { data: detailData } = useTicketDetail(activeId);
  const replyMutation = useReplyToTicket();
  const statusMutation = useUpdateTicketStatus();

  const selectedTicket = useMemo(() => {
    if (!activeId) return null;
    const fromDetail = detailData?.data?.ticket ?? detailData?.data ?? detailData?.ticket;
    if (fromDetail && (fromDetail._id || fromDetail.id)) return fromDetail;
    return rawTickets.find((t) => (t._id ?? t.id) === activeId) ?? null;
  }, [detailData, rawTickets, activeId]);

  const activeCount = rawTickets.filter(
    (t) => t.statut === "ouvert" || t.statut === "en_cours",
  ).length;

  const handleSendReply = async (e) => {
    e.preventDefault();
    const texte = replyText.trim();
    if (!texte || !activeId) return;
    try {
      await replyMutation.mutateAsync({ id: activeId, texte });
      setReplyText("");
      setToast({ type: "success", message: "Réponse envoyée au client." });
    } catch (error) {
      setToast({ type: "error", message: parseApiError(error).message });
    }
  };

  const handleStatusChange = async (newStatut) => {
    if (!activeId) return;
    try {
      await statusMutation.mutateAsync({ id: activeId, statut: newStatut });
      const label = getTicketStatusMeta(newStatut).label;
      setToast({
        type: "success",
        message: `Statut du ticket mis à jour : ${label}.`,
      });
    } catch (error) {
      setToast({ type: "error", message: parseApiError(error).message });
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Barre d'info + bascule vue */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-500">
          {totalTickets} ticket{totalTickets > 1 ? "s" : ""} · {activeCount} actif{activeCount > 1 ? "s" : ""} sur cette page
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === "list"
                  ? "bg-platform-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
              title="Vue liste détaillée"
            >
              <List className="h-3.5 w-3.5" />
              Liste
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("grid");
                setSelectedId(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === "grid"
                  ? "bg-platform-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
              title="Vue en rectangles (cartes)"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cartes
            </button>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-platform-200 bg-platform-50 px-3.5 py-1.5 text-xs font-medium text-platform-700">
            <Shield className="h-3.5 w-3.5" />
            Données protégées / Accès isolé
          </div>
        </div>
      </div>

      {/* Filtres complets */}
      <div className="card space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par référence, sujet, boutique ou expéditeur..."
              className="h-10 w-full rounded-lg border border-slate-200 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrer par catégorie"
              value={categorieFilter}
              onChange={(e) => {
                setCategorieFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-platform-500 focus:outline-none"
            >
              {TICKET_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrer par priorité"
              value={prioriteFilter}
              onChange={(e) => {
                setPrioriteFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-platform-500 focus:outline-none"
            >
              {TICKET_PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {TICKET_STATUS_TABS.map((tab) => (
              <button
                key={tab.key || "all"}
                type="button"
                onClick={() => {
                  setStatutFilter(tab.key);
                  setPage(1);
                }}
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

          {(statutFilter || categorieFilter || prioriteFilter || search) && (
            <button
              type="button"
              onClick={() => {
                setStatutFilter("");
                setCategorieFilter("");
                setPrioriteFilter("");
                setSearch("");
                setPage(1);
              }}
              className="text-xs font-medium text-platform-700 hover:underline"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      </div>

      {/* Vue Grille (cartes rectangulaires) */}
      {viewMode === "grid" ? (
        <div className="space-y-4">
          {isLoading ? (
            <div className="card p-10 text-center text-sm text-slate-400">
              Chargement des tickets...
            </div>
          ) : rawTickets.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-400">
              Aucun ticket trouvé avec ces filtres.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rawTickets.map((ticket) => {
                const id = ticket._id ?? ticket.id;
                const sMeta = getTicketStatusMeta(ticket.statut);
                const pMeta = getTicketPriorityMeta(ticket.priorite);
                const cMeta = getTicketCategoryMeta(ticket.categorie);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedId(id)}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-platform-400 hover:shadow-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-400">
                          {ticket.reference ?? id.slice(-6)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 font-medium ${cMeta.cls}`}>
                            {cMeta.label}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 font-medium ${sMeta.cls}`}>
                            {sMeta.label}
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-2 line-clamp-2 text-sm font-semibold text-slate-900">
                        {ticket.sujet}
                      </h3>
                      {ticket.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {ticket.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 truncate font-medium text-slate-700">
                          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {ticket.auteurNom ?? "Client"} · {getAuthorRoleLabel(ticket.auteurRole)}
                          </span>
                        </span>
                        <span className={`shrink-0 ${pMeta.cls}`}>{pMeta.label}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-slate-500">
                        <span className="inline-flex items-center gap-1 truncate text-platform-700">
                          <Store className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{formatShopLabel(ticket)}</span>
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatTicketDate(ticket.updatedAt ?? ticket.createdAt)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Drawer / Modal détail en mode Grille */}
          {selectedId && selectedTicket && (
            <div
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
              role="dialog"
            >
              <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <TicketDetailPanel
                  selectedTicket={selectedTicket}
                  replyText={replyText}
                  setReplyText={setReplyText}
                  replyMutation={replyMutation}
                  statusMutation={statusMutation}
                  onStatusChange={handleStatusChange}
                  onSendReply={handleSendReply}
                  onClose={() => setSelectedId(null)}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Split Master-Detail layout (Vue Liste) */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm lg:col-span-5">
            <div className="max-h-[600px] divide-y divide-slate-100 overflow-y-auto">
              {isLoading ? (
                <p className="p-6 text-center text-sm text-slate-400">
                  Chargement des tickets...
                </p>
              ) : rawTickets.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-400">
                  Aucun ticket trouvé.
                </p>
              ) : (
                rawTickets.map((ticket) => {
                  const id = ticket._id ?? ticket.id;
                  const isSelected = id === activeId;
                  const sMeta = getTicketStatusMeta(ticket.statut);
                  const pMeta = getTicketPriorityMeta(ticket.priorite);
                  const cMeta = getTicketCategoryMeta(ticket.categorie);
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
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-mono text-slate-400">
                            {ticket.reference ?? id.slice(-6)}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 font-medium ${cMeta.cls}`}>
                            {cMeta.label}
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
                          <span className="font-medium text-slate-700">
                            {ticket.auteurNom ?? "Client"}
                          </span>{" "}
                          ({getAuthorRoleLabel(ticket.auteurRole)}) ·{" "}
                          <span className="text-platform-700">{formatShopLabel(ticket)}</span>
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white shadow-sm lg:col-span-7">
            <TicketDetailPanel
              selectedTicket={selectedTicket}
              replyText={replyText}
              setReplyText={setReplyText}
              replyMutation={replyMutation}
              statusMutation={statusMutation}
              onStatusChange={handleStatusChange}
              onSendReply={handleSendReply}
            />
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-slate-500">
          <span>
            {totalTickets} ticket{totalTickets > 1 ? "s" : ""} · Page{" "}
            <strong className="text-slate-700">{page}</strong> sur{" "}
            <strong className="text-slate-700">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Précédent
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isFetching}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Suivant
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <TicketToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
