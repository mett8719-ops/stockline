export const QUICK_REACTIONS = ["👍", "❤️", "😂", "🙏", "✅", "👀"];

export function getConversationStatusMeta(statut) {
  const map = {
    ouvert: { label: "Ouvert", cls: "bg-red-50 text-red-600" },
    en_cours: { label: "En cours", cls: "bg-amber-50 text-amber-600" },
    resolu: { label: "Résolu", cls: "bg-emerald-50 text-emerald-600" },
    ferme: { label: "Fermé", cls: "bg-slate-100 text-slate-500" },
  };
  return map[statut] ?? { label: statut || "Ouvert", cls: "bg-slate-100 text-slate-600" };
}

export function formatConversationTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  if (isToday) {
    return new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear()
  ) {
    return "Hier";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(d);
}

/**
 * Formats a message with an optional quoted reply block so it survives plain-text backend storage.
 */
export function buildMessagePayloadText(texte, replyTo = null) {
  const clean = String(texte ?? "").trim();
  if (!replyTo) return clean;
  const author = replyTo.auteurNom || "Message";
  const quote = String(replyTo.texte ?? "").replace(/\s+/g, " ").slice(0, 140);
  return `> [${author}]: ${quote}\n${clean}`;
}

/**
 * Parses an optional quoted reply prefix from a stored message text.
 */
export function parseQuotedMessage(rawText = "") {
  const text = String(rawText ?? "");
  const match = text.match(/^>\s*\[([^\]]+)\]:\s*([^\n]+)\n([\s\S]*)$/);
  if (!match) {
    return { quoteAuthor: null, quoteText: null, body: text };
  }
  return {
    quoteAuthor: match[1].trim(),
    quoteText: match[2].trim(),
    body: match[3].trim(),
  };
}
