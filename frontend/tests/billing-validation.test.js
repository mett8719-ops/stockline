import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeDaysOverdue,
  formatBillingDate,
  formatCdf,
  formatMrrGrowth,
  getUptimeBarClass,
  invoiceStatusMeta,
  validatePhoneNumber,
} from "../src/apps/platform/features/billing/schemas.js";

describe("ET-04 — Validation et helpers Abonnements & Facturation", () => {
  it("formatCdf formate correctement les montants FCFA", () => {
    assert.equal(formatCdf(7_100_000), "7\u202f100\u202f000 FCFA");
    assert.equal(formatCdf(45_000), "45\u202f000 FCFA");
    assert.equal(formatCdf(0), "0 FCFA");
    assert.equal(formatCdf(null), "—");
    assert.equal(formatCdf(Number.NaN), "—");
  });

  it("computeDaysOverdue calcule correctement les jours de retard", () => {
    const now = new Date("2026-11-30T12:00:00Z").getTime();
    assert.equal(computeDaysOverdue("2026-11-05T00:00:00Z", now), 25);
    assert.equal(computeDaysOverdue("2026-12-05T00:00:00Z", now), 0); // future
    assert.equal(computeDaysOverdue(null, now), 0);
    assert.equal(computeDaysOverdue("not-a-date", now), 0);
  });

  it("formatMrrGrowth affiche correctement la croissance", () => {
    assert.equal(formatMrrGrowth(12.9), "+12.9% ce mois");
    assert.equal(formatMrrGrowth(-3.5), "-3.5% ce mois");
    assert.equal(formatMrrGrowth(0), "+0.0% ce mois");
    assert.equal(formatMrrGrowth(null), null);
  });

  it("invoiceStatusMeta couvre les 4 statuts attendus", () => {
    const statuts = ["paye", "en_attente", "en_retard", "annule"];
    for (const statut of statuts) {
      assert.ok(invoiceStatusMeta[statut], `Statut manquant : ${statut}`);
      assert.ok(invoiceStatusMeta[statut].label);
      assert.ok(invoiceStatusMeta[statut].badgeClass);
    }
  });

  it("getUptimeBarClass choisit la bonne couleur selon l'uptime", () => {
    assert.equal(getUptimeBarClass(99.8), "bg-emerald-500");
    assert.equal(getUptimeBarClass(97.4), "bg-amber-500");
    assert.equal(getUptimeBarClass(85), "bg-rose-500");
  });

  it("validatePhoneNumber accepte les numéros valides et rejette les invalides", () => {
    assert.equal(validatePhoneNumber("+243 81 456 7890"), null); // valide
    assert.equal(validatePhoneNumber("0812345678"), null);       // 10 chiffres valide
    assert.ok(validatePhoneNumber("")); // obligatoire → erreur
    assert.ok(validatePhoneNumber("123")); // trop court → erreur
    assert.ok(validatePhoneNumber("abcd1234567")); // caractères invalides → erreur
  });

  it("formatBillingDate formate les dates et retourne — pour les invalides", () => {
    assert.equal(formatBillingDate(null), "—");
    assert.equal(formatBillingDate(""), "—");
    assert.equal(formatBillingDate("not-a-date"), "—");
    const result = formatBillingDate("2024-01-15T00:00:00Z");
    assert.match(result, /janv|jan/i);
  });
});
