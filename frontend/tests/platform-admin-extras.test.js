import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildInvoicesCsv,
  formatCdf,
  getInvoiceStatusMeta,
} from "../src/apps/platform/features/invoices/schemas.js";
import {
  getTicketPriorityMeta,
  getTicketStatusMeta,
} from "../src/apps/platform/features/tickets/schemas.js";
import {
  formatRelativeNotificationTime,
  validateBroadcastForm,
} from "../src/apps/platform/features/notifications/schemas.js";

describe("Platform Invoices, Tickets & Notifications Broadcast", () => {
  it("formatCdf et getInvoiceStatusMeta formatent correctement les factures", () => {
    assert.match(formatCdf(45000), /45[\s\u00a0\u202f]?000 FCFA/);
    assert.equal(getInvoiceStatusMeta("paye").label, "Payé");
    assert.equal(getInvoiceStatusMeta("en_retard").label, "En retard");
    assert.equal(getInvoiceStatusMeta("en_attente").label, "En attente");
  });

  it("buildInvoicesCsv neutralise les formules et inclut les colonnes attendues", () => {
    const csv = buildInvoicesCsv([
      {
        numero: "PF-2024-0142",
        shopNom: "=SUM(A1:A2)",
        planNom: "Pro",
        periode: "Jan 2024",
        montant: 45000,
        dateEcheance: "2024-01-15T00:00:00.000Z",
        statut: "paye",
      },
    ]);
    assert.ok(csv.includes("N° Facture"));
    assert.ok(csv.includes("'=SUM(A1:A2)"));
    assert.ok(csv.includes("Payé"));
  });

  it("getTicketStatusMeta et getTicketPriorityMeta mappent les statuts et priorités", () => {
    assert.equal(getTicketStatusMeta("en_cours").label, "En cours");
    assert.equal(getTicketStatusMeta("resolu").label, "Résolu");
    assert.equal(getTicketPriorityMeta("urgente").label, "Urgente");
    assert.equal(getTicketPriorityMeta("haute").label, "Haute");
  });

  it("validateBroadcastForm valide le titre, le message et les cibles", () => {
    const errEmpty = validateBroadcastForm({
      titre: "OK",
      message: "123",
      cibleType: "roles",
      rolesCibles: [],
    });
    assert.ok(errEmpty.titre);
    assert.ok(errEmpty.message);
    assert.ok(errEmpty.rolesCibles);

    const errPlans = validateBroadcastForm({
      titre: "Incident Orange Money",
      message: "Perturbation en cours sur les paiements Mobile Money.",
      cibleType: "plans",
      plansCibles: [],
    });
    assert.ok(errPlans.plansCibles);
    assert.equal(errPlans.titre, undefined);

    const valid = validateBroadcastForm({
      titre: "Maintenance planifiée",
      message: "Une maintenance aura lieu ce soir à 23h00.",
      cibleType: "roles",
      rolesCibles: ["admin", "caissier"],
    });
    assert.deepEqual(valid, {});
  });

  it("formatRelativeNotificationTime formate les dates récentes", () => {
    const recent = new Date(Date.now() - 12 * 60000).toISOString();
    assert.equal(formatRelativeNotificationTime(recent), "Il y a 12 min");
    assert.equal(formatRelativeNotificationTime(null), "");
  });
});
