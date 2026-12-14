import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { parseApiError } from "@/core/api/errors.js";
import { cancelSale, fetchPosCatalog, getSale, getSales } from "./api.js";
import { validateCheckout } from "./services/payments.js";
import { getStockIssueNames, submitSaleToApi } from "./services/submitSale.js";
import { usePosCart } from "./store/cartStore.js";

export function useSalesHistory(filters = {}) {
  return useQuery({
    queryKey: ["sales", "history", filters],
    queryFn: () => getSales(filters),
    staleTime: 30_000,
  });
}

export function useSaleDetail(id) {
  return useQuery({
    queryKey: ["sales", "detail", id],
    queryFn: () => getSale(id),
    enabled: Boolean(id),
  });
}

export function useCancelSale() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, motif }) => cancelSale(id, motif),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["pos", "catalog"] });
    },
  });
}

export const posCatalogKey = ["pos", "catalog"];

export function usePosCatalog() {
  return useQuery({
    queryKey: posCatalogKey,
    queryFn: ({ signal }) => fetchPosCatalog({ signal }),
    staleTime: 60_000,
  });
}

/**
 * Validation d'une vente : contrôles locaux, appel API, reçu, vidage du panier.
 *
 * - `isSubmitting` bloque le double clic (sinon deux ventes partent).
 * - la clé d'idempotence est conservée tant que le contenu de la vente ne
 *   change pas : un nouvel essai après une coupure réseau ne crée pas de doublon.
 * - `stockIssues` liste les produits refusés pour stock insuffisant.
 */
export function useCheckout() {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [stockIssues, setStockIssues] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const operationRef = useRef({ signature: "", id: "" });
  const lockRef = useRef(false);

  const clearFeedback = useCallback(() => {
    setError("");
    setStockIssues([]);
  }, []);

  const submit = useCallback(async () => {
    if (lockRef.current) return null;

    const cart = usePosCart.getState();
    const cartState = {
      items: cart.items,
      total: cart.total,
      client: cart.client,
      clientId: cart.clientId,
      selectedPayment: cart.selectedPayment,
      paymentBreakdown: cart.paymentBreakdown,
    };

    const validationError = validateCheckout(cartState);
    if (validationError) {
      setError(validationError);
      setStockIssues([]);
      return null;
    }

    const signature = JSON.stringify([
      cartState.items.map((item) => [item.id, item.quantity, item.price]),
      cartState.clientId,
      cartState.selectedPayment,
      cartState.paymentBreakdown,
    ]);

    if (operationRef.current.signature !== signature) {
      operationRef.current = {
        signature,
        id: globalThis.crypto?.randomUUID?.() ?? `op-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      };
    }

    lockRef.current = true;
    setIsSubmitting(true);
    clearFeedback();

    try {
      const { sale } = await submitSaleToApi(cartState, {
        clientOperationId: operationRef.current.id,
      });
      const change = cart.getChange();

      usePosCart.getState().submitSale();
      operationRef.current = { signature: "", id: "" };
      setReceipt({ sale, change });
      queryClient.invalidateQueries({ queryKey: posCatalogKey });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      return sale;
    } catch (caught) {
      const apiError = parseApiError(caught);
      const names = getStockIssueNames(caught);
      setStockIssues(names);
      setError(
        names.length > 0
          ? `${apiError.message} : ${names.join(", ")}`
          : apiError.message,
      );

      if (names.length > 0) {
        queryClient.invalidateQueries({ queryKey: posCatalogKey });
      }

      return null;
    } finally {
      lockRef.current = false;
      setIsSubmitting(false);
    }
  }, [clearFeedback, queryClient]);

  return {
    submit,
    isSubmitting,
    error,
    stockIssues,
    receipt,
    clearFeedback,
    closeReceipt: () => setReceipt(null),
  };
}
