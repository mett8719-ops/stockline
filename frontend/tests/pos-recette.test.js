import assert from "node:assert/strict";
import test from "node:test";
import {
  filterPosProducts,
  getPosCategories,
  normalizePosProduct,
} from "../src/apps/boutique/features/pos/services/catalog.js";
import {
  resolvePayments,
  validateCheckout,
} from "../src/apps/boutique/features/pos/services/payments.js";
import { findProductByBarcode } from "../src/apps/boutique/features/pos/services/scanner.js";
import { buildSalePayload } from "../src/apps/boutique/features/pos/services/submitSale.js";
import { usePosCart } from "../src/apps/boutique/features/pos/store/cartStore.js";
import { buildSalesReportCsv } from "../src/apps/boutique/features/reports/exportCsv.js";

const rice = { id: "a1", name: "Riz", price: 15000, stock: 10, category: "Céréales" };

test("cash overpayment is capped to the total and change goes through montantRemis", () => {
  const result = resolvePayments({
    selectedPayment: "especes",
    paymentBreakdown: { especes: 20000 },
    total: 15000,
  });

  assert.deepEqual(result.paiements, [{ mode: "especes", montant: 15000 }]);
  assert.equal(result.cashTendered, 20000);
  assert.equal(result.change, 5000);
  assert.equal(result.error, null);
});

test("an untouched payment means exact payment with the chosen mode", () => {
  assert.deepEqual(resolvePayments({ selectedPayment: "mobile_money", total: 900 }).paiements, [
    { mode: "mobile_money", montant: 900 },
  ]);
  assert.deepEqual(resolvePayments({ selectedPayment: "especes", total: 900 }).paiements, [
    { mode: "especes", montant: 900 },
  ]);
});

test("payments always sum to the sale total, as the backend requires", () => {
  const mixed = resolvePayments({
    selectedPayment: "mixed",
    paymentBreakdown: { especes: 10000, mobile_money: 10000 },
    total: 15000,
  });
  const sum = mixed.paiements.reduce((acc, line) => acc + line.montant, 0);

  assert.equal(sum, 15000);
  assert.equal(mixed.change, 5000);
  assert.equal(mixed.cashTendered, 10000);
});

test("underpayment and non-cash overpayment are rejected before any API call", () => {
  assert.match(
    resolvePayments({ selectedPayment: "especes", paymentBreakdown: { especes: 100 }, total: 500 }).error,
    /manque 400/,
  );
  assert.match(
    resolvePayments({ selectedPayment: "mobile_money", paymentBreakdown: { mobile_money: 900 }, total: 500 }).error,
    /espèces/,
  );
});

test("credit sales need a registered customer id", () => {
  const base = { items: [{ id: "a1", quantity: 1 }], total: 500, selectedPayment: "credit" };

  assert.match(validateCheckout(base), /client enregistré/);
  assert.equal(validateCheckout({ ...base, clientId: "c1" }), null);
  assert.match(validateCheckout({ ...base, items: [] }), /vide/);
});

test("sale payload carries clientId, cash tendered and the caller's idempotency key", () => {
  const payload = buildSalePayload(
    {
      items: [{ ...rice, quantity: 1 }],
      total: 15000,
      client: "Awa",
      clientId: "c1",
      selectedPayment: "especes",
      paymentBreakdown: { especes: 20000 },
    },
    { clientOperationId: "op-1" },
  );

  assert.equal(payload.clientId, "c1");
  assert.equal(payload.clientOperationId, "op-1");
  assert.equal(payload.montantRemis, 20000);
  assert.deepEqual(payload.paiements, [{ mode: "especes", montant: 15000 }]);
  assert.equal(payload.notes, undefined);
});

test("an out-of-stock product is never added to the cart", () => {
  const cart = usePosCart.getState();
  cart.reset();

  assert.equal(cart.addItem({ ...rice, stock: 0 }), false);
  assert.equal(usePosCart.getState().items.length, 0);

  assert.equal(cart.addItem({ ...rice, stock: 1 }), true);
  assert.equal(cart.addItem({ ...rice, stock: 1 }), false);
  assert.equal(usePosCart.getState().items[0].quantity, 1);
});

test("switching payment mode drops amounts typed for another mode or an older total", () => {
  const cart = usePosCart.getState();
  cart.reset();
  cart.addItem(rice, 1);
  cart.setPaymentAmount(15000);
  cart.setSelectedPayment("mobile_money");

  const state = usePosCart.getState();
  assert.equal(state.paymentAmount, 0);
  assert.equal(state.getPayments().paiements[0].mode, "mobile_money");

  cart.addItem(rice, 1);
  assert.equal(usePosCart.getState().getPayments().paid, 30000);
  assert.equal(usePosCart.getState().getPayments().error, null);
});

test("selecting a customer sets the id and typing a name clears it", () => {
  const cart = usePosCart.getState();
  cart.reset();
  cart.setCustomer({ _id: "c9", nom: "Awa" });
  assert.equal(usePosCart.getState().clientId, "c9");

  cart.setClient("Aw");
  assert.equal(usePosCart.getState().clientId, null);
});

test("catalog helpers map backend products, filter by category, text and barcode", () => {
  const products = [
    normalizePosProduct({ _id: "1", nom: "Riz parfumé", prixVente: 15000, stockActuel: 45, categorieNom: "Céréales", codeBarre: "611 222" }),
    normalizePosProduct({ _id: "2", nom: "Huile 5L", prixVente: 4500, stockActuel: 0, unite: "bidon" }),
  ];

  assert.equal(products[0].price, 15000);
  assert.equal(products[1].category, "Sans catégorie");
  assert.deepEqual(getPosCategories(products), ["Tous", "Céréales", "Sans catégorie"]);
  assert.equal(filterPosProducts(products, { category: "Céréales" }).length, 1);
  assert.equal(filterPosProducts(products, { query: "huile" })[0].id, "2");
  assert.equal(filterPosProducts(products, { query: "611222" })[0].id, "1");
  assert.equal(findProductByBarcode(products, "611222")?.id, "1");
});

test("report CSV keeps negative numbers numeric but still neutralizes text formulas", () => {
  const csv = buildSalesReportCsv({
    periode: { debut: "2026-12-01", fin: "2026-12-09" },
    totaux: { chiffreAffaires: 1000, benefice: 200, nombreVentes: 3, panierMoyen: 333, margeMoyenne: 20 },
    comparatif: { chiffreAffairesPrecedent: 1500, evolutionChiffreAffaires: -33.3, evolutionBenefice: -10 },
    topProduits: [{ nom: "=HYPERLINK(\"x\")", quantiteVendue: 1, chiffreAffaires: 1, benefice: 1 }],
    parCaissier: [],
    parModePaiement: [],
  });

  assert.match(csv, /"-33.3"/);
  assert.doesNotMatch(csv, /"'-33.3"/);
  assert.match(csv, /"'=HYPERLINK/);
});
