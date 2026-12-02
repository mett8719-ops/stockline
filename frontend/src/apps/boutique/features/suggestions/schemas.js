const suggestionModules = {
  caisse: "Caisse",
  stock: "Stock",
  clients: "Clients",
  factures: "Factures",
  rapports: "Rapports",
  autre: "Autre",
};

const suggestionStatuses = {
  en_attente: "En attente",
  en_analyse: "En analyse",
  planifie: "Planifiée",
  livre: "Livrée",
  refuse: "Refusée",
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function assertOptionalDate(value, field) {
  if (value === null || value === undefined || value === "") return;
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
    throw new TypeError(`La suggestion contient une date invalide (${field}).`);
  }
}

function assertOptionalText(value, field) {
  if (value !== null && value !== undefined && typeof value !== "string") {
    throw new TypeError(`La suggestion contient un texte invalide (${field}).`);
  }
}

function assertSuggestion(suggestion) {
  if (
    !isRecord(suggestion) ||
    typeof (suggestion._id ?? suggestion.id) !== "string" ||
    typeof suggestion.titre !== "string" ||
    typeof suggestion.description !== "string" ||
    !Object.hasOwn(suggestionModules, suggestion.module) ||
    !Object.hasOwn(suggestionStatuses, suggestion.statut) ||
    !Number.isInteger(suggestion.nombreVotes) ||
    suggestion.nombreVotes < 0 ||
    typeof suggestion.aVote !== "boolean"
  ) {
    throw new TypeError("La réponse contient une suggestion invalide.");
  }

  assertOptionalText(suggestion.auteurNom, "auteurNom");
  assertOptionalDate(suggestion.createdAt, "createdAt");

  if (suggestion.reponseEquipe !== null && suggestion.reponseEquipe !== undefined) {
    if (!isRecord(suggestion.reponseEquipe)) {
      throw new TypeError("La réponse de l'équipe est invalide.");
    }
    assertOptionalText(suggestion.reponseEquipe.texte, "reponseEquipe.texte");
    assertOptionalText(suggestion.reponseEquipe.auteurNom, "reponseEquipe.auteurNom");
    assertOptionalDate(suggestion.reponseEquipe.date, "reponseEquipe.date");
  }
}

export function validateSuggestionListResponse(data, meta) {
  if (
    !isRecord(data) ||
    !Array.isArray(data.suggestions) ||
    !isRecord(data.compteurs)
  ) {
    throw new TypeError("La réponse de la boîte à suggestions est invalide.");
  }

  data.suggestions.forEach(assertSuggestion);

  for (const [status, count] of Object.entries(data.compteurs)) {
    if (!Object.hasOwn(suggestionStatuses, status) || !Number.isInteger(count) || count < 0) {
      throw new TypeError("Les compteurs de suggestions sont invalides.");
    }
  }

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
    throw new TypeError("Les informations de pagination des suggestions sont invalides.");
  }

  return { suggestions: data.suggestions, compteurs: data.compteurs, meta };
}

export function validateSuggestionVoteResponse(response) {
  if (
    !isRecord(response) ||
    !Number.isInteger(response.nombreVotes) ||
    response.nombreVotes < 0 ||
    typeof response.aVote !== "boolean"
  ) {
    throw new TypeError("La confirmation du vote est invalide.");
  }
  return response;
}

export { suggestionModules, suggestionStatuses };
