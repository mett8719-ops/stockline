import { useState } from "react";
import { Check, X } from "lucide-react";
import Modal from "@/components/ui/Modal.jsx";
import { parseApiError } from "@/core/api/errors.js";
import {
  BILLING_CYCLE_OPTIONS,
  PLAN_FEATURES,
  planFormSchema,
} from "../schemas.js";

export default function PlanModal({
  isOpen,
  plan,
  isPending,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(plan);

  const [nom, setNom] = useState(() => plan?.nom ?? "");
  const [prix, setPrix] = useState(() =>
    typeof plan?.prix === "number" ? String(plan.prix) : "0",
  );
  const [cycle, setCycle] = useState(() => plan?.cycle ?? "monthly");
  const [maxUtilisateurs, setMaxUtilisateurs] = useState(() =>
    String(plan?.quotas?.utilisateurs ?? 5),
  );
  const [maxProduits, setMaxProduits] = useState(() =>
    String(plan?.quotas?.produits ?? 200),
  );
  const [fonctionnalites, setFonctionnalites] = useState(
    () => plan?.fonctionnalites ?? [],
  );
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen) return null;

  function toggleFeature(key) {
    setFonctionnalites((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const parsed = planFormSchema.safeParse({
      nom,
      prix,
      cycle,
      maxUtilisateurs,
      maxProduits,
      fonctionnalites,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ||
          "Vérifiez les informations du plan.",
      );
      return;
    }

    setErrorMessage("");
    try {
      await onSubmit({
        nom: parsed.data.nom,
        prix: parsed.data.prix,
        cycle: parsed.data.cycle,
        quotas: {
          boutiques: plan?.quotas?.boutiques ?? 1,
          utilisateurs: parsed.data.maxUtilisateurs,
          produits: parsed.data.maxProduits,
          stockageMo: plan?.quotas?.stockageMo ?? 500,
        },
        fonctionnalites: parsed.data.fonctionnalites,
        ...(isEditing ? {} : { publie: true }),
      });
    } catch (error) {
      setErrorMessage(parseApiError(error).message);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={isPending ? undefined : onClose}
      showCloseButton={false}
      size="md"
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {isEditing ? `Modifier "${plan.nom}"` : "Nouveau plan tarifaire"}
          </h2>
          <button
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="plan-name"
            >
              Nom du plan
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none focus:ring-2 focus:ring-platform-500/20"
              disabled={isPending}
              id="plan-name"
              onChange={(e) => setNom(e.target.value)}
              placeholder="Ex: Business, Premium..."
              type="text"
              value={nom}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="plan-price"
            >
              Prix (FCFA)
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-platform-500 focus:outline-none focus:ring-2 focus:ring-platform-500/20"
              disabled={isPending}
              id="plan-price"
              min="0"
              onChange={(e) => setPrix(e.target.value)}
              type="number"
              value={prix}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="plan-cycle"
            >
              Facturation
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-platform-500 focus:outline-none focus:ring-2 focus:ring-platform-500/20"
              disabled={isPending}
              id="plan-cycle"
              onChange={(e) => setCycle(e.target.value)}
              value={cycle}
            >
              {BILLING_CYCLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                className="block text-sm font-medium text-slate-700"
                htmlFor="plan-max-users"
              >
                Max utilisateurs
              </label>
              <input
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-platform-500 focus:outline-none focus:ring-2 focus:ring-platform-500/20"
                disabled={isPending}
                id="plan-max-users"
                onChange={(e) => setMaxUtilisateurs(e.target.value)}
                title="-1 pour illimité"
                type="number"
                value={maxUtilisateurs}
              />
            </div>

            <div className="space-y-1.5">
              <label
                className="block text-sm font-medium text-slate-700"
                htmlFor="plan-max-products"
              >
                Max produits
              </label>
              <input
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-platform-500 focus:outline-none focus:ring-2 focus:ring-platform-500/20"
                disabled={isPending}
                id="plan-max-products"
                onChange={(e) => setMaxProduits(e.target.value)}
                title="-1 pour illimité"
                type="number"
                value={maxProduits}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-medium text-slate-700">
            Fonctionnalités incluses ({fonctionnalites.length} sélectionnée
            {fonctionnalites.length > 1 ? "s" : ""})
          </p>
          <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {PLAN_FEATURES.map((feature) => {
              const isSelected = fonctionnalites.includes(feature.key);
              return (
                <button
                  key={feature.key}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                    isSelected
                      ? "border-platform-500 bg-platform-50/70 font-medium text-platform-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                  disabled={isPending}
                  onClick={() => toggleFeature(feature.key)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      isSelected
                        ? "border-platform-600 bg-platform-600 text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                  <span className="truncate">{feature.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <p
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            role="alert"
          >
            {errorMessage}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            Annuler
          </button>
          <button
            className="rounded-xl bg-platform-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-platform-700 disabled:opacity-60"
            disabled={isPending}
            type="submit"
          >
            {isPending
              ? "Enregistrement..."
              : isEditing
                ? "Enregistrer les modifications"
                : "Publier le plan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
