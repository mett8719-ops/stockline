import { useState } from "react";
import { LoaderCircle, PackagePlus, Search, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button.jsx";
import Modal from "@/components/ui/Modal.jsx";
import Skeleton from "@/components/ui/Skeleton.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { useDebounce } from "@/core/hooks/useDebounce.js";
import { formatMoney } from "@/core/utils/formatMoney.js";
import { useProducts } from "@/apps/boutique/features/products/hooks.js";
import {
  calculatePurchaseTotal,
  createSupplierPurchaseSchema,
  getPurchaseFieldErrors,
  roundPurchaseAmount,
} from "../purchaseSchema.js";
import { paymentModes } from "../../customers/paymentSchema.js";

const fieldClassName =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50";

function getProductId(product) {
  return product._id ?? product.id;
}

function PurchaseLinesSkeleton() {
  return (
    <div aria-label="Chargement des produits" className="space-y-2 py-2">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton className="h-14 w-full" key={index} />
      ))}
    </div>
  );
}

export default function SupplierPurchaseModal({
  isPending,
  onClose,
  onRefresh,
  onSubmit,
  supplier,
}) {
  const [productSearch, setProductSearch] = useState("");
  const [lines, setLines] = useState([]);
  const [amountPaid, setAmountPaid] = useState("0");
  const [modePaiement, setModePaiement] = useState("especes");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [isUncertain, setIsUncertain] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const debouncedSearch = useDebounce(productSearch.trim(), 300);
  const productsQuery = useProducts(
    { page: 1, q: debouncedSearch },
    { enabled: debouncedSearch.length >= 2 },
  );
  const products = productsQuery.isPlaceholderData
    ? []
    : productsQuery.data?.products ?? [];
  const paidValue = amountPaid.trim() ? Number(amountPaid) : Number.NaN;
  const total = lines.every((line) => {
    const quantity = Number(line.quantite);
    const price = Number(line.prixAchat);
    return Number.isFinite(quantity) && quantity > 0 && Number.isFinite(price) && price >= 0;
  })
    ? calculatePurchaseTotal(
        lines.map((line) => ({
          quantite: Number(line.quantite),
          prixAchat: Number(line.prixAchat),
        })),
      )
    : 0;
  const remaining = Number.isFinite(paidValue)
    ? Math.max(0, roundPurchaseAmount(total - paidValue))
    : total;

  function clearFieldError(field) {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setErrorMessage("");
  }

  function addProduct(product) {
    const productId = getProductId(product);
    if (!productId || lines.some((line) => line.produitId === productId)) return;

    setLines((current) => [
      ...current,
      {
        produitId: productId,
        nom: product.nom,
        unite: product.unite || "pièce",
        quantite: "1",
        prixAchat: String(product.prixAchat ?? 0),
      },
    ]);
    clearFieldError("lignes");
    setFieldErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([field]) => !field.startsWith("lignes.")),
      ),
    );
  }

  function updateLine(index, field, value) {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, [field]: value } : line,
      ),
    );
    clearFieldError(`lignes.${index}.${field}`);
  }

  function removeLine(index) {
    setLines((current) => current.filter((_, lineIndex) => lineIndex !== index));
    clearFieldError("lignes");
    setFieldErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([field]) => !field.startsWith("lignes.")),
      ),
    );
  }

  async function refreshAfterUncertainResult() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshError("");

    try {
      const result = await onRefresh();
      if (result?.isError) throw result.error;
      onClose();
    } catch (error) {
      setRefreshError(parseApiError(error).message);
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleClose() {
    if (isPending || isRefreshing) return;
    if (isUncertain) {
      void refreshAfterUncertainResult();
      return;
    }
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setRefreshError("");

    const result = createSupplierPurchaseSchema.safeParse({
      lignes: lines.map((line) => ({
        produitId: line.produitId,
        quantite: line.quantite.trim() ? Number(line.quantite) : Number.NaN,
        prixAchat: line.prixAchat.trim() ? Number(line.prixAchat) : Number.NaN,
      })),
      montantPaye: amountPaid.trim() ? Number(amountPaid) : Number.NaN,
      modePaiement: modePaiement || undefined,
      notes: notes.trim() || undefined,
    });

    if (!result.success) {
      const errors = getPurchaseFieldErrors(result.error);
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});

    try {
      await onSubmit({
        ...result.data,
        modePaiement: result.data.montantPaye > 0
          ? result.data.modePaiement
          : undefined,
      });
      onClose();
    } catch (error) {
      const status = error?.response?.status;
      if (!error?.response || status >= 500) {
        setIsUncertain(true);
        setErrorMessage(
          "Le résultat de la réception est incertain. Actualisez la fiche avant tout nouvel essai pour éviter un double ajout au stock.",
        );
        return;
      }
      setErrorMessage(parseApiError(error).message);
    }
  }

  return (
    <Modal
      closeOnOverlayClick={!isPending && !isRefreshing}
      description={`Enregistrer les articles livrés par ${supplier.nom}. Cette opération mettra à jour le stock, la dette fournisseur et la trésorerie si un paiement comptant est saisi.`}
      footer={
        <>
          <Button
            disabled={isPending || isRefreshing}
            onClick={handleClose}
            variant="secondary"
          >
            {isUncertain ? "Actualiser et fermer" : "Annuler"}
          </Button>
          {isUncertain ? (
            <Button
              isLoading={isRefreshing}
              onClick={refreshAfterUncertainResult}
              type="button"
            >
              Actualiser la fiche
            </Button>
          ) : (
            <Button
              disabled={lines.length === 0}
              form="supplier-purchase-form"
              isLoading={isPending}
              type="submit"
            >
              Enregistrer la réception
            </Button>
          )}
        </>
      }
      isOpen
      onClose={handleClose}
      size="lg"
      title="Réception de marchandise"
    >
      <form
        className="space-y-5"
        id="supplier-purchase-form"
        noValidate
        onSubmit={handleSubmit}
      >
        {(errorMessage || refreshError) && (
          <div
            aria-live="assertive"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            role="alert"
          >
            {errorMessage || refreshError}
          </div>
        )}

        <section aria-labelledby="purchase-products-heading" className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900" id="purchase-products-heading">
              Articles reçus
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Recherchez un article du catalogue, puis indiquez la quantité et le prix d’achat.
            </p>
          </div>

          <label className="relative block">
            <span className="sr-only">Rechercher un produit</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              autoComplete="off"
              className={`${fieldClassName} pl-9`}
              disabled={isPending || isUncertain}
              maxLength={120}
              onChange={(event) => setProductSearch(event.target.value)}
              placeholder="Nom, référence ou code-barres (2 caractères minimum)"
              type="search"
              value={productSearch}
            />
          </label>

          {debouncedSearch.length < 2 ? (
            <p className="rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-500">
              Saisissez au moins 2 caractères pour rechercher dans le catalogue.
            </p>
          ) : productsQuery.isError ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-3 text-sm text-red-700">
              <span>{parseApiError(productsQuery.error).message}</span>
              <Button
                className="min-h-9 px-3 py-1.5 text-xs"
                onClick={() => productsQuery.refetch()}
                variant="secondary"
              >
                Réessayer
              </Button>
            </div>
          ) : productsQuery.isFetching ? (
            <PurchaseLinesSkeleton />
          ) : products.length === 0 ? (
            <p className="rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-500">
              Aucun produit trouvé. Vérifiez le nom ou ajoutez d’abord ce produit au catalogue.
            </p>
          ) : (
            <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
              {products.map((product) => {
                const productId = getProductId(product);
                const alreadyAdded = lines.some((line) => line.produitId === productId);
                return (
                  <li
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                    key={productId}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{product.nom}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Stock : {product.stockActuel ?? 0} {product.unite || "pièce"}
                        {" · "}Prix d’achat indicatif : {formatMoney(Number(product.prixAchat) || 0)}
                      </p>
                    </div>
                    <Button
                      className="min-h-9 shrink-0 px-3 py-1.5 text-xs"
                      disabled={isPending || isUncertain || alreadyAdded || !productId}
                      onClick={() => addProduct(product)}
                      type="button"
                      variant="secondary"
                    >
                      {alreadyAdded ? "Ajouté" : "Ajouter"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          {productsQuery.data?.pagination?.total > products.length && (
            <p className="text-xs text-slate-500">
              {products.length} résultats affichés sur {productsQuery.data.pagination.total}.
              Affinez votre recherche pour trouver un article précis.
            </p>
          )}

          {fieldErrors.lignes && (
            <p className="text-xs text-red-600" role="alert">{fieldErrors.lignes}</p>
          )}
        </section>

        {lines.length > 0 && (
          <section aria-label="Lignes de réception" className="space-y-3">
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {lines.map((line, index) => {
                const lineTotal =
                  Number.isFinite(Number(line.quantite)) &&
                  Number.isFinite(Number(line.prixAchat))
                    ? roundPurchaseAmount(
                        Number(line.quantite) * Number(line.prixAchat),
                      )
                    : 0;
                const quantityError = fieldErrors[`lignes.${index}.quantite`];
                const priceError = fieldErrors[`lignes.${index}.prixAchat`];

                return (
                  <article
                    className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_8rem_9rem_auto] sm:items-end"
                    key={line.produitId}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{line.nom}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Total ligne : {formatMoney(lineTotal)}
                      </p>
                    </div>
                    <div>
                      <label
                        className="mb-1 block text-xs font-medium text-slate-600"
                        htmlFor={`purchase-quantity-${index}`}
                      >
                        Quantité ({line.unite})
                      </label>
                      <input
                        aria-describedby={quantityError ? `purchase-quantity-error-${index}` : undefined}
                        aria-invalid={Boolean(quantityError)}
                        className={fieldClassName}
                        disabled={isPending || isUncertain}
                        id={`purchase-quantity-${index}`}
                        min="0"
                        name={`lignes.${index}.quantite`}
                        onChange={(event) => updateLine(index, "quantite", event.target.value)}
                        step="any"
                        type="number"
                        value={line.quantite}
                      />
                      {quantityError && (
                        <p className="mt-1 text-xs text-red-600" id={`purchase-quantity-error-${index}`}>
                          {quantityError}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        className="mb-1 block text-xs font-medium text-slate-600"
                        htmlFor={`purchase-price-${index}`}
                      >
                        Prix d’achat (FCFA)
                      </label>
                      <input
                        aria-describedby={priceError ? `purchase-price-error-${index}` : undefined}
                        aria-invalid={Boolean(priceError)}
                        className={fieldClassName}
                        disabled={isPending || isUncertain}
                        id={`purchase-price-${index}`}
                        min="0"
                        name={`lignes.${index}.prixAchat`}
                        onChange={(event) => updateLine(index, "prixAchat", event.target.value)}
                        step="0.01"
                        type="number"
                        value={line.prixAchat}
                      />
                      {priceError && (
                        <p className="mt-1 text-xs text-red-600" id={`purchase-price-error-${index}`}>
                          {priceError}
                        </p>
                      )}
                    </div>
                    <Button
                      aria-label={`Retirer ${line.nom}`}
                      className="min-h-10 px-3 text-red-700"
                      disabled={isPending || isUncertain}
                      onClick={() => removeLine(index)}
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                      <span className="sm:hidden">Retirer</span>
                    </Button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section aria-label="Récapitulatif financier" className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Total de la réception</p>
            <p className="mt-1 font-semibold text-slate-900">{formatMoney(total)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Payé comptant</p>
            <p className="mt-1 font-semibold text-slate-900">{formatMoney(Number.isFinite(paidValue) ? paidValue : 0)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Reste dû sur la réception</p>
            <p className="mt-1 font-semibold text-amber-700">{formatMoney(remaining)}</p>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="purchase-amount-paid">
              Montant payé comptant (FCFA)
            </label>
            <input
              aria-describedby={fieldErrors.montantPaye ? "purchase-amount-error" : "purchase-amount-help"}
              aria-invalid={Boolean(fieldErrors.montantPaye)}
              className={fieldClassName}
              disabled={isPending || isUncertain}
              id="purchase-amount-paid"
              min="0"
              name="montantPaye"
              onChange={(event) => {
                setAmountPaid(event.target.value);
                clearFieldError("montantPaye");
              }}
              step="0.01"
              type="number"
              value={amountPaid}
            />
            {fieldErrors.montantPaye ? (
              <p className="mt-1 text-xs text-red-600" id="purchase-amount-error">
                {fieldErrors.montantPaye}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500" id="purchase-amount-help">
                Le montant ne peut pas dépasser {formatMoney(total)}.
              </p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="purchase-payment-mode">
              Mode de paiement comptant
            </label>
            <select
              aria-describedby={fieldErrors.modePaiement ? "purchase-mode-error" : undefined}
              aria-invalid={Boolean(fieldErrors.modePaiement)}
              className={fieldClassName}
              disabled={isPending || isUncertain || !(Number(paidValue) > 0)}
              id="purchase-payment-mode"
              name="modePaiement"
              onChange={(event) => {
                setModePaiement(event.target.value);
                clearFieldError("modePaiement");
              }}
              value={modePaiement}
            >
              {paymentModes.map(({ label, value }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            {fieldErrors.modePaiement && (
              <p className="mt-1 text-xs text-red-600" id="purchase-mode-error">
                {fieldErrors.modePaiement}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="purchase-notes">
            Note (facultative)
          </label>
          <textarea
            className={`${fieldClassName} h-auto min-h-20 py-2`}
            disabled={isPending || isUncertain}
            id="purchase-notes"
            maxLength={500}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            value={notes}
          />
        </div>

        {isPending && (
          <p aria-live="polite" className="flex items-center gap-2 text-sm text-slate-500" role="status">
            <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
            Enregistrement sécurisé de la réception…
          </p>
        )}

        {lines.length === 0 && (
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <PackagePlus aria-hidden="true" className="h-4 w-4" />
            La réception sera enregistrée uniquement après votre confirmation.
          </p>
        )}
      </form>
    </Modal>
  );
}
