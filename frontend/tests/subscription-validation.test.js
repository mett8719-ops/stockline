import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MOBILE_OPERATORS,
  formatQuotaValue,
  formatSubscriptionAmount,
  formatSubscriptionDate,
  normalizePlanPrice,
  paySubscriptionSchema,
  shopSubscriptionStatusMeta,
  subscriptionInvoiceStatusMeta,
} from "../src/apps/boutique/features/subscription/schemas.js";

describe("ET-04b — Validation et helpers Abonnement Boutique", () => {
  it("valide paySubscriptionSchema avec un numéro Mobile Money et un opérateur valide", () => {
    assert.equal(MOBILE_OPERATORS.length, 2);
    assert.equal(
      paySubscriptionSchema.safeParse({
        operateur: "mtn",
        telephone: "+242 06 123 4567",
      }).success,
      true,
    );
    assert.equal(
      paySubscriptionSchema.safeParse({
        operateur: "airtel",
        telephone: "123",
      }).success,
      false,
    );
    assert.equal(
      paySubscriptionSchema.safeParse({
        operateur: "orange",
        telephone: "0612345678",
      }).success,
      false,
    );
  });

  it("normalise les prix de plan mensuel/annuel et formate les quotas", () => {
    assert.equal(normalizePlanPrice({ prix: 15000 }), 15000);
    assert.equal(
      normalizePlanPrice({ prix: { mensuel: 45000, annuel: 450000 } }, "yearly"),
      450000,
    );
    assert.equal(formatQuotaValue(-1), "Illimité");
    assert.equal(formatQuotaValue(500, "Mo"), "500 Mo");
  });

  it("formate les montants et dates d'abonnement", () => {
    assert.equal(formatSubscriptionAmount(45000, "CDF"), "45\u202f000 CDF");
    assert.equal(formatSubscriptionAmount(null), "—");
    assert.equal(formatSubscriptionDate(null), "—");
    assert.match(formatSubscriptionDate("2026-11-30T00:00:00Z"), /nov/i);
  });

  it("mappe les statuts boutique et factures", () => {
    assert.ok(shopSubscriptionStatusMeta.suspended.label);
    assert.ok(shopSubscriptionStatusMeta.active.label);
    assert.ok(subscriptionInvoiceStatusMeta.paye.label);
    assert.ok(subscriptionInvoiceStatusMeta.en_retard.label);
  });
});
