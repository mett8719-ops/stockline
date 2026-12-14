import { useState } from "react";
import { ArrowBigUp, Lightbulb, MessageSquareText, Plus, X } from "lucide-react";
import Button from "@/components/ui/Button.jsx";
import EmptyState from "@/components/ui/EmptyState.jsx";
import ErrorState from "@/components/ui/ErrorState.jsx";
import Skeleton from "@/components/ui/Skeleton.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { formatDateTime } from "@/core/utils/formatDate.js";
import {
  suggestionModules,
  suggestionStatuses,
} from "../schemas.js";
import {
  useCreateSuggestion,
  useSuggestions,
  useToggleSuggestionVote,
} from "../hooks.js";

const pageSize = 20;

const statusStyles = {
  en_attente: "bg-slate-100 text-slate-700",
  en_analyse: "bg-blue-100 text-blue-800",
  planifie: "bg-violet-100 text-violet-800",
  livre: "bg-emerald-100 text-emerald-800",
  refuse: "bg-rose-100 text-rose-800",
};

function SuggestionsSkeleton() {
  return (
    <div aria-label="Chargement des suggestions" className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton className="h-48 w-full" key={index} variant="rectangular" />
      ))}
    </div>
  );
}

function SuggestionCard({ suggestion, isVoting, onVote }) {
  const suggestionId = suggestion._id ?? suggestion.id;
  const teamResponse = suggestion.reponseEquipe?.texte?.trim();

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold leading-6 text-slate-900">
              {suggestion.titre}
            </h2>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                statusStyles[suggestion.statut]
              }`}
            >
              {suggestionStatuses[suggestion.statut]}
            </span>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {suggestion.description}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium">
              {suggestionModules[suggestion.module]}
            </span>
            {suggestion.auteurNom && <span>Proposée par {suggestion.auteurNom}</span>}
            {suggestion.createdAt && (
              <time dateTime={suggestion.createdAt}>
                {formatDateTime(suggestion.createdAt)}
              </time>
            )}
          </div>

          {teamResponse && (
            <section
              aria-label="Réponse de l'équipe"
              className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <MessageSquareText aria-hidden="true" className="h-4 w-4" />
                Réponse de l'équipe
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-emerald-900">
                {teamResponse}
              </p>
              {(suggestion.reponseEquipe.auteurNom || suggestion.reponseEquipe.date) && (
                <p className="mt-2 text-xs text-emerald-700">
                  {suggestion.reponseEquipe.auteurNom}
                  {suggestion.reponseEquipe.auteurNom && suggestion.reponseEquipe.date && " · "}
                  {suggestion.reponseEquipe.date &&
                    formatDateTime(suggestion.reponseEquipe.date)}
                </p>
              )}
            </section>
          )}
        </div>

        <Button
          aria-label={`${suggestion.aVote ? "Retirer le vote" : "Voter"} : ${
            suggestion.titre
          } (${suggestion.nombreVotes} votes)`}
          aria-pressed={suggestion.aVote}
          className={`min-w-[4.5rem] shrink-0 flex-col gap-0.5 px-3 py-2 ${
            suggestion.aVote
              ? "border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100"
              : ""
          }`}
          disabled={isVoting}
          isLoading={isVoting}
          onClick={() => onVote(suggestionId)}
          title={suggestion.aVote ? "Retirer votre vote" : "Voter pour cette suggestion"}
          variant="secondary"
        >
          {!isVoting && (
            <ArrowBigUp aria-hidden="true" className="h-5 w-5" />
          )}
          <span className="text-sm font-bold">{suggestion.nombreVotes}</span>
          <span className="text-[11px] font-medium">
            {suggestion.aVote ? "Voté" : "Voter"}
          </span>
        </Button>
      </div>
    </article>
  );
}

export default function SuggestionsPage() {
  const [module, setModule] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitre, setNewTitre] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newModule, setNewModule] = useState("autre");
  const [createError, setCreateError] = useState("");
  const suggestionsQuery = useSuggestions({
    page,
    limit: pageSize,
    module: module || undefined,
  });
  const voteMutation = useToggleSuggestionVote();
  const createMutation = useCreateSuggestion();
  const data = suggestionsQuery.data;
  const queryError = suggestionsQuery.error
    ? parseApiError(suggestionsQuery.error).message
    : "";
  const voteError = voteMutation.error
    ? parseApiError(voteMutation.error).message
    : "";

  function selectModule(event) {
    setModule(event.target.value);
    setPage(1);
  }

  async function handleCreateSuggestion(event) {
    event.preventDefault();
    setCreateError("");
    if (newTitre.trim().length < 3) {
      setCreateError("Le titre doit contenir au moins 3 caractères.");
      return;
    }
    if (newDescription.trim().length < 10) {
      setCreateError("La description doit contenir au moins 10 caractères.");
      return;
    }
    try {
      await createMutation.mutateAsync({
        titre: newTitre.trim(),
        description: newDescription.trim(),
        module: newModule,
      });
      setNewTitre("");
      setNewDescription("");
      setNewModule("autre");
      setModalOpen(false);
    } catch (error) {
      setCreateError(parseApiError(error).message);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-700">
            Amélioration continue
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Boîte à suggestions
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            Votez pour les idées qui aideront le plus votre équipe. Les
            suggestions les plus soutenues apparaissent en premier.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="w-full sm:w-56">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Filtrer par module
            </span>
            <select
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              onChange={selectModule}
              value={module}
            >
              <option value="">Tous les modules</option>
              {Object.entries(suggestionModules).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Button
            className="min-h-11"
            onClick={() => {
              setCreateError("");
              setModalOpen(true);
            }}
            type="button"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Nouvelle suggestion
          </Button>
        </div>
      </header>

      {voteError && (
        <p
          aria-live="assertive"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {voteError}
        </p>
      )}

      {suggestionsQuery.isError && !data ? (
        <ErrorState
          description={queryError}
          onRetry={() => suggestionsQuery.refetch()}
          title="Impossible de charger les suggestions"
        />
      ) : suggestionsQuery.isPending ? (
        <SuggestionsSkeleton />
      ) : (
        <>
          {suggestionsQuery.isError && (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
              Les suggestions affichées peuvent être périmées.{" "}
              <button
                className="font-semibold underline underline-offset-2"
                onClick={() => suggestionsQuery.refetch()}
                type="button"
              >
                Réessayer
              </button>
            </p>
          )}
          <div className="flex items-center justify-between text-sm text-slate-500">
            <p aria-live="polite">
              {data.meta.total} suggestion{data.meta.total === 1 ? "" : "s"}
              {module && ` · ${suggestionModules[module]}`}
            </p>
            {voteMutation.isPending && (
              <p role="status">Mise à jour du vote…</p>
            )}
          </div>

          {data.suggestions.length === 0 ? (
            <EmptyState
              description={
                module
                  ? "Aucune suggestion pour ce module."
                  : "Les suggestions de votre équipe apparaîtront ici."
              }
              icon={<Lightbulb aria-hidden="true" className="h-6 w-6" />}
              title="Aucune suggestion"
            />
          ) : (
            <div className="space-y-4">
              {data.suggestions.map((suggestion) => {
                const suggestionId = suggestion._id ?? suggestion.id;
                return (
                  <SuggestionCard
                    isVoting={
                      voteMutation.isPending &&
                      voteMutation.variables === suggestionId
                    }
                    key={suggestionId}
                    onVote={() => voteMutation.mutate(suggestionId)}
                    suggestion={suggestion}
                  />
                );
              })}
            </div>
          )}

          {data.meta.totalPages > 1 && (
            <footer className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Page {data.meta.page} sur {data.meta.totalPages}
              </p>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <Button
                  disabled={page <= 1 || suggestionsQuery.isFetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  variant="secondary"
                >
                  Précédent
                </Button>
                <Button
                  disabled={
                    page >= data.meta.totalPages || suggestionsQuery.isFetching
                  }
                  onClick={() => setPage((current) => current + 1)}
                  variant="secondary"
                >
                  Suivant
                </Button>
              </div>
            </footer>
          )}
        </>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">Nouvelle suggestion</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSuggestion} className="space-y-4 p-6">
              {createError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                  {createError}
                </p>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="sug-title">
                  Titre
                </label>
                <input
                  id="sug-title"
                  type="text"
                  maxLength={200}
                  required
                  value={newTitre}
                  onChange={(e) => setNewTitre(e.target.value)}
                  placeholder="Ex : Rappel automatique des clients en retard"
                  className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="sug-module">
                  Module concerné
                </label>
                <select
                  id="sug-module"
                  value={newModule}
                  onChange={(e) => setNewModule(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                >
                  {Object.entries(suggestionModules).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="sug-desc">
                  Description
                </label>
                <textarea
                  id="sug-desc"
                  rows={4}
                  maxLength={2000}
                  required
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Expliquez le besoin et comment cela aiderait votre équipe..."
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  isLoading={createMutation.isPending}
                >
                  Publier
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
