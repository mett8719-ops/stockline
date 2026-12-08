import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Headset,
  MessageSquare,
  Plus,
  Send,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import Button from "@/components/ui/Button.jsx";
import EmptyState from "@/components/ui/EmptyState.jsx";
import ErrorState from "@/components/ui/ErrorState.jsx";
import Skeleton from "@/components/ui/Skeleton.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { formatDateTime } from "@/core/utils/formatDate.js";
import { useAuth } from "@/core/hooks/useAuth.js";
import {
  useConversationMessages,
  useConversationRealtime,
  useConversations,
  useCreateSupportConversation,
  useSendMessage,
} from "../hooks.js";

function getId(value) {
  return String(value?._id ?? value?.id ?? value);
}

function getConversationTitle(conversation, isPlatform) {
  if (isPlatform) return conversation.shopNom || conversation.titre || "Support boutique";
  if (conversation.type === "support") return "Support Stockline";
  if (conversation.titre) return conversation.titre;
  const names = conversation.participants
    .map((participant) => participant?.nom)
    .filter(Boolean);
  return names.join(", ") || "Conversation";
}

function ConversationsSkeleton() {
  return (
    <div aria-label="Chargement des conversations" className="space-y-2 p-3">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton className="h-[4.5rem] w-full" key={index} />
      ))}
    </div>
  );
}

function ThreadSkeleton() {
  return (
    <div aria-label="Chargement des messages" className="space-y-4 p-5">
      <Skeleton className="h-16 w-3/4" variant="rectangular" />
      <Skeleton className="ml-auto h-16 w-2/3" variant="rectangular" />
      <Skeleton className="h-16 w-1/2" variant="rectangular" />
    </div>
  );
}

function ConversationList({
  conversations,
  isPlatform,
  selectedId,
  onSelect,
  page,
  pageMeta,
  isFetching,
  onPageChange,
}) {
  return (
    <aside
      aria-label="Conversations"
      className="flex min-h-0 flex-col border-r border-slate-200 bg-white"
    >
      <div className="border-b border-slate-100 px-4 py-4">
        <h2 className="font-semibold text-slate-900">Conversations</h2>
        <p className="mt-1 text-xs text-slate-500">
          {isPlatform ? "Boîte de réception du support" : "Messages de votre équipe et du support"}
        </p>
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto p-2">
        {conversations.map((conversation) => {
          const id = getId(conversation);
          const isSelected = id === selectedId;
          const title = getConversationTitle(conversation, isPlatform);
          const preview = conversation.dernierMessage?.texte || "Aucun message";

          return (
            <button
              aria-current={isSelected ? "page" : undefined}
              className={`mb-1 flex w-full items-start gap-3 rounded-xl p-3 text-left transition ${
                isSelected
                  ? "bg-brand-50 ring-1 ring-brand-100"
                  : "hover:bg-slate-50"
              }`}
              key={id}
              onClick={() => onSelect(id)}
              type="button"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                {conversation.type === "support" ? (
                  <Headset aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <MessageSquare aria-hidden="true" className="h-5 w-5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {title}
                  </span>
                  {conversation.nonLus > 0 && (
                    <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white">
                      {conversation.nonLus > 99 ? "99+" : conversation.nonLus}
                    </span>
                  )}
                </span>
                <span className="mt-1 block truncate text-xs text-slate-500">
                  {conversation.dernierMessage?.auteurNom
                    ? `${conversation.dernierMessage.auteurNom} : `
                    : ""}
                  {preview}
                </span>
              </span>
            </button>
          );
        })}
      </nav>
      {pageMeta?.totalPages > 1 && (
        <footer className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
          <span>
            Page {page} / {pageMeta.totalPages}
          </span>
          <span className="flex gap-1">
            <button
              aria-label="Page précédente"
              className="rounded px-2 py-1 hover:bg-slate-100 disabled:opacity-40"
              disabled={page <= 1 || isFetching}
              onClick={() => onPageChange(page - 1)}
              type="button"
            >
              ‹
            </button>
            <button
              aria-label="Page suivante"
              className="rounded px-2 py-1 hover:bg-slate-100 disabled:opacity-40"
              disabled={page >= pageMeta.totalPages || isFetching}
              onClick={() => onPageChange(page + 1)}
              type="button"
            >
              ›
            </button>
          </span>
        </footer>
      )}
    </aside>
  );
}

function MessageThread({ conversation, isPlatform, userId }) {
  const [draft, setDraft] = useState("");
  const bottomRef = useRef(null);
  const conversationId = getId(conversation);
  const messagesQuery = useConversationMessages(conversationId);
  const sendMutation = useSendMessage(conversationId);
  useConversationRealtime(conversationId);

  const messages = useMemo(
    () => [...(messagesQuery.data?.pages ?? [])].reverse().flatMap((page) => page.messages),
    [messagesQuery.data],
  );
  const error = messagesQuery.error ?? sendMutation.error;
  const errorMessage = error ? parseApiError(error).message : "";
  const isSupport = conversation.type === "support";
  const title = getConversationTitle(conversation, isPlatform);
  const canSend = draft.trim().length > 0 && draft.trim().length <= 4000;
  const latestMessageId = messages.length ? getId(messages[messages.length - 1]) : null;
  const previousLatestMessageId = useRef(null);

  useEffect(() => {
    if (latestMessageId && latestMessageId !== previousLatestMessageId.current) {
      bottomRef.current?.scrollIntoView({ block: "end" });
    }
    previousLatestMessageId.current = latestMessageId;
  }, [latestMessageId]);

  function submitMessage(event) {
    event.preventDefault();
    const texte = draft.trim();
    if (!texte || texte.length > 4000 || sendMutation.isPending) return;
    sendMutation.mutate(texte, { onSuccess: () => setDraft("") });
  }

  return (
    <section aria-label={`Fil de discussion : ${title}`} className="flex min-h-0 flex-1 flex-col bg-slate-50">
      <header className="flex min-h-[4.5rem] items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          {isSupport ? (
            <Headset aria-hidden="true" className="h-5 w-5" />
          ) : (
            <MessageSquare aria-hidden="true" className="h-5 w-5" />
          )}
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">
            {isSupport ? "Support Stockline" : "Messagerie interne"}
          </p>
        </div>
      </header>

      {isPlatform && isSupport && (
        <div
          aria-label="Limite d'accès support"
          className="flex items-start gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:px-6"
          role="note"
        >
          <Building2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Échange de support uniquement. Cette conversation ne donne aucun
            accès aux données commerciales de la boutique.
          </p>
        </div>
      )}

      {errorMessage && (
        <p
          aria-live="assertive"
          className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-6"
          role="alert"
        >
          {errorMessage}
        </p>
      )}

      {messagesQuery.isError && !messagesQuery.data ? (
        <ErrorState
          className="flex-1"
          description={errorMessage}
          onRetry={() => messagesQuery.refetch()}
          title="Impossible de charger les messages"
        />
      ) : messagesQuery.isPending ? (
        <div className="flex-1">
          <ThreadSkeleton />
        </div>
      ) : messages.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            description="Envoyez un message pour démarrer la conversation."
            icon={<MessageSquare aria-hidden="true" className="h-6 w-6" />}
            title="Aucun message"
          />
        </div>
      ) : (
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
          {messagesQuery.hasNextPage && (
            <div className="text-center">
              <Button
                disabled={messagesQuery.isFetchingNextPage}
                isLoading={messagesQuery.isFetchingNextPage}
                onClick={() => messagesQuery.fetchNextPage()}
                variant="secondary"
              >
                Charger les messages précédents
              </Button>
            </div>
          )}
          {messages.map((message) => {
            const isOwnMessage = String(message.auteurId) === String(userId);
            return (
              <article
                className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                key={getId(message)}
              >
                <div
                  className={`max-w-[min(85%,38rem)] rounded-2xl px-4 py-3 shadow-sm ${
                    isOwnMessage
                      ? "rounded-br-md bg-brand-600 text-white"
                      : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  {!isOwnMessage && (
                    <p className="mb-1 text-xs font-semibold text-brand-700">
                      {message.auteurNom}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                    {message.texte}
                  </p>
                  {message.createdAt && (
                    <time
                      className={`mt-1 block text-right text-[11px] ${
                        isOwnMessage ? "text-brand-100" : "text-slate-400"
                      }`}
                      dateTime={message.createdAt}
                    >
                      {formatDateTime(message.createdAt)}
                    </time>
                  )}
                </div>
              </article>
            );
          })}
          <div ref={bottomRef} />
        </div>
      )}

      <form
        className="border-t border-slate-200 bg-white p-3 sm:p-4"
        onSubmit={submitMessage}
      >
        <label className="sr-only" htmlFor="messaging-draft">
          Votre message
        </label>
        <div className="flex items-end gap-2">
          <textarea
            className="min-h-11 max-h-36 min-w-0 flex-1 resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50"
            disabled={sendMutation.isPending}
            id="messaging-draft"
            maxLength={4000}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Écrire un message…"
            rows={1}
            value={draft}
          />
          <Button
            aria-label="Envoyer le message"
            className="h-11 w-11 shrink-0 px-0"
            disabled={!canSend || sendMutation.isPending}
            isLoading={sendMutation.isPending}
            type="submit"
          >
            {!sendMutation.isPending && (
              <Send aria-hidden="true" className="h-4 w-4" />
            )}
          </Button>
        </div>
        <p className="mt-1.5 text-right text-[11px] text-slate-400">
          {draft.length} / 4000
        </p>
      </form>
    </section>
  );
}

export default function MessagingPage() {
  const location = useLocation();
  const isPlatform = location.pathname.startsWith("/platform/");
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [isMobileThreadOpen, setIsMobileThreadOpen] = useState(false);
  const conversationsQuery = useConversations(page);
  const createSupportMutation = useCreateSupportConversation();
  const conversations = conversationsQuery.data?.conversations ?? [];
  const selectedConversation =
    conversations.find((conversation) => getId(conversation) === selectedId) ??
    conversations[0] ??
    null;
  const selectedConversationId = selectedConversation
    ? getId(selectedConversation)
    : null;
  const listError = conversationsQuery.error
    ? parseApiError(conversationsQuery.error).message
    : "";
  const createError = createSupportMutation.error
    ? parseApiError(createSupportMutation.error).message
    : "";
  const canContactSupport = !isPlatform && user?.role === "admin";

  function selectConversation(id) {
    setSelectedId(id);
    setIsMobileThreadOpen(true);
  }

  function startSupportConversation() {
    const existingSupportConversation = conversations.find(
      (conversation) => conversation.type === "support",
    );
    if (existingSupportConversation) {
      selectConversation(getId(existingSupportConversation));
      return;
    }

    createSupportMutation.mutate(undefined, {
      onSuccess: (conversation) => {
        setSelectedId(getId(conversation));
        setIsMobileThreadOpen(true);
      },
    });
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] min-h-[32rem] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex min-h-[5rem] items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
        <div>
          <p className="text-sm font-medium text-brand-700">
            {isPlatform ? "Support Stockline" : "Communication d'équipe"}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Messagerie
          </h1>
        </div>
        {canContactSupport && (
          <Button
            className="px-3 sm:px-4"
            disabled={
              createSupportMutation.isPending || conversationsQuery.isPending
            }
            isLoading={createSupportMutation.isPending}
            onClick={startSupportConversation}
          >
            {!createSupportMutation.isPending && (
              <Plus aria-hidden="true" className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Contacter le support</span>
            <span className="sm:hidden">Support</span>
          </Button>
        )}
      </header>

      {createError && (
        <p
          aria-live="assertive"
          className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {createError}
        </p>
      )}

      {conversationsQuery.isError && !conversationsQuery.data ? (
        <ErrorState
          className="flex-1"
          description={listError}
          onRetry={() => conversationsQuery.refetch()}
          title="Impossible de charger les conversations"
        />
      ) : conversationsQuery.isPending ? (
        <div className="flex-1">
          <ConversationsSkeleton />
        </div>
      ) : conversations.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            description={
              canContactSupport
                ? "Contactez le support Stockline ou attendez un message de votre équipe."
                : isPlatform
                  ? "Les demandes des boutiques apparaîtront ici."
                  : "Les conversations auxquelles vous participez apparaîtront ici."
            }
            icon={<MessageSquare aria-hidden="true" className="h-6 w-6" />}
            title="Aucune conversation"
          />
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[19rem_minmax(0,1fr)]">
          <div className={`${isMobileThreadOpen ? "hidden md:flex" : "flex"} min-h-0 flex-col`}>
            <ConversationList
              conversations={conversations}
              isFetching={conversationsQuery.isFetching}
              isPlatform={isPlatform}
              onPageChange={setPage}
              onSelect={selectConversation}
              page={page}
              pageMeta={conversationsQuery.data.meta}
              selectedId={selectedConversationId}
            />
          </div>
          <div className={`${isMobileThreadOpen ? "flex" : "hidden md:flex"} min-h-0 flex-col`}>
            {selectedConversation ? (
              <>
                <div className="border-b border-slate-200 bg-white px-3 py-2 md:hidden">
                  <button
                    className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100"
                    onClick={() => setIsMobileThreadOpen(false)}
                    type="button"
                  >
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                    Conversations
                  </button>
                </div>
                <MessageThread
                  conversation={selectedConversation}
                  isPlatform={isPlatform}
                  userId={user?._id ?? user?.id}
                />
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center">
                <EmptyState
                  description="Choisissez une conversation dans la liste."
                  icon={<MessageSquare aria-hidden="true" className="h-6 w-6" />}
                  title="Sélectionnez une conversation"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
