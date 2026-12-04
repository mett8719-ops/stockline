import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  findExistingLabel,
  normalizeLabel,
  validateLabel,
} from "../src/apps/boutique/features/products/schemas.js";

describe("Produits — Sécurisation & uniformisation des saisies", () => {
  it("normalizeLabel supprime les espaces multiples et met la 1ère lettre en majuscule", () => {
    assert.equal(normalizeLabel("  céréales   locales "), "Céréales locales");
    assert.equal(normalizeLabel("kilogramme (kg)"), "Kilogramme (kg)");
    assert.equal(normalizeLabel("   "), "");
  });

  it("validateLabel accepte les libellés valides et rejette les caractères dangereux", () => {
    assert.equal(validateLabel("Fruits & Légumes", "La catégorie"), "La catégorie contient des caractères non autorisés.");
    assert.equal(validateLabel("<script>alert(1)</script>", "Le nom"), "Le nom contient des caractères non autorisés.");
    assert.equal(validateLabel("riz-local (25kg)", "Le nom"), null);
    assert.equal(validateLabel("Kilogramme (kg)", "L'unité"), null);
  });

  it("findExistingLabel détecte les doublons sans tenir compte de la casse", () => {
    const categories = [{ _id: "1", nom: "Fruits" }, { _id: "2", nom: "Céréales" }];
    assert.equal(findExistingLabel(categories, "  fruits ")?._id, "1");
    assert.equal(findExistingLabel(categories, "Légumes"), null);
  });
});
