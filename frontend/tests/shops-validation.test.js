import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FREEZE_DURATIONS,
  banShopSchema,
  formatFreezeRemainingLabel,
  formatShopDate,
  freezeShopSchema,
  getPlanBadgeClass,
  getQuotaBarClass,
  getShopDisplayStatus,
  isShopOverdue,
} from "../src/apps/platform/features/shops/schemas.js";

describe("ET-02 — Validation et helpers Annuaire des boutiques", () => {
  it("valide banShopSchema uniquement avec un motif >= 5 caractères et BANNIR", () => {
    const valid = banShopSchema.safeParse({
      motif: "Non-respect des conditions d'utilisation",
      confirmation: "BANNIR",
    });
    assert.equal(valid.success, true);

    const badKeyword = banShopSchema.safeParse({
      motif: "Fraude détectée sur le compte",
      confirmation: "bannir",
    });
    assert.equal(badKeyword.success, false);

    const shortReason = banShopSchema.safeParse({
      motif: "Non",
      confirmation: "BANNIR",
    });
    assert.equal(shortReason.success, false);
  });

  it("valide freezeShopSchema avec durée définie ou indéfinie", () => {
    assert.equal(FREEZE_DURATIONS.length, 6);
    assert.equal(
      freezeShopSchema.safeParse({
        dureeHeures: 168,
        motif: "Gel administratif (7 jours)",
      }).success,
      true,
    );
    assert.equal(
      freezeShopSchema.safeParse({
        dureeHeures: null,
        motif: "Gel administratif (Indéfini)",
      }).success,
      true,
    );
  });

  it("détecte les boutiques en retard uniquement si actives avec date dépassée", () => {
    const now = new Date("2026-11-30T12:00:00Z").getTime();

    assert.equal(
      isShopOverdue(
        { statut: "active", dateProchainRenouvellement: "2026-11-01T00:00:00Z" },
        now,
      ),
      true,
    );
    assert.equal(
      getShopDisplayStatus(
        { statut: "active", dateProchainRenouvellement: "2026-11-01T00:00:00Z" },
        now,
      ),
      "overdue",
    );
    assert.equal(
      getShopDisplayStatus(
        { statut: "frozen", dateProchainRenouvellement: "2026-11-01T00:00:00Z" },
        now,
      ),
      "frozen",
    );
  });

  it("formate les dates, durées de gel, badges de plan et couleurs de quota", () => {
    const now = new Date("2026-11-30T12:00:00Z").getTime();
    assert.equal(formatFreezeRemainingLabel(null, now), "Gelé – Indéfini");
    assert.equal(
      formatFreezeRemainingLabel("2026-12-07T12:00:00Z", now),
      "Gelé – 7 jours",
    );
    assert.equal(formatShopDate(null), "—");
    assert.match(getPlanBadgeClass("Enterprise"), /purple/);
    assert.match(getPlanBadgeClass("Pro"), /blue/);
    assert.equal(getQuotaBarClass(34), "bg-emerald-500");
    assert.equal(getQuotaBarClass(67), "bg-amber-500");
    assert.equal(getQuotaBarClass(90), "bg-rose-500");
  });
});
