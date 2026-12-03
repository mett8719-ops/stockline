import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMessagePayloadText,
  getConversationStatusMeta,
  parseQuotedMessage,
  QUICK_REACTIONS,
} from "../src/apps/platform/features/messaging/schemas.js";

describe("Platform Messagerie Support", () => {
  it("buildMessagePayloadText et parseQuotedMessage gèrent la citation (swipe-to-reply)", () => {
    const raw = buildMessagePayloadText("Bien reçu, on vérifie cela.", {
      auteurNom: "Grâce Mbuyi",
      texte: "Mon employée reçoit Accès refusé",
    });
    const parsed = parseQuotedMessage(raw);
    assert.equal(parsed.quoteAuthor, "Grâce Mbuyi");
    assert.equal(parsed.quoteText, "Mon employée reçoit Accès refusé");
    assert.equal(parsed.body, "Bien reçu, on vérifie cela.");
  });

  it("parseQuotedMessage garde le texte normal intact", () => {
    const parsed = parseQuotedMessage("Bonjour, comment puis-je aider ?");
    assert.equal(parsed.quoteAuthor, null);
    assert.equal(parsed.body, "Bonjour, comment puis-je aider ?");
  });

  it("getConversationStatusMeta et QUICK_REACTIONS sont complets", () => {
    assert.equal(getConversationStatusMeta("ouvert").label, "Ouvert");
    assert.equal(getConversationStatusMeta("en_cours").label, "En cours");
    assert.equal(getConversationStatusMeta("resolu").label, "Résolu");
    assert.ok(QUICK_REACTIONS.includes("👍"));
    assert.ok(QUICK_REACTIONS.includes("❤️"));
  });
});
