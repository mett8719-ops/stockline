import { History, RefreshCw, Search, ShoppingCart, Smartphone, Trash2 } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button.jsx";
import Modal from "@/components/ui/Modal.jsx";
import { formatMoney } from "@/core/utils/formatMoney.js";
import CustomerPicker from "../components/CustomerPicker.jsx";
import ProductGrid from "../components/ProductGrid.jsx";
import ReceiptModal from "../components/ReceiptModal.jsx";
import { useCheckout, usePosCatalog } from "../hooks.js";
import { ALL_CATEGORIES, filterPosProducts, getPosCategories } from "../services/catalog.js";
import { checkoutPaymentOptions, getPaymentLabel, resolvePayments } from "../services/payments.js";
import { findProductByBarcode } from "../services/scanner.js";
import { usePosCart } from "../store/cartStore.js";

const linkButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";

const amountInputClass =
  "min-h-11 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500";

function isTypingTarget(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export default function PosPage() {
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [searchMessage, setSearchMessage] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(true);
  const searchRef = useRef(null);

  const catalogQuery = usePosCatalog();
  const checkout = useCheckout();
  const {
    items,
    total,
    count,
    removeItem,
    updateQuantity,
    selectedPayment,
    setSelectedPayment,
    client,
    clientId,
    paymentBreakdown,
    setPaymentBreakdown,
    setPaymentAmount,
    addItem,
  } = usePosCart();
  const payments = useMemo(
    () => resolvePayments({ selectedPayment, paymentBreakdown, total }),
    [selectedPayment, paymentBreakdown, total],
  );

  const products = useMemo(() => catalogQuery.data ?? [], [catalogQuery.data]);
  const categories = useMemo(() => getPosCategories(products), [products]);
  const filteredProducts = useMemo(
    () => filterPosProducts(products, { category: activeCategory, query: deferredQuery }),
    [products, activeCategory, deferredQuery],
  );
  const stockIssueNames = useMemo(() => new Set(checkout.stockIssues), [checkout.stockIssues]);

  // Raccourci « / » : focus immédiat sur la recherche (douchette code-barres).
  useEffect(() => {
    function handleShortcut(event) {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !isTypingTarget(event.target)) {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }

    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  function handleSearchKeyDown(event) {
    if (event.key !== "Enter") return;
    event.preventDefault();

    const code = query.trim();
    if (!code) return;

    // La douchette « tape » le code puis envoie Entrée : on ajoute directement.
    const scanned = findProductByBarcode(products, code);
    const candidate = scanned ?? (filteredProducts.length === 1 ? filteredProducts[0] : undefined);

    if (!candidate) {
      setSearchMessage(
        filteredProducts.length === 0
          ? "Aucun produit ne correspond à ce code."
          : "Plusieurs produits correspondent : précisez la recherche.",
      );
      return;
    }

    if (addItem(candidate)) {
      setSearchMessage(`${candidate.name} ajouté au panier.`);
      setQuery("");
    } else {
      setSearchMessage(`${candidate.name} : stock insuffisant.`);
    }
  }

  function openCheckout() {
    if (items.length === 0) return;
    checkout.clearFeedback();
    setCheckoutOpen(true);
  }

  async function confirmSale() {
    const sale = await checkout.submit();
    if (sale) {
      setCheckoutOpen(false);
    }
  }

  const checkoutBlocked = items.length === 0 || (selectedPayment === "credit" && !clientId);

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2.15fr)_380px]">
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm focus-within:border-blue-500">
              <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <input
                ref={searchRef}
                aria-label="Rechercher un produit ou scanner un code-barres (raccourci : /)"
                className="w-full border-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchMessage("");
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Rechercher ou scanner un code-barres…  ( / )"
                type="search"
                value={query}
              />
            </div>
            <div className="flex gap-2">
              <Link to="/pos/mobile" className={linkButtonClass}>
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                Mobile
              </Link>
              <Link to="/pos/history" className={linkButtonClass}>
                <History className="h-4 w-4" aria-hidden="true" />
                Historique
              </Link>
            </div>
          </div>

          <p className="sr-only" role="status" aria-live="polite">
            {searchMessage}
          </p>
          {searchMessage && (
            <p className="mb-3 rounded-lg bg-white px-3 py-2 text-sm text-slate-600 shadow-sm" aria-hidden="true">
              {searchMessage}
            </p>
          )}

          <div className="mb-4 flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
                className={`min-h-9 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  activeCategory === category
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {catalogQuery.isLoading ? (
            <div
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
              aria-busy="true"
              aria-label="Chargement du catalogue"
            >
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="h-[150px] animate-pulse rounded-xl bg-slate-200" />
              ))}
            </div>
          ) : catalogQuery.isError ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="font-medium text-red-700">Impossible de charger le catalogue produits.</p>
              <Button className="mt-3" variant="secondary" onClick={() => catalogQuery.refetch()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Réessayer
              </Button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
              <p className="font-medium text-slate-700">
                {products.length === 0 ? "Aucun produit dans le catalogue" : "Aucun produit trouvé"}
              </p>
              <p className="text-sm">
                {products.length === 0
                  ? "Ajoutez des produits depuis la page Produits."
                  : "Modifiez la recherche ou la catégorie."}
              </p>
            </div>
          ) : (
            <ProductGrid
              key={JSON.stringify([activeCategory, deferredQuery])}
              products={filteredProducts}
            />
          )}
        </section>

        <aside
          aria-label="Panier"
          className={`h-fit rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm xl:sticky xl:top-4 ${cartOpen ? "" : "xl:w-[90px]"}`}
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-200 pb-3 text-lg font-semibold text-slate-800">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              {cartOpen && <span>Panier</span>}
              {!cartOpen && count > 0 && (
                <span className="rounded-full bg-blue-600 px-2 text-xs text-white">{count}</span>
              )}
            </div>
            <button
              type="button"
              aria-expanded={cartOpen}
              className="min-h-9 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600"
              onClick={() => setCartOpen((current) => !current)}
            >
              {cartOpen ? "Réduire" : "Ouvrir"}
            </button>
          </div>

          {!cartOpen ? null : (
            <>
              {items.length === 0 ? (
                <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 text-center text-slate-500">
                  <ShoppingCart className="h-14 w-14 text-slate-300" aria-hidden="true" />
                  <div>
                    <p className="text-lg font-medium text-slate-700">Panier vide</p>
                    <p className="text-sm">Sélectionnez des produits</p>
                  </div>
                </div>
              ) : (
                <ul className="max-h-[42vh] space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => {
                    const hasStockIssue = stockIssueNames.has(item.name);

                    return (
                      <li
                        key={item.id}
                        className={`rounded-xl border p-3 ${
                          hasStockIssue
                            ? "border-red-400 bg-red-50 ring-1 ring-red-300"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="mb-2 flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-slate-800">{item.name}</p>
                            <p className="text-xs text-slate-500">{formatMoney(item.price)} / unité</p>
                            {hasStockIssue && (
                              <p className="mt-1 text-xs font-semibold text-red-700">
                                Stock insuffisant — réduisez la quantité ou retirez la ligne.
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="rounded-md p-2 text-slate-400 transition hover:text-red-500"
                            aria-label={`Retirer ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1 py-1">
                            <button
                              type="button"
                              className="h-9 w-9 rounded-md text-lg text-slate-600 hover:bg-slate-200"
                              onClick={() => {
                                if (item.quantity <= 1) {
                                  removeItem(item.id);
                                  return;
                                }
                                updateQuantity(item.id, item.quantity - 1);
                              }}
                              aria-label={`Diminuer la quantité de ${item.name}`}
                            >
                              −
                            </button>
                            <span className="min-w-6 text-center text-sm font-medium text-slate-700" aria-live="polite">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= item.stock}
                              className="h-9 w-9 rounded-md text-lg text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              aria-label={`Augmenter la quantité de ${item.name}`}
                            >
                              +
                            </button>
                          </div>

                          <span className="text-base font-semibold text-slate-800">
                            {formatMoney(item.price * item.quantity)}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">
                    {count} article{count > 1 ? "s" : ""}
                  </span>
                  <span className="text-3xl font-black text-slate-900">{formatMoney(total)}</span>
                </div>

                <CustomerPicker />

                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Mode de paiement">
                  {checkoutPaymentOptions.map((method) => (
                    <button
                      key={method.key}
                      type="button"
                      aria-pressed={selectedPayment === method.key}
                      onClick={() => setSelectedPayment(method.key)}
                      className={`min-h-11 rounded-lg border px-2 py-2 text-sm font-medium transition ${
                        selectedPayment === method.key
                          ? "border-blue-500 bg-blue-50 text-blue-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {method.label}
                    </button>
                  ))}
                </div>

                {selectedPayment === "mixed" && (
                  <div className="space-y-3">
                    <label className="block">
                      <span className="mb-1 block text-sm text-slate-600">Espèces remises</span>
                      <input
                        className={amountInputClass}
                        inputMode="numeric"
                        min={0}
                        onChange={(event) =>
                          setPaymentBreakdown({ ...paymentBreakdown, especes: Number(event.target.value || 0) })
                        }
                        type="number"
                        value={paymentBreakdown.especes || ""}
                        placeholder="0"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-sm text-slate-600">Mobile Money</span>
                      <input
                        className={amountInputClass}
                        inputMode="numeric"
                        min={0}
                        onChange={(event) =>
                          setPaymentBreakdown({ ...paymentBreakdown, mobile_money: Number(event.target.value || 0) })
                        }
                        type="number"
                        value={paymentBreakdown.mobile_money || ""}
                        placeholder="0"
                      />
                    </label>
                  </div>
                )}

                {selectedPayment === "especes" && (
                  <label className="block">
                    <span className="mb-1 block text-sm text-slate-600">Montant remis (laisser vide = exact)</span>
                    <input
                      className={amountInputClass}
                      inputMode="numeric"
                      min={0}
                      onChange={(event) => setPaymentAmount(Number(event.target.value || 0))}
                      type="number"
                      value={paymentBreakdown.especes || ""}
                      placeholder={String(total)}
                    />
                  </label>
                )}

                {selectedPayment === "credit" && !clientId && (
                  <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Une vente à crédit doit être rattachée à un client enregistré.
                  </p>
                )}

                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>Total encaissé</span>
                    <strong className="text-slate-900">{formatMoney(payments.paid)}</strong>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span>Monnaie à rendre</span>
                    <strong className="text-emerald-700">{formatMoney(payments.change)}</strong>
                  </div>
                  {payments.error && selectedPayment !== "credit" && items.length > 0 && (
                    <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                      {payments.error}
                    </p>
                  )}
                </div>

                {checkout.error && !checkoutOpen && (
                  <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {checkout.error}
                  </p>
                )}

                <Button
                  className="w-full !min-h-12 text-base"
                  disabled={checkoutBlocked || Boolean(payments.error && selectedPayment !== "credit")}
                  onClick={openCheckout}
                >
                  Valider la vente
                </Button>
              </div>
            </>
          )}
        </aside>
      </div>

      <Modal
        isOpen={checkoutOpen}
        onClose={() => !checkout.isSubmitting && setCheckoutOpen(false)}
        size="sm"
        title="Confirmer la vente"
        footer={
          <>
            <Button variant="secondary" disabled={checkout.isSubmitting} onClick={() => setCheckoutOpen(false)}>
              Annuler
            </Button>
            <Button isLoading={checkout.isSubmitting} onClick={confirmSale}>
              Confirmer
            </Button>
          </>
        }
      >
        <div className="space-y-2 text-sm text-slate-600">
          <p>
            Client : <span className="font-medium text-slate-800">{client || "Client général"}</span>
          </p>
          <p>
            Mode de paiement :{" "}
            <span className="font-medium text-slate-800">{getPaymentLabel(selectedPayment)}</span>
          </p>
          <p>
            Total : <span className="text-lg font-bold text-slate-900">{formatMoney(total)}</span>
          </p>
          <p>
            Monnaie à rendre :{" "}
            <span className="font-medium text-slate-800">{formatMoney(payments.change)}</span>
          </p>
        </div>

        {checkout.error && (
          <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {checkout.error}
          </p>
        )}
      </Modal>

      <ReceiptModal
        sale={checkout.receipt?.sale}
        change={checkout.receipt?.change}
        onClose={() => {
          checkout.closeReceipt();
          searchRef.current?.focus();
        }}
      />
    </main>
  );
}
