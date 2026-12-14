import { create } from "zustand";

import { emptyPaymentBreakdown, resolvePayments, toMoney } from "../services/payments.js";

const initialState = {
  items: [],
  selectedPayment: "especes",
  client: "",
  clientId: null,
  paymentAmount: 0,
  paymentBreakdown: { ...emptyPaymentBreakdown },
  lastSale: null,
};

function computeTotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function totalsFor(items) {
  return {
    items,
    total: computeTotal(items),
    count: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

function sumBreakdown(breakdown) {
  return Object.values(breakdown).reduce((sum, value) => sum + toMoney(value), 0);
}

const cartStore = create((set, get) => ({
  ...initialState,
  total: 0,
  count: 0,

  // Changer de mode repart d'un règlement exact : les montants saisis pour un
  // autre mode (ou pour un ancien total) ne doivent pas rester appliqués.
  setSelectedPayment: (selectedPayment) =>
    set({
      selectedPayment,
      paymentBreakdown: { ...emptyPaymentBreakdown },
      paymentAmount: 0,
    }),

  setClient: (client) => set({ client, clientId: null }),

  setCustomer: (customer) =>
    set(
      customer
        ? { client: customer.nom ?? "", clientId: customer.id ?? customer._id ?? null }
        : { client: "", clientId: null },
    ),

  setPaymentBreakdown: (paymentBreakdown) =>
    set((state) => {
      const nextBreakdown = {
        ...emptyPaymentBreakdown,
        ...state.paymentBreakdown,
        ...paymentBreakdown,
      };

      return {
        paymentBreakdown: nextBreakdown,
        paymentAmount: sumBreakdown(nextBreakdown),
      };
    }),

  setPaymentAmount: (paymentAmount) =>
    set((state) => {
      const numericValue = toMoney(paymentAmount);
      const key = state.selectedPayment === "mobile_money" ? "mobile_money" : "especes";

      return {
        paymentAmount: numericValue,
        paymentBreakdown: { ...state.paymentBreakdown, [key]: numericValue },
      };
    }),

  getPayments: () => {
    const { selectedPayment, paymentBreakdown, total } = get();
    return resolvePayments({ selectedPayment, paymentBreakdown, total });
  },

  getPaymentTotal: () => get().getPayments().paid,

  getChange: () => get().getPayments().change,

  reset: () => set({ ...initialState, total: 0, count: 0 }),

  addItem: (product, quantity = 1) => {
    if (!product || !product.id) {
      throw new Error("Produit invalide.");
    }

    const nextQuantity = Number(quantity);
    if (!Number.isFinite(nextQuantity) || nextQuantity <= 0) {
      throw new Error("La quantité doit être supérieure à zéro.");
    }

    // Produit épuisé ou stock déjà entièrement dans le panier : on n'ajoute rien.
    const stock = Number(product.stock ?? 0);
    const existingItem = get().items.find((item) => item.id === product.id);
    const addable = Math.min(nextQuantity, stock - (existingItem?.quantity ?? 0));

    if (!(addable > 0)) {
      return false;
    }

    set((state) => {
      const nextItems = existingItem
        ? state.items.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + addable } : item,
          )
        : [...state.items, { ...product, quantity: addable }];

      return totalsFor(nextItems);
    });

    return true;
  },

  updateQuantity: (productId, quantity) => {
    const nextQuantity = Number(quantity);

    if (!Number.isFinite(nextQuantity) || nextQuantity <= 0) {
      throw new Error("La quantité doit être supérieure à zéro.");
    }

    const item = get().items.find((entry) => entry.id === productId);
    if (!item) {
      throw new Error("Produit introuvable dans le panier.");
    }

    const stock = Number(item.stock ?? 0);
    const boundedQuantity = stock > 0 ? Math.min(nextQuantity, stock) : nextQuantity;

    set((state) =>
      totalsFor(
        state.items.map((entry) =>
          entry.id === productId ? { ...entry, quantity: boundedQuantity } : entry,
        ),
      ),
    );
  },

  removeItem: (productId) =>
    set((state) => totalsFor(state.items.filter((item) => item.id !== productId))),

  /** Vide le panier une fois la vente confirmée par le serveur. */
  submitSale: () => {
    const { items, client, clientId, selectedPayment, total, getPayments } = get();

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Le panier est vide.");
    }

    const trimmedClient = (client || "").trim();

    if (selectedPayment === "credit" && !trimmedClient) {
      throw new Error("Le client est obligatoire pour une vente à crédit.");
    }

    const payments = getPayments();

    if (payments.error) {
      throw new Error(payments.error);
    }

    const amounts = { ...emptyPaymentBreakdown };
    for (const line of payments.paiements) {
      amounts[line.mode] = line.montant;
    }

    const sale = {
      id: globalThis.crypto?.randomUUID?.() ?? `sale-${Date.now()}`,
      client: trimmedClient || "Client général",
      clientId,
      items: items.map((item) => ({ ...item })),
      total: Number(total || 0),
      paymentMethod: selectedPayment,
      paymentAmount: payments.paid,
      amounts,
      change: payments.change,
      createdAt: new Date().toISOString(),
    };

    set({
      items: [],
      total: 0,
      count: 0,
      client: "",
      clientId: null,
      selectedPayment: "especes",
      paymentAmount: 0,
      paymentBreakdown: { ...emptyPaymentBreakdown },
      lastSale: sale,
    });

    return sale;
  },
}));

const originalGetState = cartStore.getState.bind(cartStore);

cartStore.getState = () =>
  new Proxy(originalGetState(), {
    get(target, property, receiver) {
      const current = originalGetState();

      if (Reflect.has(current, property)) {
        const value = current[property];
        return typeof value === "function" ? value.bind(current) : value;
      }

      return Reflect.get(target, property, receiver);
    },
  });

export const usePosCart = cartStore;
