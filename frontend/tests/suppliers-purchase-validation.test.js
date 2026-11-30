import test from "node:test";
import assert from "node:assert/strict";
import {
  calculatePurchaseTotal,
  createSupplierPurchaseSchema,
} from "../src/apps/boutique/features/suppliers/purchaseSchema.js";

const validPurchase = {
  lignes: [
    { produitId: "507f1f77bcf86cd799439011", quantite: 2, prixAchat: 1250 },
    { produitId: "507f1f77bcf86cd799439012", quantite: 1.5, prixAchat: 500 },
  ],
  montantPaye: 1000,
  modePaiement: "mobile_money",
};

test("purchase schema accepts a valid delivery and rounds computed totals", () => {
  assert.equal(calculatePurchaseTotal(validPurchase.lignes), 3250);
  assert.deepEqual(
    createSupplierPurchaseSchema.parse(validPurchase),
    validPurchase,
  );
});

test("purchase schema rejects empty deliveries, invalid quantities, and malformed product IDs", () => {
  assert.equal(
    createSupplierPurchaseSchema.safeParse({ ...validPurchase, lignes: [] }).success,
    false,
  );
  assert.equal(
    createSupplierPurchaseSchema.safeParse({
      ...validPurchase,
      lignes: [{ ...validPurchase.lignes[0], quantite: 0 }],
    }).success,
    false,
  );
  assert.equal(
    createSupplierPurchaseSchema.safeParse({
      ...validPurchase,
      lignes: [{ ...validPurchase.lignes[0], produitId: "not-an-id" }],
    }).success,
    false,
  );
});

test("purchase schema does not allow cash paid above the delivery total", () => {
  const result = createSupplierPurchaseSchema.safeParse({
    ...validPurchase,
    montantPaye: 4000,
  });

  assert.equal(result.success, false);
  assert.equal(
    result.error.issues.some((issue) => issue.path[0] === "montantPaye"),
    true,
  );
});

test("purchase schema requires payment method only when cash is paid", () => {
  assert.equal(
    createSupplierPurchaseSchema.safeParse({
      ...validPurchase,
      montantPaye: 0,
      modePaiement: undefined,
    }).success,
    true,
  );
  assert.equal(
    createSupplierPurchaseSchema.safeParse({
      ...validPurchase,
      modePaiement: undefined,
    }).success,
    false,
  );
});
