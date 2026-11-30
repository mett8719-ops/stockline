import { useState } from "react";
import { Layers } from "lucide-react";
import Modal from "@/components/ui/Modal.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { formatMoney } from "@/core/utils/formatMoney.js";
import { getPlanBadgeClass } from "../schemas.js";

export default function ChangePlanModal({
  isOpen,
  shop,
  plans = [],
  isLoadingPlans,
  isPending,
  onClose,
  onConfirm,
}) {
  const currentPlanId = shop?.planId?._id || shop?.planId?.id || "";
  const [selectedPlanId, setSelectedPlanId] = useState(currentPlanId);
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen || !shop) return null;

  const effectivePlanId = selectedPlanId || currentPlanId;
  const hasChanged = Boolean(effectivePlanId && effectivePlanId !== currentPlanId);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!effectivePlanId) return;
    setErrorMessage("");
    try {
      await onConfirm({ planId: effectivePlanId });
    } catch (error) {
      setErrorMessage(parseApiError(error).message);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={isPending ? undefined : onClose}
      showCloseButton={false}
      size="sm"
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-platform-100 text-platform-600">
            <Layers aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">
              Modifier le plan
            </h2>
            <p className="truncate text-sm text-slate-500">{shop.nom}</p>
          </div>
        </div>

        {isLoadingPlans ? (
          <div className="space-y-2 py-2">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
            Aucun plan tarifaire disponible pour le moment.
          </p>
        ) : (
          <div className="space-y-2">
            {plans.map((plan) => {
              const planId = plan._id || plan.id;
              const isSelected = planId === effectivePlanId;
              const isCurrent = planId === currentPlanId;
              const monthlyPrice = plan.prix?.mensuel ?? plan.prix;

              return (
                <button
                  key={planId}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                    isSelected
                      ? "border-platform-500 bg-platform-50/70"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                  disabled={isPending}
                  onClick={() => setSelectedPlanId(planId)}
                  type="button"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getPlanBadgeClass(
                        plan.nom,
                      )}`}
                    >
                      {plan.nom}
                    </span>
                    {isCurrent && (
                      <span className="text-xs text-slate-400">(actuel)</span>
                    )}
                  </div>
                  <span className="text-sm font-semibold text-slate-800">
                    {typeof monthlyPrice === "number"
                      ? `${formatMoney(monthlyPrice)} / mois`
                      : "Sur devis"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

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
            className="rounded-xl bg-platform-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-platform-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            disabled={!hasChanged || isPending}
            type="submit"
          >
            {isPending ? "Enregistrement..." : "Appliquer le plan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
