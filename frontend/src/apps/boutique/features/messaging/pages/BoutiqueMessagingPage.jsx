import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquarePlus, Reply, Search, Send, SmilePlus, X } from "lucide-react";
import { useAuth } from "@/core/hooks/useAuth.js";
import {
  buildMessagePayloadText,
  formatConversationTime,
  getConversationStatusMeta,
  parseQuotedMessage,
  QUICK_REACTIONS,
} from "@/apps/platform/features/messaging/schemas.js";
import {
  useBoutiqueConversationRealtime,
  useBoutiqueConversations,
  useBoutiqueMessages,
  useCreateBoutiqueConversation,
  useSendBoutiqueMessage,
  useShopColleagues,
} from "../hooks.js";

function TypingBubble({ authorName }) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-500">
      <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-600 [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-600 [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-600" />
      </div>
      <span>{authorName} est en train d&apos;écrire...</span>
    </div>
  );
}

function MessageBubble({ msg, isMine, reactions, onReact, onSwipeReply }) {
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
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition">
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
              ? "bg-brand-600 text-white"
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
                  : "border-brand-600 bg-brand-50 text-slate-600"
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

        <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
          <button
            type="button"
            title="Glisser ou cliquer pour répondre"
            onClick={() => onSwipeReply(msg)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Réagir"
            onClick={() => setPickerOpen((v) => !v)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
          >
            <SmilePlus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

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

      {reactionEntries.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {reactionEntries.map(([emoji, count]) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onReact(msg._id ?? msg.id, emoji)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs shadow-xs hover:border-brand-300"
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

function NewConversationModal({ open, isAdmin, onClose, onCreated }) {
  const [type, setType] = useState("direct");
  const [titre, setTitre] = useState("");
  const [participantIds, setParticipantIds] = useState([]);
  const [error, setError] = useState(null);

  const { data: usersData } = useShopColleagues(open && type !== "support");
  const createMutation = useCreateBoutiqueConversation();

  if (!open) return null;

  const users = usersData?.data?.users ?? usersData?.users ?? usersData?.data ?? [];

  const toggleUser = (id) => {
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (type !== "support" && participantIds.length === 0) {
      setError("Sélectionnez au moins un collègue.");
      return;
    }
    try {
      const res = await createMutation.mutateAsync({
        type,
        participantIds: type === "support" ? [] : participantIds,
        titre,
      });
      const conv = res?.data?.conversation ?? res?.data ?? res?.conversation;
      onCreated?.(conv?._id ?? conv?.id ?? null);
      setTitre("");
      setParticipantIds([]);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error?.message || "Impossible de créer la conversation.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Nouvelle conversation</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:outline-none"
            >
              <option value="direct">Discussion directe (collègue)</option>
              <option value="groupe">Groupe boutique</option>
              {isAdmin && <option value="support">Support Stockline</option>}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Sujet (optionnel)
            </label>
            <input
              type="text"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ex: Point caisse du jour..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:outline-none"
            />
          </div>

          {type !== "support" && (
            <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-3">
              <p className="text-xs font-semibold text-slate-600">Participants :</p>
              {Array.isArray(users) && users.length > 0 ? (
                users.map((u) => {
                  const id = u._id ?? u.id;
                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={participantIds.includes(id)}
                        onChange={() => toggleUser(id)}
                        className="rounded border-slate-300 text-brand-600"
                      />
                      <span>{u.nom}</span>
                      <span className="text-slate-400">({u.role})</span>
                    </label>
                  );
                })
              ) : (
                <p className="text-xs text-slate-400">Aucun collègue disponible.</p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {createMutation.isPending ? "Création..." : "Démarrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function BoutiqueMessagingPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [reactionsByMsg, setReactionsByMsg] = useState({});
  const [newModalOpen, setNewModalOpen] = useState(false);
  const typingTimerRef = useRef(null);

  const { data: convData, isLoading: loadingConvs } = useBoutiqueConversations();
  const conversations = useMemo(() => {
    const list = convData?.data?.conversations ?? convData?.data ?? convData?.conversations ?? [];
    return Array.isArray(list) ? list : [];
  }, [convData]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const name = (c.contactNom ?? c.titre ?? "").toLowerCase();
      const snippet = (c.dernierMessage?.texte ?? "").toLowerCase();
      return name.includes(q) || snippet.includes(q);
    });
  }, [conversations, search]);

  const activeId = selectedId ?? filteredConversations[0]?._id ?? filteredConversations[0]?.id ?? null;
  const activeConversation =
    filteredConversations.find((c) => (c._id ?? c.id) === activeId) ?? null;

  const { data: msgData, isLoading: loadingMsgs } = useBoutiqueMessages(activeId);
  useBoutiqueConversationRealtime(activeId);
  const sendMutation = useSendBoutiqueMessage();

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
      return {
        ...prev,
        [msgId]: { ...current, [emoji]: (current[emoji] ?? 0) + 1 },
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
        {/* Left column */}
        <div className="flex flex-col border-b border-slate-200/80 lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="border-b border-slate-100 p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-bold text-slate-900">Messagerie</h1>
                <p className="text-xs text-slate-500">Équipe &amp; Support Stockline</p>
              </div>
              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Nouveau
              </button>
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none"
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
                Aucune conversation pour le moment.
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
                      isSelected ? "bg-brand-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {conv.titre ?? conv.contactNom ?? "Conversation"}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatConversationTime(conv.updatedAt ?? conv.createdAt)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-slate-500">
                        {conv.type === "support" ? "Support Stockline" : conv.contactNom ?? "Équipe"}
                      </p>
                      {conv.statut && (
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${sMeta.cls}`}>
                          {sMeta.label}
                        </span>
                      )}
                    </div>

                    {conv.dernierMessage?.texte && (
                      <p className="mt-1 truncate text-xs text-slate-400">
                        {conv.dernierMessage.texte}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col bg-slate-50/40 lg:col-span-8">
          {!activeConversation ? (
            <div className="flex flex-1 items-center justify-center p-12 text-sm text-slate-400">
              Sélectionnez ou démarrez une conversation.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-200/80 bg-white px-6 py-4">
                <h2 className="text-base font-bold text-slate-900">
                  {activeConversation.titre ?? "Conversation"}
                </h2>
                <p className="text-xs text-slate-500">
                  {activeConversation.type === "support"
                    ? "Support Stockline"
                    : activeConversation.contactNom ?? "Discussion d'équipe"}
                </p>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-6" style={{ maxHeight: 500 }}>
                {loadingMsgs ? (
                  <p className="text-center text-sm text-slate-400">
                    Chargement des messages...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-slate-400">
                    Aucun message pour le moment.
                  </p>
                ) : (
                  messages.map((msg, idx) => {
                    const msgId = msg._id ?? msg.id ?? `msg-${idx}`;
                    const isMine =
                      (user?._id && String(msg.auteurId) === String(user._id)) ||
                      (user?.id && String(msg.auteurId) === String(user.id)) ||
                      (user?.nom && msg.auteurNom === user.nom);
                    return (
                      <MessageBubble
                        key={msgId}
                        msg={{ ...msg, id: msgId }}
                        isMine={Boolean(isMine)}
                        reactions={reactionsByMsg[msgId]}
                        onReact={handleReact}
                        onSwipeReply={setReplyTo}
                      />
                    );
                  })
                )}

                {isTyping && <TypingBubble authorName={user?.nom ?? "Vous"} />}
              </div>

              <div className="border-t border-slate-200/80 bg-white p-4">
                {replyTo && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border-l-4 border-brand-600 bg-brand-50/70 px-3.5 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-700">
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
                    placeholder="Écrire un message... (glissez un message à droite pour citer)"
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sendMutation.isPending}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-40"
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

      <NewConversationModal
        open={newModalOpen}
        isAdmin={user?.role === "admin"}
        onClose={() => setNewModalOpen(false)}
        onCreated={(id) => {
          if (id) setSelectedId(id);
        }}
      />
    </div>
  );
}
