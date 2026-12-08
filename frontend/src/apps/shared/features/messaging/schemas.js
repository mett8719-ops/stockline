function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isIdentifier(value) {
  return typeof value === "string" && value.length > 0;
}

function assertConversation(conversation) {
  if (
    !isRecord(conversation) ||
    !isIdentifier(conversation._id ?? conversation.id) ||
    !["direct", "groupe", "support"].includes(conversation.type) ||
    !Array.isArray(conversation.participants) ||
    !Number.isInteger(conversation.nonLus) ||
    conversation.nonLus < 0
  ) {
    throw new TypeError("La réponse contient une conversation invalide.");
  }

  if (
    conversation.titre !== undefined &&
    conversation.titre !== null &&
    typeof conversation.titre !== "string"
  ) {
    throw new TypeError("Le titre de la conversation est invalide.");
  }

  if (conversation.dernierMessage !== undefined && conversation.dernierMessage !== null) {
    if (
      !isRecord(conversation.dernierMessage) ||
      typeof conversation.dernierMessage.texte !== "string" ||
      typeof conversation.dernierMessage.auteurNom !== "string"
    ) {
      throw new TypeError("L'aperçu du dernier message est invalide.");
    }
  }
}

function assertMessage(message) {
  if (
    !isRecord(message) ||
    !isIdentifier(message._id ?? message.id) ||
    !isIdentifier(message.conversationId) ||
    typeof message.auteurNom !== "string" ||
    typeof message.texte !== "string"
  ) {
    throw new TypeError("La réponse contient un message invalide.");
  }

  if (
    message.createdAt !== undefined &&
    (typeof message.createdAt !== "string" ||
      !Number.isFinite(Date.parse(message.createdAt)))
  ) {
    throw new TypeError("La date du message est invalide.");
  }
}

function assertPagination(meta) {
  if (
    !isRecord(meta) ||
    !Number.isInteger(meta.page) ||
    !Number.isInteger(meta.limit) ||
    !Number.isInteger(meta.total) ||
    !Number.isInteger(meta.totalPages) ||
    meta.page < 1 ||
    meta.limit < 1 ||
    meta.total < 0 ||
    meta.totalPages < 1
  ) {
    throw new TypeError("Les informations de pagination de la messagerie sont invalides.");
  }
}

export function validateConversationListResponse(conversations, meta) {
  if (!Array.isArray(conversations)) {
    throw new TypeError("La liste des conversations est invalide.");
  }
  conversations.forEach(assertConversation);
  assertPagination(meta);
  return { conversations, meta };
}

export function validateConversationResponse(conversation) {
  assertConversation(conversation);
  return conversation;
}

export function validateMessageListResponse(messages, meta) {
  if (!Array.isArray(messages)) {
    throw new TypeError("Le fil de discussion est invalide.");
  }
  messages.forEach(assertMessage);
  assertPagination(meta);
  return { messages, meta };
}

export function validateMessageResponse(message) {
  assertMessage(message);
  return message;
}
