import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatMrrEvolution,
  formatTenantGrowth,
  formatActivityDot,
  formatActivityTime,
  formatMrrTick,
  computeMrrGrowthLabel,
} from "../src/apps/platform/features/overview/schemas.js";

describe("overview & analytics schemas", () => {
  it("formatMrrEvolution formats YYYY-MM into French month labels", () => {
    const input = [
      { mois: "2023-07", montant: 2000000 },
      { mois: "2024-01", montant: 7100000 },
    ];
    const result = formatMrrEvolution(input);
    assert.deepEqual(result, [
      { mois: "Jul", montant: 2000000 },
      { mois: "Jan", montant: 7100000 },
    ]);
  });

  it("formatTenantGrowth preserves nouvelles and totalActifs", () => {
    const input = [
      { mois: "2023-08", nouvelles: 110, totalActifs: 820 },
      { mois: "2023-09", nouvelles: 130, totalActifs: 920 },
    ];
    const result = formatTenantGrowth(input);
    assert.deepEqual(result, [
      { mois: "Aoû", nouvelles: 110, totalActifs: 820 },
      { mois: "Sep", nouvelles: 130, totalActifs: 920 },
    ]);
  });

  it("formatActivityDot maps action types to expected colors", () => {
    assert.equal(formatActivityDot("billing.paid"), "bg-green-500");
    assert.equal(formatActivityDot("signup.approved"), "bg-green-500");
    assert.equal(formatActivityDot("signup.pending"), "bg-orange-400");
    assert.equal(formatActivityDot("shop.frozen"), "bg-red-500");
    assert.equal(formatActivityDot("shop.banned"), "bg-red-500");
    assert.equal(formatActivityDot("shop.suspended"), "bg-red-500");
  });

  it("formatActivityTime formats relative timestamps", () => {
    const tenMinAgo = new Date(Date.now() - 10 * 60000).toISOString();
    assert.equal(formatActivityTime(tenMinAgo), "Il y a 10 min");

    const twoHoursAgo = new Date(Date.now() - 2 * 3600000).toISOString();
    assert.equal(formatActivityTime(twoHoursAgo), "Il y a 2h");

    assert.equal(formatActivityTime(null), "");
  });

  it("formatMrrTick and computeMrrGrowthLabel format values", () => {
    assert.equal(formatMrrTick(4000000), "4.0M");
    assert.equal(formatMrrTick(50000), "50K");
    assert.equal(
      computeMrrGrowthLabel([
        { montant: 2800000 },
        { montant: 4500000 },
        { montant: 7100000 },
      ]),
      "+154% en 2 mois",
    );
  });
});
