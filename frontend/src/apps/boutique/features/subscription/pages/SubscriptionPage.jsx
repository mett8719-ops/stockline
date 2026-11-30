import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  Layers,
  Smartphone,
  X,
} from "lucide-react";
import { parseApiError } from "@/core/api/errors.js";
import { authStore } from "@/core/store/authStore.js";
import PaySubscriptionModal from "../components/PaySubscriptionModal.jsx";
import { subscriptionKeys, useMySubscription } from "../hooks.js";
import {
  formatQuotaValue,
  formatSubscriptionAmount,
  formatSubscriptionDate,
  normalizePlanPrice,
  shopSubscriptionStatusMeta,
  subscriptionInvoiceStatusMeta,
} from "../schemas.js";

export default function SubscriptionPage() {
  const queryClient = useQueryClient();
  const subscriptionQuery = useMySubscription();
  const [invoiceToPay, setInvoiceToPay] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const handlePaymentSuccess = useCallback(() => {
    authStore.getState().setBlockingStatus(null);
    queryClient.invalidateQueries({ queryKey: subscriptionKeys.all });
    setFeedback({
      type: "success",
      message: "Paiement confirmé ! Votre abonnement et votre boutique sont actifs.",
    });
  }, [queryClient]);

  if (subscriptionQuery.isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-7 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (subscriptionQuery.isError) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-sm font-medium text-rose-700">
          {parseApiError(subscriptionQuery.error).message}
        </p>
        <button
          className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          onClick={() => subscriptionQuery.refetch()}
          type="button"
        >
          Réessayer
        </button>
      </div>
    );
  }

  const data = subscriptionQuery.data ?? {};
  const boutique = data.boutique ?? {};
  const plan = data.plan ?? { nom: "Aucun plan", prix: 0 };
  const factureEnAttente = data.factureEnAttente ?? null;
  const historiqueFactures = data.historiqueFactures ?? [];

  const shopStatusMeta =
    shopSubscriptionStatusMeta[boutique.statut] ??
    shopSubscriptionStatusMeta.active;
  const isSuspended = boutique.statut === "suspended";
  const cycle = boutique.cycleFacturation || "monthly";
  const planPrice = normalizePlanPrice(plan, cycle);
  const quotas = plan.quotas ?? {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Mon Abonnement &amp; Paiement
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Consultez votre forfait, vos quotas et régularisez vos factures par Mobile Money.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${shopStatusMeta.badgeClass}`}
        >
          {boutique.statut === "active" ? (
            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          {shopStatusMeta.label}
        </span>
      </div>

      {feedback && (
        <div
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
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

      {(isSuspended || factureEnAttente) && (
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
            isSuspended
              ? "border-rose-200 bg-rose-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              aria-hidden="true"
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                isSuspended ? "text-rose-600" : "text-amber-600"
              }`}
            />
            <div>
              <h2
                className={`text-sm font-semibold ${
                  isSuspended ? "text-rose-900" : "text-amber-900"
                }`}
              >
                {isSuspended
                  ? "Votre boutique est temporairement suspendue pour impayé"
                  : "Une facture d'abonnement est en attente de règlement"}
              </h2>
              {factureEnAttente && (
                <p
                  className={`mt-0.5 text-sm ${
                    isSuspended ? "text-rose-700" : "text-amber-800"
                  }`}
                >
                  Facture <span className="font-semibold">{factureEnAttente.numero}</span> —{" "}
                  <span className="font-bold">
                    {formatSubscriptionAmount(
                      factureEnAttente.montant,
                      factureEnAttente.devise,
                    )}
                  </span>{" "}
                  (échéance : {formatSubscriptionDate(factureEnAttente.dateEcheance)})
                </p>
              )}
            </div>
          </div>

          {factureEnAttente && (
            <button
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              onClick={() => setInvoiceToPay(factureEnAttente)}
              type="button"
            >
              <Smartphone aria-hidden="true" className="h-4 w-4" />
              Régulariser par Mobile Money
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Plan actuel</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Layers aria-hidden="true" className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {plan.nom || "Aucun plan"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatSubscriptionAmount(planPrice, plan.devise || "CDF")} /{" "}
            {cycle === "yearly" ? "an" : "mois"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Prochain renouvellement
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Calendar aria-hidden="true" className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatSubscriptionDate(boutique.dateProchainRenouvellement)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Cycle {cycle === "yearly" ? "annuel" : "mensuel"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Quotas du plan</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <CreditCard aria-hidden="true" className="h-4 w-4" />
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Utilisateurs</dt>
              <dd className="font-semibold text-slate-900">
                {formatQuotaValue(quotas.utilisateurs)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Produits</dt>
              <dd className="font-semibold text-slate-900">
                {formatQuotaValue(quotas.produits)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Boutiques</dt>
              <dd className="font-semibold text-slate-900">
                {formatQuotaValue(quotas.boutiques)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Stockage</dt>
              <dd className="font-semibold text-slate-900">
                {formatQuotaValue(quotas.stockageMo, "Mo")}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <FileText aria-hidden="true" className="h-4 w-4 text-brand-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Historique des factures d&apos;abonnement
          </h2>
        </div>

        {historiqueFactures.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            Aucune facture enregistrée pour votre boutique.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-400">
                  <th className="px-5 py-3">N° Facture</th>
                  <th className="px-4 py-3">Période</th>
                  <th className="px-4 py-3">Émission</th>
                  <th className="px-4 py-3">Échéance</th>
                  <th className="px-4 py-3 text-right">Montant</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historiqueFactures.map((inv) => {
                  const invId = inv._id || inv.id;
                  const meta =
                    subscriptionInvoiceStatusMeta[inv.statut] ??
                    subscriptionInvoiceStatusMeta.en_attente;
                  const isPayable = ["en_attente", "en_retard"].includes(inv.statut);

                  return (
                    <tr key={invId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                        {inv.numero || invId}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {inv.periodeLibelle || inv.planNom || "Abonnement"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {formatSubscriptionDate(inv.dateEmission)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {formatSubscriptionDate(inv.dateEcheance)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                        {formatSubscriptionAmount(inv.montant, inv.devise)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {isPayable ? (
                          <button
                            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                            onClick={() => setInvoiceToPay(inv)}
                            type="button"
                          >
                            <Smartphone aria-hidden="true" className="h-3.5 w-3.5" />
                            Payer
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PaySubscriptionModal
        invoice={invoiceToPay}
        isOpen={Boolean(invoiceToPay)}
        onClose={() => setInvoiceToPay(null)}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
