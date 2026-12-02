import test from "node:test";
import assert from "node:assert/strict";
import {
  validateSuggestionListResponse,
  validateSuggestionVoteResponse,
} from "../src/apps/boutique/features/suggestions/schemas.js";

const suggestion = {
  _id: "507f1f77bcf86cd799439011",
  titre: "Réapprovisionnement simplifié",
  description: "Ajouter une alerte lorsque le stock est bientôt épuisé.",
  module: "stock",
  statut: "en_attente",
  nombreVotes: 4,
  aVote: true,
  auteurNom: "Mireille",
  createdAt: "2026-12-01T10:00:00.000Z",
  reponseEquipe: {
    texte: "Cette amélioration est en cours d'analyse.",
    auteurNom: "Administrateur",
    date: "2026-12-01T11:00:00.000Z",
  },
};

const meta = { page: 1, limit: 20, total: 1, totalPages: 1 };

test("suggestion list validates module, status, response and pagination", () => {
  const data = {
    suggestions: [suggestion],
    compteurs: { en_attente: 1, livre: 2 },
  };

  assert.deepEqual(validateSuggestionListResponse(data, meta), { ...data, meta });
});

test("suggestion list rejects unknown modules and inconsistent vote data", () => {
  assert.throws(
    () =>
      validateSuggestionListResponse(
        {
          suggestions: [{ ...suggestion, module: "unknown" }],
          compteurs: {},
        },
        meta,
      ),
    /suggestion invalide/,
  );

  assert.throws(
    () =>
      validateSuggestionListResponse(
        {
          suggestions: [{ ...suggestion, nombreVotes: -1 }],
          compteurs: {},
        },
        meta,
      ),
    /suggestion invalide/,
  );
});

test("vote response validates the updated count and current user's vote", () => {
  assert.deepEqual(
    validateSuggestionVoteResponse({ nombreVotes: 5, aVote: true }),
    { nombreVotes: 5, aVote: true },
  );
  assert.throws(
    () => validateSuggestionVoteResponse({ nombreVotes: -1, aVote: true }),
    /confirmation du vote est invalide/,
  );
});
