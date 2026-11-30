import { useState } from "react";
import { Check, Pencil, Plus, X, Zap } from "lucide-react";
import ConfirmDialog from "@/components/ui/ConfirmDialog.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { useAuth } from "@/core/hooks/useAuth.js";
import PlanModal from "../components/PlanModal.jsx";
import { useCreatePlan, usePlans, useUpdatePlan } from "../hooks.js";
import {
  PLAN_FEATURE_LABELS,
  formatCycleLabel,
  formatPlanPrice,
  formatQuotaCount,
} from "../schemas.js";

export default function PlansPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";

  const plansQuery = usePlans();
  const createPlanMutation = useCreatePlan();
  const updatePlanMutation = useUpdatePlan();

  const [modalMode, setModalMode] = useState(null); // "create" | "edit" | null
  const [editingPlan, setEditingPlan] = useState(null);
  const [confirmHidePlan, setConfirmHidePlan] = useState(null);
  const [confirmHideMessage, setConfirmHideMessage] = useState("");
  const [feedback, setFeedback] = useState(null);

  const plans = plansQuery.data ?? [];
  const publishedCount = plans.filter((plan) => plan.publie).length;

  function openCreateModal() {
    setEditingPlan(null);
    setModalMode("create");
  }

  function openEditModal(plan) {
    setEditingPlan(plan);
    setModalMode("edit");
  }

  async function handleModalSubmit(payload) {
    if (modalMode === "edit" && editingPlan) {
      const planId = editingPlan._id || editingPlan.id;
      await updatePlanMutation.mutateAsync({ id: planId, ...payload });
      setModalMode(null);
      setEditingPlan(null);
      setFeedback({
        type: "success",
        message: `Le plan « ${payload.nom} » a été mis à jour.`,
      });
      return;
    }

    await createPlanMutation.mutateAsync(payload);
    setModalMode(null);
    setFeedback({
      type: "success",
      message: `Le plan « ${payload.nom} » a été publié.`,
    });
  }

  async function handleTogglePublish(plan) {
    if (!isSuperAdmin) return;
    const planId = plan._id || plan.id;
    const nextPublished = !plan.publie;

    try {
      await updatePlanMutation.mutateAsync({
        id: planId,
        publie: nextPublished,
      });
      setFeedback({
        type: "success",
        message: nextPublished
          ? `Le plan « ${plan.nom} » est maintenant visible sur la page d'inscription.`
          : `Le plan « ${plan.nom} » a été masqué.`,
      });
    } catch (error) {
      const parsed = parseApiError(error);
      if (error?.response?.status === 409 && !nextPublished) {
        setConfirmHidePlan(plan);
        setConfirmHideMessage(parsed.message);
        return;
      }
      setFeedback({ type: "error", message: parsed.message });
    }
  }

  async function handleForceHideConfirm() {
    if (!confirmHidePlan) return;
    const planId = confirmHidePlan._id || confirmHidePlan.id;
    try {
      await updatePlanMutation.mutateAsync({
        id: planId,
        publie: false,
        forcer: true,
      });
      setFeedback({
        type: "success",
        message: `Le plan « ${confirmHidePlan.nom} » a été masqué sans affecter les abonnements existants.`,
      });
    } catch (error) {
      setFeedback({ type: "error", message: parseApiError(error).message });
    } finally {
      setConfirmHidePlan(null);
      setConfirmHideMessage("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Plans tarifaires</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {publishedCount} plan{publishedCount > 1 ? "s" : ""} visible
            {publishedCount > 1 ? "s" : ""} sur la page d&apos;inscription
          </p>
        </div>

        <button
          className="inline-flex items-center gap-2 rounded-xl bg-platform-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-platform-700 disabled:opacity-50"
          disabled={!isSuperAdmin}
          onClick={openCreateModal}
          type="button"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Nouveau plan
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-platform-200 bg-platform-50/80 px-4 py-3 text-sm text-platform-900">
        <Zap
          aria-hidden="true"
          className="mt-0.5 h-4 w-4 shrink-0 text-platform-600"
        />
        <p>
          Les plans publiés apparaissent sur la page d&apos;inscription.
          Désactivez un plan pour le masquer sans le supprimer. Le dernier plan
          créé/modifié est mis en avant.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
          role="status"
        >
          <span>{feedback.message}</span>
          <button
            aria-label="Fermer"
            className="rounded p-1 hover:bg-black/5"
            onClick={() => setFeedback(null)}
            type="button"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}

      {plansQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
      ) : plansQuery.isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-sm font-medium text-rose-700">
            {parseApiError(plansQuery.error).message}
          </p>
          <button
            className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => plansQuery.refetch()}
            type="button"
          >
            Réessayer
          </button>
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Aucun plan tarifaire configuré
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Créez votre premier plan pour l&apos;afficher à l&apos;inscription.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const planId = plan._id || plan.id;
            const features = Array.isArray(plan.fonctionnalites)
              ? plan.fonctionnalites
              : [];
            const visibleFeatures = features.slice(0, 5);
            const extraCount = Math.max(0, features.length - 5);

            return (
              <article
                key={planId}
                className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                  plan.publie
                    ? "border-platform-300"
                    : "border-slate-200 opacity-85"
                }`}
              >
                <div
                  className={`border-b px-5 py-4 ${
                    plan.publie
                      ? "border-platform-100 bg-platform-50/70"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      className={`text-base font-semibold ${
                        plan.publie ? "text-platform-600" : "text-slate-700"
                      }`}
                    >
                      {plan.nom}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        plan.publie
                          ? "bg-platform-600 text-white"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {plan.publie ? "Publié" : "Masqué"}
                    </span>
                  </div>

                  <p className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-slate-900">
                      {formatPlanPrice(plan.prix)}
                    </span>
                    <span className="text-xs text-slate-500">
                      / {formatCycleLabel(plan.cycle)}
                    </span>
                  </p>
                </div>

                <div className="flex-1 space-y-3 px-5 py-4">
                  <p className="text-xs font-medium text-slate-500">
                    {formatQuotaCount(
                      plan.quotas?.utilisateurs,
                      "utilisateur",
                      "utilisateurs",
                    )}{" "}
                    ·{" "}
                    {formatQuotaCount(
                      plan.quotas?.produits,
                      "produit",
                      "produits",
                    )}
                  </p>

                  <ul className="space-y-2 text-sm text-slate-700">
                    {visibleFeatures.map((key) => (
                      <li key={key} className="flex items-center gap-2">
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                        />
                        <span className="truncate">
                          {PLAN_FEATURE_LABELS[key] || key}
                        </span>
                      </li>
                    ))}
                    {extraCount > 0 && (
                      <li className="text-xs font-medium text-slate-400">
                        +{extraCount} autre{extraCount > 1 ? "s" : ""} fonctionnalité
                        {extraCount > 1 ? "s" : ""}
                      </li>
                    )}
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                  <button
                    aria-label={`Modifier le plan ${plan.nom}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                    disabled={!isSuperAdmin}
                    onClick={() => openEditModal(plan)}
                    type="button"
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </button>

                  <button
                    aria-checked={Boolean(plan.publie)}
                    aria-label={
                      plan.publie
                        ? `Masquer le plan ${plan.nom}`
                        : `Publier le plan ${plan.nom}`
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-40 ${
                      plan.publie ? "bg-emerald-600" : "bg-slate-300"
                    }`}
                    disabled={!isSuperAdmin || updatePlanMutation.isPending}
                    onClick={() => handleTogglePublish(plan)}
                    role="switch"
                    type="button"
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        plan.publie ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PlanModal
        key={modalMode === "edit" ? editingPlan?._id || editingPlan?.id : "new"}
        isOpen={Boolean(modalMode)}
        isPending={createPlanMutation.isPending || updatePlanMutation.isPending}
        onClose={() => {
          setModalMode(null);
          setEditingPlan(null);
        }}
        onSubmit={handleModalSubmit}
        plan={modalMode === "edit" ? editingPlan : null}
      />

      <ConfirmDialog
        confirmLabel="Masquer quand même"
        isOpen={Boolean(confirmHidePlan)}
        isPending={updatePlanMutation.isPending}
        message={confirmHideMessage}
        onCancel={() => {
          setConfirmHidePlan(null);
          setConfirmHideMessage("");
        }}
        onConfirm={handleForceHideConfirm}
        title={`Masquer le plan "${confirmHidePlan?.nom || ""}" ?`}
        variant="warning"
      />
    </div>
  );
}
