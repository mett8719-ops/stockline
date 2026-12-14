import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { parseApiError } from "@/core/api/errors.js";
import {
  useCreateCategory,
  useCreateUnit,
  useProductCategories,
  useProductUnits,
  useSaveProduct,
} from "../hooks.js";
import { findExistingLabel, normalizeLabel, validateLabel } from "../schemas.js";

const OTHER_OPTION = "__other__";

const fieldClassName =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

function ProductField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  maxLength,
  step,
  required = false,
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        className={fieldClassName}
        id={id}
        maxLength={maxLength}
        min={min}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        step={step}
        type={type}
        value={value}
      />
    </div>
  );
}

function getInitialValues(product) {
  return {
    nom: product?.nom || "",
    categorieNom: product?.categorieNom || "",
    customCategorie: "",
    prixVente: product?.prixVente == null ? "" : String(product.prixVente),
    prixAchat: product?.prixAchat == null ? "" : String(product.prixAchat),
    stockInitial: "",
    seuilAlerte: product?.seuilAlerte == null ? "0" : String(product.seuilAlerte),
    unite: product?.unite || "Pièce",
    customUnite: "",
    sku: product?.sku || "",
    codeBarre: product?.codeBarre || "",
    tauxTva: product?.tauxTva == null ? "0" : String(product.tauxTva),
    datePeremption: product?.datePeremption ? String(product.datePeremption).slice(0, 10) : "",
    photoUrl: product?.photoUrl || "",
  };
}

export default function ProductFormModal({
  product = null,
  onClose,
  onSaved,
}) {
  const dialogRef = useRef(null);
  const isEditing = Boolean(product);
  const saveProduct = useSaveProduct();
  const createCategory = useCreateCategory();
  const createUnit = useCreateUnit();
  const { data: categories = [] } = useProductCategories();
  const { data: units = [] } = useProductUnits();

  const [values, setValues] = useState(() => getInitialValues(product));
  const [priceError, setPriceError] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return undefined;

    dialog.showModal();
    dialog.querySelector("input")?.focus();

    return () => dialog.close();
  }, []);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setPriceError("");
    setSubmitError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setPriceError("");
    setSubmitError("");

    const nomError = validateLabel(values.nom, "Le nom du produit", 150);
    if (nomError) {
      setSubmitError(nomError);
      return;
    }

    const prixVente = Number(values.prixVente);
    const prixAchat = Number(values.prixAchat);

    if (prixVente < prixAchat) {
      setPriceError("Le prix de vente doit être supérieur ou égal au prix d’achat.");
      return;
    }

    let resolvedCategory = values.categorieNom;
    if (values.categorieNom === OTHER_OPTION) {
      const catError = validateLabel(values.customCategorie, "La nouvelle catégorie", 60);
      if (catError) {
        setSubmitError(catError);
        return;
      }
      const existingCat = findExistingLabel(categories, values.customCategorie);
      if (existingCat) {
        resolvedCategory = existingCat.nom;
      } else {
        const created = await createCategory.mutateAsync(normalizeLabel(values.customCategorie));
        resolvedCategory = created?.nom ?? normalizeLabel(values.customCategorie);
      }
    }

    let resolvedUnit = values.unite;
    if (values.unite === OTHER_OPTION) {
      const unitError = validateLabel(values.customUnite, "La nouvelle unité", 40);
      if (unitError) {
        setSubmitError(unitError);
        return;
      }
      const existingUnit = findExistingLabel(units, values.customUnite);
      if (existingUnit) {
        resolvedUnit = existingUnit.nom;
      } else {
        const created = await createUnit.mutateAsync(normalizeLabel(values.customUnite));
        resolvedUnit = created?.nom ?? normalizeLabel(values.customUnite);
      }
    } else if (!resolvedUnit) {
      resolvedUnit = "Pièce";
    }

    const payload = {
      nom: normalizeLabel(values.nom),
      prixVente,
      prixAchat,
      seuilAlerte: Number(values.seuilAlerte),
      unite: normalizeLabel(resolvedUnit),
      tauxTva: Number(values.tauxTva) || 0,
    };

    if (values.sku.trim()) {
      payload.sku = values.sku.trim().toUpperCase();
    }
    if (values.codeBarre.trim()) {
      payload.codeBarre = values.codeBarre.trim();
    }
    if (values.datePeremption) {
      payload.datePeremption = values.datePeremption;
    }
    if (values.photoUrl.trim()) {
      payload.photoUrl = values.photoUrl.trim();
    }

    if (resolvedCategory && resolvedCategory.trim()) {
      payload.categorieNom = normalizeLabel(resolvedCategory);
    }

    if (!isEditing) {
      payload.stockInitial = Number(values.stockInitial);
    }

    try {
      await saveProduct.mutateAsync({
        productId: product?.id || product?._id,
        product: payload,
      });
      onSaved(isEditing ? "Produit modifié avec succès." : "Produit ajouté avec succès.");
      onClose();
    } catch (error) {
      const apiError = parseApiError(error);
      setSubmitError(
        apiError.code === "QUOTA_EXCEEDED"
          ? `${apiError.message} Passez à un forfait supérieur pour ajouter ce produit.`
          : apiError.message,
      );
    }
  }

  const isBusy =
    saveProduct.isPending || createCategory.isPending || createUnit.isPending;

  const unitHasCurrent =
    !values.unite ||
    values.unite === OTHER_OPTION ||
    units.some((u) => u.nom.toLowerCase() === values.unite.toLowerCase());

  const categoryHasCurrent =
    !values.categorieNom ||
    values.categorieNom === OTHER_OPTION ||
    categories.some((c) => c.nom.toLowerCase() === values.categorieNom.toLowerCase());

  return (
    <dialog
      aria-labelledby="product-form-title"
      aria-modal="true"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-slate-950/50"
      onClick={(event) => {
        if (event.target === dialogRef.current && !isBusy) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      ref={dialogRef}
    >
      <div className="flex min-h-full items-start justify-center px-3 py-4 sm:items-center sm:px-5 sm:py-8">
        <section className="my-auto flex max-h-[calc(100vh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-modal sm:max-h-[calc(100vh-4rem)]">
          <header className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
            <h2 className="text-lg font-semibold text-slate-900" id="product-form-title">
              {isEditing ? "Modifier un produit" : "Ajouter un produit"}
            </h2>
            <button
              aria-label="Fermer la fenêtre"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-300 disabled:opacity-50"
              disabled={isBusy}
              onClick={onClose}
              type="button"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </header>

          <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
              {submitError && (
                <p
                  aria-live="assertive"
                  className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700"
                  role="alert"
                >
                  {submitError}
                </p>
              )}

              <ProductField
                id="product-name"
                label="Nom du produit"
                maxLength={150}
                onChange={(event) => updateField("nom", event.target.value)}
                placeholder="ex : Riz local 25kg"
                required
                value={values.nom}
              />

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="product-category">
                  Catégorie
                </label>
                <select
                  className={fieldClassName}
                  id="product-category"
                  onChange={(event) => updateField("categorieNom", event.target.value)}
                  value={values.categorieNom}
                >
                  <option value="">Sélectionner une catégorie…</option>
                  {!categoryHasCurrent && (
                    <option value={values.categorieNom}>{values.categorieNom}</option>
                  )}
                  {categories.map((cat) => (
                    <option key={cat._id ?? cat.id ?? cat.nom} value={cat.nom}>
                      {cat.nom}
                    </option>
                  ))}
                  <option value={OTHER_OPTION}>Autre (ajouter une catégorie)…</option>
                </select>
                {values.categorieNom === OTHER_OPTION && (
                  <input
                    aria-label="Nouvelle catégorie"
                    className={`${fieldClassName} mt-2`}
                    maxLength={60}
                    onChange={(event) => updateField("customCategorie", event.target.value)}
                    placeholder="Saisir la nouvelle catégorie (ex : Épices)"
                    required
                    type="text"
                    value={values.customCategorie}
                  />
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ProductField
                  id="product-sale-price"
                  label="Prix de vente (CDF)"
                  min="0"
                  onChange={(event) => updateField("prixVente", event.target.value)}
                  placeholder="ex : 15000"
                  required
                  step="0.01"
                  type="number"
                  value={values.prixVente}
                />
                <ProductField
                  id="product-purchase-price"
                  label="Prix d’achat (CDF)"
                  min="0"
                  onChange={(event) => updateField("prixAchat", event.target.value)}
                  placeholder="ex : 12000"
                  required
                  step="0.01"
                  type="number"
                  value={values.prixAchat}
                />
              </div>
              {priceError && (
                <p className="-mt-2 text-sm text-red-600" role="alert">
                  {priceError}
                </p>
              )}

              {!isEditing && (
                <ProductField
                  id="product-initial-stock"
                  label="Stock initial"
                  min="0"
                  onChange={(event) => updateField("stockInitial", event.target.value)}
                  placeholder="ex : 50"
                  required
                  step="any"
                  type="number"
                  value={values.stockInitial}
                />
              )}

              {isEditing && (
                <p className="rounded-lg bg-blue-50 px-3 py-2.5 text-sm text-blue-800">
                  Le stock actuel ne peut pas être modifié ici. Utilisez le module Stock pour enregistrer un mouvement.
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <ProductField
                  id="product-alert-stock"
                  label="Stock minimum (alerte)"
                  min="0"
                  onChange={(event) => updateField("seuilAlerte", event.target.value)}
                  placeholder="ex : 10"
                  required
                  step="any"
                  type="number"
                  value={values.seuilAlerte}
                />
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="product-unit">
                    Unité
                  </label>
                  <select
                    className={fieldClassName}
                    id="product-unit"
                    onChange={(event) => updateField("unite", event.target.value)}
                    value={values.unite}
                  >
                    {!unitHasCurrent && (
                      <option value={values.unite}>{values.unite}</option>
                    )}
                    {units.map((u) => (
                      <option key={u._id ?? u.id ?? u.nom} value={u.nom}>
                        {u.nom}
                      </option>
                    ))}
                    <option value={OTHER_OPTION}>Autre (ajouter une unité)…</option>
                  </select>
                  {values.unite === OTHER_OPTION && (
                    <input
                      aria-label="Nouvelle unité"
                      className={`${fieldClassName} mt-2`}
                      maxLength={40}
                      onChange={(event) => updateField("customUnite", event.target.value)}
                      placeholder="Saisir la nouvelle unité (ex : Bidon 20L)"
                      required
                      type="text"
                      value={values.customUnite}
                    />
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ProductField
                  id="product-barcode"
                  label="Code-barres"
                  maxLength={60}
                  onChange={(event) => updateField("codeBarre", event.target.value)}
                  placeholder="ex : 6001001"
                  value={values.codeBarre}
                />
                <ProductField
                  id="product-sku"
                  label="Référence interne (SKU)"
                  maxLength={40}
                  onChange={(event) => updateField("sku", event.target.value)}
                  placeholder="ex : RIZ-25KG"
                  value={values.sku}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <ProductField
                  id="product-tva"
                  label="TVA (%)"
                  min="0"
                  onChange={(event) => updateField("tauxTva", event.target.value)}
                  placeholder="0"
                  step="0.1"
                  type="number"
                  value={values.tauxTva}
                />
                <ProductField
                  id="product-expiry"
                  label="Date de péremption"
                  onChange={(event) => updateField("datePeremption", event.target.value)}
                  type="date"
                  value={values.datePeremption}
                />
                <ProductField
                  id="product-photo"
                  label="URL Photo"
                  onChange={(event) => updateField("photoUrl", event.target.value)}
                  placeholder="https://..."
                  type="url"
                  value={values.photoUrl}
                />
              </div>
            </div>

            <footer className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                className="h-11 rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-32"
                disabled={isBusy}
                onClick={onClose}
                type="button"
              >
                Annuler
              </button>
              <button
                className="h-11 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-40"
                disabled={isBusy}
                type="submit"
              >
                {isBusy
                  ? "Enregistrement…"
                  : isEditing
                    ? "Enregistrer"
                    : "Ajouter"}
              </button>
            </footer>
          </form>
        </section>
      </div>
    </dialog>
  );
}
