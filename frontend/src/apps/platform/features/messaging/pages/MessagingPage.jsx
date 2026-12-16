import { useEffect, useMemo, useRef, useState } from "react";
import { Reply, Search, Send, Shield, SmilePlus, SquarePen, X } from "lucide-react";
import { parseApiError } from "@/core/api/errors.js";
import { usePlatformShops } from "../../shared/hooks.js";
import {
  useConversationMessages,
  useConversations,
  useCreateSupportConversation,
  usePlatformConversationRealtime,
  useSendMessage,
} from "../hooks.js";
import {
  buildMessagePayloadText,
  formatConversationTime,
  getConversationStatusMeta,
  parseQuotedMessage,
  QUICK_REACTIONS,
} from "../schemas.js";

function TypingBubble({ authorName }) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-500">
      <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-platform-500 [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-platform-500 [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-platform-500" />
      </div>
      <span>{authorName} est en train d&apos;écrire...</span>
    </div>
  );
}

function MessageBubble({
  msg,
  isMine,
  reactions,
  onReact,
  onSwipeReply,
}) {
  const [dragX, setDragX] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const startXRef = useRef(null);

  const parsed = parseQuotedMessage(msg.texte ?? msg.message ?? "");

  const handleStart = (clientX) => {
    startXRef.current = clientX;
  };

  const handleMove = (clientX) => {
    if (startXRef.current === null) return;
    const delta = Math.max(0, Math.min(72, clientX - startXRef.current));
    setDragX(delta);
  };

  const handleEnd = () => {
    if (dragX >= 42) {
      onSwipeReply(msg);
    }
    startXRef.current = null;
    setDragX(0);
  };

  const reactionEntries = Object.entries(reactions ?? {}).filter(([, count]) => count > 0);

  return (
    <div className={`group flex flex-col ${isMine ? "items-end" : "items-start"}`}>
      <div className="relative flex max-w-[80%] items-center gap-2">
        {dragX > 12 && (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-platform-100 text-platform-600 transition">
            <Reply className="h-3.5 w-3.5" />
          </div>
        )}

        <div
          onTouchStart={(e) => handleStart(e.touches[0].clientX)}
          onTouchMove={(e) => handleMove(e.touches[0].clientX)}
          onTouchEnd={handleEnd}
          onPointerDown={(e) => handleStart(e.clientX)}
          onPointerMove={(e) => {
            if (e.buttons === 1) handleMove(e.clientX);
          }}
          onPointerUp={handleEnd}
          onPointerCancel={handleEnd}
          style={{
            transform: dragX ? `translateX(${dragX}px)` : undefined,
            transition: dragX ? "none" : "transform 160ms ease-out",
          }}
          className={`relative cursor-grab select-text rounded-2xl px-4 py-3 text-sm shadow-sm active:cursor-grabbing ${
            isMine
              ? "bg-platform-600 text-white"
              : "border border-slate-200/80 bg-white text-slate-800"
          }`}
        >
          {!isMine && msg.auteurNom && (
            <p className="mb-1 text-xs font-semibold text-slate-600">{msg.auteurNom}</p>
          )}

          {parsed.quoteText && (
            <div
              className={`mb-2 rounded-lg border-l-2 px-2.5 py-1.5 text-xs ${
                isMine
                  ? "border-white/60 bg-white/15 text-white/90"
                  : "border-platform-500 bg-platform-50 text-slate-600"
              }`}
            >
              <p className="font-semibold">{parsed.quoteAuthor}</p>
              <p className="truncate">{parsed.quoteText}</p>
            </div>
          )}

          <p className="whitespace-pre-wrap leading-relaxed">{parsed.body}</p>

          <p
            className={`mt-1.5 text-right text-[11px] ${
              isMine ? "text-white/75" : "text-slate-400"
            }`}
          >
            {formatConversationTime(msg.createdAt ?? msg.date)}
          </p>
        </div>

        {/* Quick actions: reply + reaction */}
        <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
          <button
            type="button"
            title="Glisser ou cliquer pour répondre"
            onClick={() => onSwipeReply(msg)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-platform-600"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Réagir"
            onClick={() => setPickerOpen((v) => !v)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-platform-600"
          >
            <SmilePlus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Emoji picker popover */}
      {pickerOpen && (
        <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-md">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onReact(msg._id ?? msg.id, emoji);
                setPickerOpen(false);
              }}
              className="rounded-full px-1.5 py-0.5 text-sm transition hover:scale-125 hover:bg-slate-100"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Reaction pills */}
      {reactionEntries.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {reactionEntries.map(([emoji, count]) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onReact(msg._id ?? msg.id, emoji)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs shadow-xs hover:border-platform-300"
            >
              <span>{emoji}</span>
              <span className="font-medium text-slate-600">{count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NewConversationModal({ onClose, onCreated }) {
  const [shopId, setShopId] = useState("");
  const [titre, setTitre] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const shopsQuery = usePlatformShops({ page: 1, limit: 100, enabled: true });
  const createMutation = useCreateSupportConversation();
  const sendMutation = useSendMessage();
  const shops = shopsQuery.data?.shops || [];
  const isPending = createMutation.isPending || sendMutation.isPending;

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage("");
    if (!shopId) {
      setErrorMessage("Sélectionnez une boutique destinataire.");
      return;
    }
    try {
      const res = await createMutation.mutateAsync({
        shopId,
        titre: titre.trim() || undefined,
      });
      const conv = res?.data ?? res;
      const convId = conv?._id ?? conv?.id;
      if (convId && firstMessage.trim()) {
        await sendMutation.mutateAsync({
          conversationId: convId,
          texte: firstMessage.trim(),
        });
      }
      onCreated(convId);
    } catch (error) {
      setErrorMessage(parseApiError(error).message);
    }
  }

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Nouveau message</h3>
            <p className="text-xs text-slate-500">
              Démarrer ou reprendre une conversation avec une boutique.
            </p>
          </div>
          <button
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
          {errorMessage && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
              {errorMessage}
            </p>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">
              Boutique destinataire *
            </span>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-platform-500 focus:outline-none"
              disabled={shopsQuery.isPending || isPending}
              onChange={(e) => setShopId(e.target.value)}
              required
              value={shopId}
            >
              <option value="">
                {shopsQuery.isPending ? "Chargement des boutiques..." : "Choisir une boutique..."}
              </option>
              {shops.map((s) => (
                <option key={s._id ?? s.id} value={s._id ?? s.id}>
                  {s.code ? `${s.code} · ` : ""}{s.nom}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">
              Objet (optionnel)
            </span>
            <input
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
              disabled={isPending}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="ex. Suivi d'activation ou facturation"
              type="text"
              value={titre}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">
              Premier message (optionnel)
            </span>
            <textarea
              className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
              disabled={isPending}
              onChange={(e) => setFirstMessage(e.target.value)}
              placeholder="Bonjour, comment pouvons-nous vous aider ?"
              rows={3}
              value={firstMessage}
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              className="h-9 rounded-lg border border-slate-200 px-3.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              disabled={isPending}
              onClick={onClose}
              type="button"
            >
              Annuler
            </button>
            <button
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-platform-600 px-4 text-xs font-semibold text-white hover:bg-platform-700 disabled:opacity-50"
              disabled={isPending || !shopId}
              type="submit"
            >
              <Send className="h-3.5 w-3.5" />
              {isPending ? "Ouverture..." : "Démarrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MessagingPage() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [reactionsByMsg, setReactionsByMsg] = useState({});
  const typingTimerRef = useRef(null);

  const { data: convData, isLoading: loadingConvs } = useConversations();
  const conversations = useMemo(() => {
    const list = convData?.data?.conversations ?? convData?.data ?? convData?.conversations ?? [];
    return Array.isArray(list) ? list : [];
  }, [convData]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const name = (c.contactNom ?? c.titre ?? "").toLowerCase();
      const shop = (c.shopNom ?? c.boutique?.nom ?? "").toLowerCase();
      const snippet = (c.dernierMessage?.texte ?? "").toLowerCase();
      return name.includes(q) || shop.includes(q) || snippet.includes(q);
    });
  }, [conversations, search]);

  const activeId = selectedId ?? filteredConversations[0]?._id ?? filteredConversations[0]?.id ?? null;
  const activeConversation =
    filteredConversations.find((c) => (c._id ?? c.id) === activeId) ?? null;

  const { data: msgData, isLoading: loadingMsgs } = useConversationMessages(activeId);
  usePlatformConversationRealtime(activeId);
  const sendMutation = useSendMessage();

  const messages = useMemo(() => {
    const list = msgData?.data?.messages ?? msgData?.data ?? msgData?.messages ?? [];
    return Array.isArray(list) ? list : [];
  }, [msgData]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleDraftChange = (val) => {
    setDraft(val);
    setIsTyping(val.trim().length > 0);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 2000);
  };

  const handleReact = (msgId, emoji) => {
    setReactionsByMsg((prev) => {
      const current = prev[msgId] ?? {};
      const nextCount = (current[emoji] ?? 0) + 1;
      return {
        ...prev,
        [msgId]: { ...current, [emoji]: nextCount },
      };
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeId) return;
    const texte = buildMessagePayloadText(draft, replyTo);
    setIsTyping(false);
    await sendMutation.mutateAsync({ conversationId: activeId, texte });
    setDraft("");
    setReplyTo(null);
  };

  return (
    <div className="mx-auto max-w-7xl p-6">
      <div className="grid min-h-[680px] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:grid-cols-12">
        {/* Left column — Conversations */}
        <div className="flex flex-col border-b border-slate-200/80 lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Conversations avec les tenants</p>
              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                title="Nouveau message"
                className="inline-flex items-center gap-1.5 rounded-lg bg-platform-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-platform-700"
              >
                <SquarePen className="h-3.5 w-3.5" />
                Nouveau
              </button>
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loadingConvs ? (
              <p className="p-6 text-center text-sm text-slate-400">
                Chargement des conversations...
              </p>
            ) : filteredConversations.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-400">
                Aucune conversation trouvée.
              </p>
            ) : (
              filteredConversations.map((conv) => {
                const id = conv._id ?? conv.id;
                const isSelected = id === activeId;
                const sMeta = getConversationStatusMeta(conv.statut);
                const unread = (conv.nonLus ?? 0) > 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSelectedId(id);
                      setReplyTo(null);
                    }}
                    className={`w-full p-4 text-left transition ${
                      isSelected ? "bg-platform-50/80" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {unread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-platform-600" />
                        )}
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {conv.contactNom ?? conv.auteurNom ?? "Tenant"}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatConversationTime(conv.updatedAt ?? conv.createdAt)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-platform-600">
                        {conv.shopNom ?? conv.boutique?.nom ?? "Boutique"}
                      </p>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${sMeta.cls}`}>
                        {sMeta.label}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-xs font-medium text-slate-800">
                      {conv.titre ?? "Conversation support"}
                    </p>
                    {conv.dernierMessage?.texte && (
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {conv.dernierMessage.texte}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right column — Thread */}
        <div className="flex flex-col bg-slate-50/40 lg:col-span-8">
          {!activeConversation ? (
            <div className="flex flex-1 items-center justify-center p-12 text-sm text-slate-400">
              Sélectionnez une conversation pour répondre au client.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-6 py-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {activeConversation.titre ?? "Conversation support"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activeConversation.contactNom ?? "Tenant"} ·{" "}
                    {activeConversation.shopNom ?? activeConversation.boutique?.nom ?? "Boutique"}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full border border-platform-200 bg-platform-50 px-3 py-1 text-xs font-medium text-platform-700">
                  <Shield className="h-3.5 w-3.5" />
                  Aucune donnée boutique visible
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-6" style={{ maxHeight: 500 }}>
                {loadingMsgs ? (
                  <p className="text-center text-sm text-slate-400">
                    Chargement des messages...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-slate-400">
                    Aucun message dans cette conversation.
                  </p>
                ) : (
                  messages.map((msg, idx) => {
                    const msgId = msg._id ?? msg.id ?? `msg-${idx}`;
                    const isMine =
                      msg.estPlateforme ||
                      msg.role === "super_admin" ||
                      msg.role === "support_agent" ||
                      msg.auteurNom === "Support Stockline";
                    return (
                      <MessageBubble
                        key={msgId}
                        msg={{ ...msg, id: msgId }}
                        isMine={isMine}
                        reactions={reactionsByMsg[msgId]}
                        onReact={handleReact}
                        onSwipeReply={setReplyTo}
                      />
                    );
                  })
                )}

                {isTyping && (
                  <TypingBubble authorName="Support Stockline" />
                )}
              </div>

              {/* Reply preview + Composer */}
              <div className="border-t border-slate-200/80 bg-white p-4">
                {replyTo && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border-l-4 border-platform-600 bg-platform-50/70 px-3.5 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-platform-700">
                        Réponse à {replyTo.auteurNom ?? "Message"}
                      </p>
                      <p className="truncate text-slate-600">{replyTo.texte}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleSend} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    placeholder="Répondre au client... (glissez un message à droite pour citer)"
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sendMutation.isPending}
                    className="inline-flex items-center gap-2 rounded-xl bg-platform-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-platform-700 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                    Envoyer
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      {newModalOpen && (
        <NewConversationModal
          onClose={() => setNewModalOpen(false)}
          onCreated={(convId) => {
            setNewModalOpen(false);
            if (convId) {
              setSelectedId(convId);
              setReplyTo(null);
            }
          }}
        />
      )}
    </div>
  );
}
