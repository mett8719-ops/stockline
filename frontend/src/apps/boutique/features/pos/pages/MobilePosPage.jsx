import { Camera, CameraOff, RefreshCw, Search, ShoppingCart, Trash2 } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button.jsx";
import { useActiveFeatures } from "@/core/hooks/useActiveFeatures.js";
import { formatMoney } from "@/core/utils/formatMoney.js";
import CustomerPicker from "../components/CustomerPicker.jsx";
import ReceiptModal from "../components/ReceiptModal.jsx";
import { useCheckout, usePosCatalog } from "../hooks.js";
import {
  ALL_CATEGORIES,
  filterPosProducts,
  getPosCategories,
  isLowStock,
  isOutOfStock,
} from "../services/catalog.js";
import { checkoutPaymentOptions, resolvePayments } from "../services/payments.js";
import { findProductByBarcode, supportsCameraScanning } from "../services/scanner.js";
import { usePosCart } from "../store/cartStore.js";

const MAX_LISTED_PRODUCTS = 40;
const SCAN_COOLDOWN_MS = 1500;

const fieldClass =
  "min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-brand-500";

export default function MobilePosPage() {
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [scanMessage, setScanMessage] = useState("");
  const videoRef = useRef(null);
  const lastScanRef = useRef({ code: "", at: 0 });
  const { isFeatureEnabled } = useActiveFeatures();
  const scannerEnabled = isFeatureEnabled("barcode_scanner_web", true);

  const catalogQuery = usePosCatalog();
  const checkout = useCheckout();
  const {
    items,
    total,
    count,
    addItem,
    removeItem,
    updateQuantity,
    selectedPayment,
    setSelectedPayment,
    clientId,
    paymentBreakdown,
    setPaymentBreakdown,
    setPaymentAmount,
  } = usePosCart();

  const products = useMemo(() => catalogQuery.data ?? [], [catalogQuery.data]);
  const categories = useMemo(() => getPosCategories(products), [products]);
  const filteredProducts = useMemo(
    () => filterPosProducts(products, { category: activeCategory, query: deferredQuery }),
    [products, activeCategory, deferredQuery],
  );
  const payments = useMemo(
    () => resolvePayments({ selectedPayment, paymentBreakdown, total }),
    [selectedPayment, paymentBreakdown, total],
  );
  const stockIssueNames = useMemo(() => new Set(checkout.stockIssues), [checkout.stockIssues]);
  const cameraSupported = supportsCameraScanning();

  function addProduct(product) {
    if (addItem(product)) {
      setScanMessage(`${product.name} ajouté au panier.`);
      return true;
    }

    setScanMessage(
      isOutOfStock(product)
        ? `${product.name} : rupture de stock.`
        : `${product.name} : tout le stock disponible est déjà dans le panier.`,
    );
    return false;
  }

  function handleAddByCode(rawCode) {
    const product = findProductByBarcode(products, rawCode);

    if (!product) {
      setScanMessage("Produit introuvable pour ce code-barres.");
      return false;
    }

    return addProduct(product);
  }

  const handleAddByCodeRef = useRef(handleAddByCode);

  useEffect(() => {
    handleAddByCodeRef.current = handleAddByCode;
  });

  useEffect(() => {
    if (!scannerOpen || !cameraSupported || !videoRef.current) {
      return undefined;
    }

    let isMounted = true;
    let stream = null;
    let timer = 0;

    const startScanner = async () => {
      try {
        const detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "code_128", "code_39", "qr_code"],
        });

        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });

        if (!isMounted || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        const scanLoop = async () => {
          if (!isMounted || !videoRef.current) {
            return;
          }

          try {
            const barcodes = await detector.detect(videoRef.current);
            const detected = barcodes.find((entry) => entry?.rawValue);
            const now = Date.now();
            const last = lastScanRef.current;

            // Même code : on laisse passer un délai pour pouvoir scanner
            // deux fois le même article sans l'ajouter en rafale.
            if (detected && (detected.rawValue !== last.code || now - last.at > SCAN_COOLDOWN_MS)) {
              lastScanRef.current = { code: detected.rawValue, at: now };
              handleAddByCodeRef.current(detected.rawValue);
            }
          } catch {
            // Aucun code lisible dans l'image : on retente au tour suivant.
          }

          if (isMounted) {
            timer = window.setTimeout(scanLoop, 400);
          }
        };

        scanLoop();
      } catch {
        if (isMounted) {
          setScanMessage("Caméra non disponible. Autorisez l’accès ou saisissez le code manuellement.");
        }
      }
    };

    startScanner();

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      lastScanRef.current = { code: "", at: 0 };
    };
  }, [scannerOpen, cameraSupported]);

  function handleSearchKeyDown(event) {
    if (event.key !== "Enter") return;
    event.preventDefault();

    const code = query.trim();
    if (!code) return;

    const scanned = findProductByBarcode(products, code);
    const candidate = scanned ?? (filteredProducts.length === 1 ? filteredProducts[0] : undefined);

    if (candidate) {
      if (addProduct(candidate)) setQuery("");
    } else {
      setScanMessage(
        filteredProducts.length === 0
          ? "Aucun produit ne correspond."
          : "Plusieurs produits correspondent : précisez la recherche.",
      );
    }
  }

  const listedProducts = filteredProducts.slice(0, MAX_LISTED_PRODUCTS);
  const paymentBlocked = Boolean(payments.error && selectedPayment !== "credit");
  const submitDisabled = items.length === 0 || paymentBlocked || (selectedPayment === "credit" && !clientId);

  return (
    <main className="min-h-screen bg-slate-100 p-4 text-slate-900">
      <div className="mx-auto max-w-md space-y-4">
        <header className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-brand-700">Caisse mobile</p>
              <h1 className="text-xl font-bold text-slate-900">Boutique POS</h1>
            </div>
            <Link to="/pos" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-brand-700">
              Version bureau
            </Link>
          </div>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              aria-label="Rechercher un produit ou un code-barres"
              className="min-h-6 w-full border-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              onChange={(event) => {
                setQuery(event.target.value);
                setScanMessage("");
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Produit ou code-barres"
              type="search"
              value={query}
            />
          </div>

          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
                className={`min-h-9 shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  activeCategory === category
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {scannerEnabled && (
            <button
              type="button"
              aria-expanded={scannerOpen}
              onClick={() => setScannerOpen((current) => !current)}
              className="mb-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700"
            >
              {scannerOpen ? (
                <CameraOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Camera className="h-4 w-4" aria-hidden="true" />
              )}
              {scannerOpen ? "Fermer le scanner" : "Scanner un code-barres"}
            </button>
          )}

          {scannerEnabled && scannerOpen && (
            <div className="mb-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {cameraSupported ? (
                <video
                  ref={videoRef}
                  className="h-52 w-full object-cover"
                  playsInline
                  muted
                  aria-label="Aperçu de la caméra"
                />
              ) : (
                <div className="flex h-32 items-center justify-center px-4 text-center text-sm text-slate-500">
                  Le scan caméra n’est pas disponible sur cet appareil. Saisissez le code-barres manuellement.
                </div>
              )}

              <form
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!manualCode.trim()) {
                    setScanMessage("Saisissez un code avant d’ajouter.");
                    return;
                  }
                  if (handleAddByCode(manualCode)) setManualCode("");
                }}
              >
                <input
                  aria-label="Code-barres manuel"
                  className="min-h-11 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-brand-500"
                  inputMode="numeric"
                  onChange={(event) => setManualCode(event.target.value)}
                  placeholder="Code-barres"
                  value={manualCode}
                />
                <button
                  type="submit"
                  className="min-h-11 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white"
                >
                  Ajouter
                </button>
              </form>
            </div>
          )}

          {scanMessage && (
            <p role="status" aria-live="polite" className="mb-3 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
              {scanMessage}
            </p>
          )}

          {catalogQuery.isLoading ? (
            <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">
              Chargement du catalogue…
            </p>
          ) : catalogQuery.isError ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
              <p className="text-sm font-medium text-red-700">Impossible de charger les produits.</p>
              <Button className="mt-2" variant="secondary" onClick={() => catalogQuery.refetch()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Réessayer
              </Button>
            </div>
          ) : listedProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Aucun produit trouvé.</p>
          ) : (
            <>
              <ul className="space-y-2" aria-label="Produits">
                {listedProducts.map((product) => {
                  const outOfStock = isOutOfStock(product);

                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addProduct(product)}
                        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-800">{product.name}</span>
                          <span
                            className={`block text-xs ${
                              outOfStock ? "font-semibold text-red-600" : isLowStock(product) ? "text-amber-600" : "text-slate-500"
                            }`}
                          >
                            {outOfStock ? "Rupture de stock" : `Stock : ${product.stock} ${product.unit}`.trim()}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-bold text-brand-700">{formatMoney(product.price)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {filteredProducts.length > MAX_LISTED_PRODUCTS && (
                <p className="mt-2 text-center text-xs text-slate-500">
                  {filteredProducts.length - MAX_LISTED_PRODUCTS} autres produits : affinez la recherche.
                </p>
              )}
            </>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm" aria-label="Panier">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Panier</h2>
            <span className="text-sm text-slate-500">
              {count} article{count > 1 ? "s" : ""}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center text-sm text-slate-500">
              <ShoppingCart className="mb-2 h-8 w-8 text-slate-300" aria-hidden="true" />
              Commencez par scanner ou choisir un produit.
            </div>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => {
                const hasStockIssue = stockIssueNames.has(item.name);

                return (
                  <li
                    key={item.id}
                    className={`rounded-xl border p-2 ${
                      hasStockIssue ? "border-red-400 bg-red-50" : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{item.name}</p>
                        <p className="text-[11px] text-slate-500">{formatMoney(item.price)} / unité</p>
                        {hasStockIssue && (
                          <p className="text-[11px] font-semibold text-red-700">Stock insuffisant</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="rounded-md p-2.5 text-slate-400"
                        aria-label={`Retirer ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-1 py-1">
                        <button
                          type="button"
                          className="h-11 w-11 rounded-md text-lg text-slate-600"
                          aria-label={`Diminuer la quantité de ${item.name}`}
                          onClick={() => {
                            if (item.quantity <= 1) {
                              removeItem(item.id);
                              return;
                            }
                            updateQuantity(item.id, item.quantity - 1);
                          }}
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-sm font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          className="h-11 w-11 rounded-md text-lg text-slate-600 disabled:opacity-40"
                          aria-label={`Augmenter la quantité de ${item.name}`}
                          disabled={item.quantity >= item.stock}
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-slate-900">
                        {formatMoney(item.price * item.quantity)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-slate-500">Total</span>
            <span className="text-2xl font-black text-slate-900">{formatMoney(total)}</span>
          </div>

          <div className="mb-3">
            <CustomerPicker compact />
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2" role="group" aria-label="Mode de paiement">
            {checkoutPaymentOptions.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={selectedPayment === option.key}
                onClick={() => setSelectedPayment(option.key)}
                className={`min-h-11 rounded-xl border px-2 py-2 text-xs font-medium ${
                  selectedPayment === option.key
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {selectedPayment === "mixed" && (
            <div className="mb-3 space-y-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                  Espèces remises
                </span>
                <input
                  className={fieldClass}
                  inputMode="numeric"
                  min={0}
                  onChange={(event) =>
                    setPaymentBreakdown({ ...paymentBreakdown, especes: Number(event.target.value || 0) })
                  }
                  placeholder="0"
                  type="number"
                  value={paymentBreakdown.especes || ""}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                  Mobile Money
                </span>
                <input
                  className={fieldClass}
                  inputMode="numeric"
                  min={0}
                  onChange={(event) =>
                    setPaymentBreakdown({ ...paymentBreakdown, mobile_money: Number(event.target.value || 0) })
                  }
                  placeholder="0"
                  type="number"
                  value={paymentBreakdown.mobile_money || ""}
                />
              </label>
            </div>
          )}

          {selectedPayment === "especes" && (
            <label className="mb-3 block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                Montant reçu (vide = exact)
              </span>
              <input
                className={fieldClass}
                inputMode="numeric"
                min={0}
                onChange={(event) => setPaymentAmount(Number(event.target.value || 0))}
                placeholder={String(total)}
                type="number"
                value={paymentBreakdown.especes || ""}
              />
            </label>
          )}

          {selectedPayment === "credit" && !clientId && (
            <p role="alert" className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Une vente à crédit doit être rattachée à un client enregistré.
            </p>
          )}

          <div className="mb-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            <div className="flex items-center justify-between">
              <span>À payer</span>
              <strong>{formatMoney(total)}</strong>
            </div>
            <div className="mt-1 flex items-center justify-between text-slate-600">
              <span>Montant encaissé</span>
              <strong>{formatMoney(payments.paid)}</strong>
            </div>
            <div className="mt-1 flex items-center justify-between text-slate-600">
              <span>Monnaie à rendre</span>
              <strong className="text-emerald-700">{formatMoney(payments.change)}</strong>
            </div>
            {paymentBlocked && items.length > 0 && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                {payments.error}
              </p>
            )}
          </div>

          {checkout.error && (
            <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {checkout.error}
            </p>
          )}

          <div className="flex gap-2">
            <Link
              to="/pos/history"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700"
            >
              Historique
            </Link>
            <Button
              className="flex-1 !rounded-xl"
              onClick={checkout.submit}
              isLoading={checkout.isSubmitting}
              disabled={submitDisabled}
            >
              Valider
            </Button>
          </div>
        </section>
      </div>

      <ReceiptModal
        sale={checkout.receipt?.sale}
        change={checkout.receipt?.change}
        onClose={checkout.closeReceipt}
      />
    </main>
  );
}
