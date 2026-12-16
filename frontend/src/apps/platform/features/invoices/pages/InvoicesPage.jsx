import { useMemo, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Download,
  FileText,
  Filter,
  Mail,
  Plus,
  Printer,
  Search,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchPlatformPlans } from "@/apps/platform/features/shared/api.js";
import { useShops } from "@/apps/platform/features/shops/hooks.js";
import {
  useCreateInvoice,
  useInvoices,
  useRemindInvoice,
  useUpdateInvoiceStatus,
} from "../hooks.js";
import {
  buildInvoicesCsv,
  formatCdf,
  formatInvoiceDate,
  formatPeriodLabel,
  getInvoiceStatusMeta,
} from "../schemas.js";

function KpiCard({ label, value, valueClass = "text-slate-900" }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-bold tracking-tight ${valueClass}`}>{value}</p>
    </div>
  );
}

export default function InvoicesPage() {
  const [search, setSearch] = useState("");
  const [planId, setPlanId] = useState("");
  const [statut, setStatut] = useState("");
  const [periodMonth, setPeriodMonth] = useState("");
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState(null);
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    shopId: "",
    montant: "",
    devise: "XAF",
    periodeLibelle: "Abonnement mensuel",
    statut: "en_attente",
    notes: "",
  });

  const shopsQuery = useShops({ page: 1, limit: 100 });
  const createInvoiceMutation = useCreateInvoice();
  const updateStatusMutation = useUpdateInvoiceStatus();

  const dateRange = useMemo(() => {
    if (!periodMonth) return {};
    const [year, month] = periodMonth.split("-").map(Number);
    if (!year || !month) return {};
    const from = new Date(year, month - 1, 1).toISOString();
    const to = new Date(year, month, 0, 23, 59, 59).toISOString();
    return { from, to };
  }, [periodMonth]);

  const { data: plansData } = useQuery({
    queryKey: ["platform", "plans", "shared"],
    queryFn: fetchPlatformPlans,
    staleTime: 5 * 60_000,
  });

  const { data, isLoading, isError } = useInvoices({
    page,
    limit: 20,
    q: search.trim() || undefined,
    planId: planId || undefined,
    statut: statut || undefined,
    ...dateRange,
  });

  const remindMutation = useRemindInvoice();

  const factures = data?.data?.factures ?? data?.factures ?? [];
  const totaux = data?.data?.totaux ?? data?.totaux ?? {
    selection: 0,
    encaisse: 0,
    enAttente: 0,
    enRetard: 0,
  };
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: factures.length };
  const plans = plansData?.plans ?? plansData ?? [];

  const handleExportCsv = () => {
    const csv = buildInvoicesCsv(factures);
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `factures-platform-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRemind = async (invoice) => {
    setFeedback(null);
    try {
      await remindMutation.mutateAsync(invoice._id ?? invoice.id);
      setFeedback({
        type: "success",
        text: `Relance envoyée pour la facture ${invoice.numero ?? "sélectionnée"}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.response?.data?.error?.message || "Impossible d'envoyer la relance.",
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      {/* Barre d'action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-500">
          Génération et suivi des factures d&apos;abonnement
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={factures.length === 0}
            onClick={() => {
              const blob = new Blob([JSON.stringify(factures, null, 2)], {
                type: "application/json;charset=utf-8",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `factures-stockline-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Exporter JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={factures.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Exporter CSV
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-platform-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-platform-700"
          >
            <Plus className="h-4 w-4" />
            Créer une facture
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total (sélection)"
          value={formatCdf(totaux.selection)}
          valueClass="text-platform-600"
        />
        <KpiCard
          label="Encaissé"
          value={formatCdf(totaux.encaisse)}
          valueClass="text-emerald-600"
        />
        <KpiCard
          label="En attente"
          value={formatCdf(totaux.enAttente)}
          valueClass="text-blue-600"
        />
        <KpiCard
          label="En retard"
          value={formatCdf(totaux.enRetard)}
          valueClass="text-red-600"
        />
      </div>

      {/* Filters + Table */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Boutique, numéro de facture..."
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-platform-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              aria-label="Filtrer par plan"
              value={planId}
              onChange={(e) => {
                setPlanId(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-platform-500 focus:outline-none"
            >
              <option value="">Plan: Tous</option>
              {Array.isArray(plans) &&
                plans.map((p) => (
                  <option key={p._id ?? p.id} value={p._id ?? p.id}>
                    {p.nom}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              aria-label="Filtrer par statut"
              value={statut}
              onChange={(e) => {
                setStatut(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-platform-500 focus:outline-none"
            >
              <option value="">Statut: Tous</option>
              <option value="paye">Payé</option>
              <option value="en_attente">En attente</option>
              <option value="en_retard">En retard</option>
              <option value="annule">Annulé</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <input
              type="month"
              aria-label="Filtrer par période"
              value={periodMonth}
              onChange={(e) => {
                setPeriodMonth(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-platform-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-400">
                <th className="px-5 py-3.5">N° Facture</th>
                <th className="px-5 py-3.5">Boutique</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">Période</th>
                <th className="px-5 py-3.5">Montant</th>
                <th className="px-5 py-3.5">Échéance</th>
                <th className="px-5 py-3.5">Statut</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                    Chargement des factures...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-red-500">
                    Erreur lors du chargement des factures.
                  </td>
                </tr>
              ) : factures.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                    Aucune facture trouvée pour cette sélection.
                  </td>
                </tr>
              ) : (
                factures.map((inv) => {
                  const id = inv._id ?? inv.id;
                  const statusMeta = getInvoiceStatusMeta(inv.statut);
                  return (
                    <tr key={id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-mono text-xs text-slate-500">
                        {inv.numero ?? id}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {inv.shopNom ?? inv.boutique?.nom ?? "—"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {inv.planNom ?? inv.plan?.nom ?? "—"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {inv.periode ?? formatPeriodLabel(inv.dateEmission)}
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {formatCdf(inv.montant)}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {formatInvoiceDate(inv.dateEcheance)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5 text-slate-400">
                          {inv.statut !== "paye" && inv.statut !== "annule" && (
                            <>
                              <button
                                type="button"
                                title="Marquer comme payée"
                                disabled={updateStatusMutation.isPending}
                                onClick={async () => {
                                  await updateStatusMutation.mutateAsync({
                                    id: inv._id ?? inv.id,
                                    statut: "paye",
                                  });
                                  setFeedback({
                                    type: "success",
                                    text: `Facture ${inv.numero} marquée comme payée.`,
                                  });
                                }}
                                className="rounded p-1.5 text-emerald-600 transition hover:bg-emerald-50"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Annuler la facture"
                                disabled={updateStatusMutation.isPending}
                                onClick={async () => {
                                  await updateStatusMutation.mutateAsync({
                                    id: inv._id ?? inv.id,
                                    statut: "annule",
                                  });
                                  setFeedback({
                                    type: "success",
                                    text: `Facture ${inv.numero} annulée.`,
                                  });
                                }}
                                className="rounded p-1.5 text-rose-500 transition hover:bg-rose-50"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Relancer par email"
                                disabled={remindMutation.isPending}
                                onClick={() => handleRemind(inv)}
                                className="rounded p-1.5 transition hover:bg-platform-50 hover:text-platform-600"
                              >
                                <Mail className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            title="Aperçu de la facture"
                            onClick={() => setPreviewInvoice(inv)}
                            className="rounded p-1.5 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Imprimer"
                            onClick={() => window.print()}
                            className="rounded p-1.5 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>
              Page {meta.page} sur {meta.totalPages} ({meta.total} factures)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-40"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invoice Preview Modal (FAC-06 / FAC-07) */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Aperçu facture {previewInvoice.numero ?? ""}
              </h2>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-lg font-bold text-platform-700">Stockline Africa</p>
                  <p className="text-xs text-slate-500">Facturation SaaS &amp; Abonnements</p>
                </div>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    getInvoiceStatusMeta(previewInvoice.statut).cls
                  }`}
                >
                  {getInvoiceStatusMeta(previewInvoice.statut).label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Facturé à</p>
                  <p className="font-semibold text-slate-900">
                    {previewInvoice.shopNom ?? previewInvoice.boutique?.nom ?? "—"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Échéance</p>
                  <p className="font-medium text-slate-800">
                    {formatInvoiceDate(previewInvoice.dateEcheance)}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Description</th>
                      <th className="px-4 py-2.5">Période</th>
                      <th className="px-4 py-2.5 text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-slate-100">
                      <td className="px-4 py-3 font-medium text-slate-800">
                        Abonnement Plan {previewInvoice.planNom ?? previewInvoice.plan?.nom ?? "Standard"}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {previewInvoice.periode ?? formatPeriodLabel(previewInvoice.dateEmission)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCdf(previewInvoice.montant)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-medium text-slate-500">Total à payer</span>
                <span className="text-xl font-bold text-slate-900">
                  {formatCdf(previewInvoice.montant)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Imprimer
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-platform-600 px-4 py-2 text-sm font-medium text-white hover:bg-platform-700"
              >
                <Download className="h-4 w-4" />
                PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Créer une facture boutique</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              className="mt-4 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await createInvoiceMutation.mutateAsync({
                    shopId: invoiceForm.shopId,
                    montant: Number(invoiceForm.montant),
                    devise: invoiceForm.devise,
                    periodeLibelle: invoiceForm.periodeLibelle,
                    statut: invoiceForm.statut,
                    notes: invoiceForm.notes || undefined,
                  });
                  setCreateOpen(false);
                  setFeedback({
                    type: "success",
                    text: res?.message || "Facture émise avec succès.",
                  });
                } catch (err) {
                  setFeedback({
                    type: "error",
                    text: err?.response?.data?.error?.message || "Impossible de créer la facture.",
                  });
                }
              }}
            >
              <div>
                <label className="text-xs font-medium text-slate-600">Boutique *</label>
                <select
                  required
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  value={invoiceForm.shopId}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, shopId: e.target.value })}
                >
                  <option value="">Sélectionner une boutique...</option>
                  {(shopsQuery.data?.boutiques ?? []).map((s) => (
                    <option key={s._id || s.id} value={s._id || s.id}>
                      {s.code ? `${s.code} · ` : ""}{s.nom}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600">Montant *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                    value={invoiceForm.montant}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, montant: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Devise</label>
                  <select
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                    value={invoiceForm.devise}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, devise: e.target.value })}
                  >
                    <option value="XAF">XAF</option>
                    <option value="CDF">CDF</option>
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Période / Libellé</label>
                <input
                  required
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  value={invoiceForm.periodeLibelle}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, periodeLibelle: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Statut initial</label>
                <select
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                  value={invoiceForm.statut}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, statut: e.target.value })}
                >
                  <option value="en_attente">En attente</option>
                  <option value="paye">Payée immédiatement</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={createInvoiceMutation.isPending}
                  className="rounded-xl bg-platform-600 px-4 py-2 text-sm font-semibold text-white hover:bg-platform-700"
                >
                  {createInvoiceMutation.isPending ? "Émission..." : "Émettre la facture"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
