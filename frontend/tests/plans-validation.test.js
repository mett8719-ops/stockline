import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PLAN_FEATURES,
  formatCycleLabel,
  formatPlanPrice,
  formatQuotaCount,
  planFormSchema,
} from "../src/apps/platform/features/plans/schemas.js";

describe("ET-05 — Validation et helpers Plans tarifaires", () => {
  it("contient exactement les 14 fonctionnalités modulaires", () => {
    assert.equal(PLAN_FEATURES.length, 14);
  });

  it("valide planFormSchema avec des quotas numériques ou -1 (illimité)", () => {
    assert.equal(
      planFormSchema.safeParse({
        nom: "Pro",
        prix: 45000,
        cycle: "monthly",
        maxUtilisateurs: 10,
        maxProduits: 500,
        fonctionnalites: ["pos", "products", "stock"],
      }).success,
      true,
    );

    assert.equal(
      planFormSchema.safeParse({
        nom: "Enterprise",
        prix: 99000,
        cycle: "yearly",
        maxUtilisateurs: -1,
        maxProduits: -1,
        fonctionnalites: ["pos"],
      }).success,
      true,
    );

    assert.equal(
      planFormSchema.safeParse({
        nom: "A",
        prix: -10,
        cycle: "monthly",
        maxUtilisateurs: 0,
        maxProduits: 100,
        fonctionnalites: [],
      }).success,
      false,
    );
  });

  it("formate les prix, cycles et quotas", () => {
    assert.equal(formatPlanPrice(15000), "15\u202f000 FCFA");
    assert.equal(formatCycleLabel("monthly"), "mensuel");
    assert.equal(formatCycleLabel("yearly"), "annuel");
    assert.equal(
      formatQuotaCount(-1, "utilisateur", "utilisateurs"),
      "Illimité utilisateurs",
    );
    assert.equal(
      formatQuotaCount(2, "utilisateur", "utilisateurs"),
      "2 utilisateurs",
    );
    assert.equal(
      formatQuotaCount(1, "utilisateur", "utilisateurs"),
      "1 utilisateur",
    );
  });
});
