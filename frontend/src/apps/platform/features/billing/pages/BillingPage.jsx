import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  Clock,
  RefreshCw,
  TrendingUp,
  Wifi,
  X,
} from "lucide-react";
import { parseApiError } from "@/core/api/errors.js";
import { useBillingOverview, useSendReminder } from "../hooks.js";
import {
  computeDaysOverdue,
  formatBillingDate,
  formatCdf,
  formatMrrGrowth,
  gatewayStatusMeta,
  getUptimeBarClass,
  invoiceStatusMeta,
} from "../schemas.js";

function KpiCard({ title, value, sub, icon: Icon, iconClass = "bg-platform-50 text-platform-600" }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon aria-hidden="true" className="h-4 w-4" />
        </div>
      </div>
      <p className="text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

function OverdueBadge({ days }) {
  return (
    <span className="text-xs font-medium text-rose-600">
      {days} jour{days > 1 ? "s" : ""} de retard
    </span>
  );
}

function GatewayStatusDot({ status }) {
  const meta = gatewayStatusMeta[status] ?? gatewayStatusMeta.ok;
  return (
    <span
      aria-label={meta.label}
      className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`}
    />
  );
}

export default function BillingPage() {
  const overviewQuery = useBillingOverview();
  const reminderMutation = useSendReminder();
  const [feedback, setFeedback] = useState(null);
  const [remindingId, setRemindingId] = useState(null);

  const data = overviewQuery.data;
  const kpis = data?.kpis ?? {};
  const comptesEnRetard = data?.comptesEnRetard ?? [];
  const dernieresFactures = data?.dernieresFactures ?? [];
  const passerelles = data?.passerellesPaiement ?? [];

  const [now] = useState(() => Date.now());
  const mrrGrowthLabel = kpis.mrrGrowthPercent != null
    ? formatMrrGrowth(kpis.mrrGrowthPercent)
    : null;

  async function handleRemind(invoice) {
    const invoiceId = invoice._id || invoice.id;
    setRemindingId(invoiceId);
    try {
      const result = await reminderMutation.mutateAsync(invoiceId);
      setFeedback({
        type: "success",
        message: result?.message || `Relance envoyée pour ${invoice.shopNom || "ce compte"}.`,
      });
    } catch (err) {
      setFeedback({ type: "error", message: parseApiError(err).message });
    } finally {
      setRemindingId(null);
    }
  }

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-5">
        <div>
          <div className="h-6 w-56 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-1.5 h-4 w-72 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  if (overviewQuery.isError) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-sm font-medium text-rose-700">
          {parseApiError(overviewQuery.error).message}
        </p>
        <button
          className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          onClick={() => overviewQuery.refetch()}
          type="button"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Abonnements &amp; Facturation
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Suivi des revenus et des paiements platform
          </p>
        </div>
        <button
          aria-label="Rafraîchir"
          className={`inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 ${
            overviewQuery.isFetching ? "opacity-60" : ""
          }`}
          disabled={overviewQuery.isFetching}
          onClick={() => overviewQuery.refetch()}
          type="button"
        >
          <RefreshCw
            aria-hidden="true"
            className={`h-3.5 w-3.5 ${overviewQuery.isFetching ? "animate-spin" : ""}`}
          />
          Actualiser
        </button>
      </div>

      {/* Feedback */}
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

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          icon={TrendingUp}
          iconClass="bg-platform-50 text-platform-600"
          sub={mrrGrowthLabel || "Revenus mensuels encaissés"}
          title="MRR"
          value={formatCdf(kpis.mrr)}
        />
        <KpiCard
          icon={BarChart3}
          iconClass="bg-blue-50 text-blue-600"
          sub="Projection annuelle"
          title="ARR estimé"
          value={formatCdf(kpis.arrEstime)}
        />
        <KpiCard
          icon={CheckCircle2}
          iconClass="bg-emerald-50 text-emerald-600"
          sub={`sur ${kpis.comptesActifs ?? 0} comptes actifs`}
          title={`Renouvellements (${new Date(now).toLocaleDateString("fr-FR", { month: "short" })})`}
          value={(kpis.renouvellementsAVenir ?? 0).toLocaleString("fr-FR")}
        />
        <KpiCard
          icon={AlertTriangle}
          iconClass="bg-rose-50 text-rose-600"
          sub={`${kpis.impayes?.nombre ?? 0} compte${(kpis.impayes?.nombre ?? 0) > 1 ? "s" : ""} concerné${(kpis.impayes?.nombre ?? 0) > 1 ? "s" : ""}`}
          title="Impayés en cours"
          value={formatCdf(kpis.impayes?.total)}
        />
      </div>

      {/* Panneaux secondaires */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Comptes en retard */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 text-amber-500" />
              Comptes en retard de paiement
            </div>
            {comptesEnRetard.length > 0 && (
              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                {comptesEnRetard.length}
              </span>
            )}
          </div>

          {comptesEnRetard.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
              <CheckCircle2 aria-hidden="true" className="mb-2 h-8 w-8 text-emerald-400" />
              <p className="text-sm text-slate-500">Aucun impayé en cours</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {comptesEnRetard.map((invoice) => {
                const invoiceId = invoice._id || invoice.id;
                const days = invoice.joursRetard ?? computeDaysOverdue(invoice.dateEcheance, now);
                const isReminding = remindingId === invoiceId;

                return (
                  <li
                    key={invoiceId}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {invoice.shopNom || "—"}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {invoice.shopEmail || ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-sm font-bold text-rose-600">
                        {formatCdf(invoice.montant)}
                      </span>
                      <OverdueBadge days={days} />
                    </div>
                    <button
                      aria-label={`Relancer ${invoice.shopNom}`}
                      className="ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-platform-600 disabled:opacity-50"
                      disabled={isReminding || reminderMutation.isPending}
                      onClick={() => handleRemind(invoice)}
                      title="Envoyer une relance email"
                      type="button"
                    >
                      {isReminding ? (
                        <Clock aria-hidden="true" className="h-3.5 w-3.5 animate-pulse" />
                      ) : (
                        <Bell aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Passerelles Mobile Money */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
            <Wifi aria-hidden="true" className="h-4 w-4 text-platform-600" />
            Passerelles de paiement Mobile Money
          </div>

          {passerelles.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">
              Aucune passerelle configurée.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {passerelles.map((gw, index) => {
                const statusKey = gw.statut || gw.status || "ok";
                const meta = gatewayStatusMeta[statusKey] ?? gatewayStatusMeta.ok;
                const uptime = typeof gw.uptime === "number" ? gw.uptime : 100;

                return (
                  <li
                    key={gw.nom || gw.name || index}
                    className="flex items-center gap-4 px-5 py-3.5"
                  >
                    <GatewayStatusDot status={statusKey} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">
                      {gw.nom || gw.name}
                    </span>
                    <div className="flex shrink-0 items-center gap-3">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${getUptimeBarClass(uptime)}`}
                          style={{ width: `${Math.min(100, uptime)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-xs font-medium text-slate-600">
                        {uptime.toFixed(1)}%
                      </span>
                      <span className={`text-xs font-semibold ${meta.textClass}`}>
                        {meta.label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Dernières factures émises */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Dernières factures émises
          </h2>
        </div>

        {dernieresFactures.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            Aucune facture émise pour l&apos;instant.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-400">
                  <th className="px-5 py-3">N° Facture</th>
                  <th className="px-4 py-3">Boutique</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3 text-right">Montant</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dernieresFactures.map((inv) => {
                  const invId = inv._id || inv.id;
                  const statusMeta =
                    invoiceStatusMeta[inv.statut] ?? invoiceStatusMeta.en_attente;

                  return (
                    <tr key={invId} className="transition-colors hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                        {inv.numero || invId}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {inv.shopNom || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {inv.planNom || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                        {formatCdf(inv.montant)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {formatBillingDate(inv.dateEmission)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
