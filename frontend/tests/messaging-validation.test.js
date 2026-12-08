import test from "node:test";
import assert from "node:assert/strict";
import {
  validateConversationListResponse,
  validateConversationResponse,
  validateMessageListResponse,
  validateMessageResponse,
} from "../src/apps/shared/features/messaging/schemas.js";

const conversation = {
  _id: "507f1f77bcf86cd799439011",
  type: "support",
  titre: "Support — Boutique Centre",
  shopNom: "Boutique Centre",
  participants: [{ _id: "507f1f77bcf86cd799439012", nom: "Admin" }],
  nonLus: 2,
  dernierMessage: {
    texte: "Besoin d'aide",
    auteurNom: "Admin",
  },
};

const message = {
  _id: "507f1f77bcf86cd799439013",
  conversationId: conversation._id,
  auteurId: "507f1f77bcf86cd799439012",
  auteurNom: "Admin",
  texte: "Bonjour le support.",
  createdAt: "2026-12-08T10:00:00.000Z",
};

const meta = { page: 1, limit: 30, total: 1, totalPages: 1 };

test("conversation and message schemas validate API results", () => {
  assert.deepEqual(validateConversationResponse(conversation), conversation);
  assert.deepEqual(validateConversationListResponse([conversation], meta), {
    conversations: [conversation],
    meta,
  });
  assert.deepEqual(validateMessageResponse(message), message);
  assert.deepEqual(validateMessageListResponse([message], meta), {
    messages: [message],
    meta,
  });
});

test("messaging schemas reject malformed IDs, types, and pagination", () => {
  assert.throws(
    () => validateConversationResponse({ ...conversation, type: "other" }),
    /conversation invalide/,
  );
  assert.throws(
    () => validateMessageResponse({ ...message, texte: 42 }),
    /message invalide/,
  );
  assert.throws(
    () => validateMessageListResponse([message], { ...meta, page: 0 }),
    /pagination.*invalide/,
  );
});
