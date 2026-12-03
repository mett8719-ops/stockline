import { useState } from "react";
import { Megaphone, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchPlatformPlans } from "@/apps/platform/features/shared/api.js";
import { useBroadcastNotification } from "../hooks.js";
import {
  ACCOUNT_ROLE_OPTIONS,
  BROADCAST_TARGET_TYPES,
  validateBroadcastForm,
} from "../schemas.js";

export default function BroadcastNotificationModal({ open, onClose, onSuccess }) {
  const [titre, setTitre] = useState("");
  const [message, setMessage] = useState("");
  const [categorie, setCategorie] = useState("systeme");
  const [cibleType, setCibleType] = useState("tous");
  const [rolesCibles, setRolesCibles] = useState(["admin"]);
  const [plansCibles, setPlansCibles] = useState([]);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);

  const { data: plansData } = useQuery({
    queryKey: ["platform", "plans", "shared"],
    queryFn: fetchPlatformPlans,
    enabled: open,
    staleTime: 5 * 60_000,
  });

  const broadcastMutation = useBroadcastNotification();

  if (!open) return null;

  const plans = plansData?.plans ?? plansData ?? [];

  const toggleItem = (list, setter, value) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError(null);
    const validation = validateBroadcastForm({
      titre,
      message,
      cibleType,
      rolesCibles,
      plansCibles,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    try {
      const res = await broadcastMutation.mutateAsync({
        titre: titre.trim(),
        message: message.trim(),
        categorie,
        cibleType,
        rolesCibles: cibleType === "roles" ? rolesCibles : undefined,
        plansCibles: cibleType === "plans" ? plansCibles : undefined,
      });
      const count = res?.data?.totalDestinataires ?? res?.totalDestinataires ?? 0;
      setTitre("");
      setMessage("");
      setErrors({});
      onSuccess?.(count);
      onClose();
    } catch (err) {
      setApiError(
        err?.response?.data?.error?.message ||
          "Erreur lors de l'envoi de la notification broadcast.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-platform-50 text-platform-600">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Diffuser une notification (Broadcast)
              </h2>
              <p className="text-xs text-slate-500">
                Prévenir les utilisateurs en cas de panne, maintenance ou alerte
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {apiError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {apiError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Titre de l&apos;alerte
              </label>
              <input
                type="text"
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Ex: Incident passerelle Orange Money"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-platform-500 focus:outline-none"
              />
              {errors.titre && <p className="mt-1 text-xs text-red-600">{errors.titre}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Catégorie
              </label>
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-platform-500 focus:outline-none"
              >
                <option value="systeme">Système (Panne)</option>
                <option value="securite">Sécurité</option>
                <option value="facturation">Facturation</option>
                <option value="compte">Comptes</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Message aux utilisateurs
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Décrivez la panne ou la maintenance en cours et l'heure estimée de rétablissement..."
              className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-800 focus:border-platform-500 focus:outline-none"
            />
            {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Cible de diffusion (types de comptes)
            </label>
            <select
              value={cibleType}
              onChange={(e) => setCibleType(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-platform-500 focus:outline-none"
            >
              {BROADCAST_TARGET_TYPES.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {cibleType === "roles" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Sélectionner les types de comptes :
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ACCOUNT_ROLE_OPTIONS.map((role) => (
                  <label
                    key={role.key}
                    className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={rolesCibles.includes(role.key)}
                      onChange={() => toggleItem(rolesCibles, setRolesCibles, role.key)}
                      className="rounded border-slate-300 text-platform-600 focus:ring-platform-500"
                    />
                    {role.label}
                  </label>
                ))}
              </div>
              {errors.rolesCibles && (
                <p className="mt-2 text-xs text-red-600">{errors.rolesCibles}</p>
              )}
            </div>
          )}

          {cibleType === "plans" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Sélectionner les plans tarifaires ciblés :
              </p>
              <div className="flex flex-wrap gap-3">
                {Array.isArray(plans) && plans.length > 0 ? (
                  plans.map((plan) => {
                    const id = plan._id ?? plan.id;
                    return (
                      <label
                        key={id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={plansCibles.includes(id)}
                          onChange={() => toggleItem(plansCibles, setPlansCibles, id)}
                          className="rounded border-slate-300 text-platform-600 focus:ring-platform-500"
                        />
                        {plan.nom}
                      </label>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-400">Aucun plan disponible.</p>
                )}
              </div>
              {errors.plansCibles && (
                <p className="mt-2 text-xs text-red-600">{errors.plansCibles}</p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={broadcastMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-platform-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-platform-700 disabled:opacity-50"
            >
              <Megaphone className="h-4 w-4" />
              {broadcastMutation.isPending ? "Envoi en cours..." : "Diffuser maintenant"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
