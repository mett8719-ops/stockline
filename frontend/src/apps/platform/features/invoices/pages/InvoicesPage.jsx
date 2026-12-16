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
  ShieldCheck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchPlatformPlans } from "@/apps/platform/features/shared/api.js";
import { useShops } from "@/apps/platform/features/shops/hooks.js";
import { fetchInvoicePdfBlob } from "../api.js";
import {
  DocumentVerifyPanel,
  InvoiceComposerPanel,
  InvoiceOfficialPreviewModal,
} from "../components/InvoiceWorkspaceComponents.jsx";
import {
  useCreateInvoice,
  useInvoices,
  useRemindInvoice,
  useUpdateInvoiceStatus,
  useVerifyInvoiceDocument,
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
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const shopsQuery = useShops({ page: 1, limit: 100 });
  const createInvoiceMutation = useCreateInvoice();
  const updateStatusMutation = useUpdateInvoiceStatus();
  const verifyMutation = useVerifyInvoiceDocument();

  async function handleDownloadPdf(invoice) {
    setIsDownloadingPdf(true);
    try {
      const blob = await fetchInvoicePdfBlob(invoice._id ?? invoice.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Facture-${invoice.numero || "Stockline"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setFeedback({ type: "error", text: "Impossible de gÃ©nÃ©rer le PDF officiel." });
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  async function handlePrintPdf(invoice) {
    setIsDownloadingPdf(true);
    try {
      const blob = await fetchInvoicePdfBlob(invoice._id ?? invoice.id);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      setFeedback({ type: "error", text: "Impossible d'ouvrir le PDF pour impression." });
    } finally {
      setIsDownloadingPdf(false);
    }
  }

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
        text: `Relance envoyÃ©e pour la facture ${invoice.numero ?? "sÃ©lectionnÃ©e"}.`,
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
          GÃ©nÃ©ration et suivi des factures d&apos;abonnement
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
            onClick={() => {
              setCreateOpen(false);
              setVerifyOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
          >
            <ShieldCheck className="h-4 w-4" />
            VÃ©rifier / Scanner
          </button>
          <button
            type="button"
            onClick={() => {
              setVerifyOpen(false);
              setCreateOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-platform-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-platform-700"
          >
            <Plus className="h-4 w-4" />
            CrÃ©er une facture
          </button>
        </div>
      </div>

      {verifyOpen && (
        <DocumentVerifyPanel
          verifyMutation={verifyMutation}
          onClose={() => setVerifyOpen(false)}
        />
      )}

      {createOpen && (
        <InvoiceComposerPanel
          shops={shopsQuery.data?.boutiques ?? []}
          isSubmitting={createInvoiceMutation.isPending}
          onCancel={() => setCreateOpen(false)}
          onSubmit={async (payload) => {
            const res = await createInvoiceMutation.mutateAsync(payload);
            setCreateOpen(false);
            setFeedback({
              type: "success",
              text: res?.message || "Facture certifiÃ©e Ã©mise avec succÃ¨s.",
            });
          }}
        />
      )}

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
          label="Total (sÃ©lection)"
          value={formatCdf(totaux.selection)}
          valueClass="text-platform-600"
        />
        <KpiCard
          label="EncaissÃ©"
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
              placeholder="Boutique, numÃ©ro de facture..."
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
              <option value="paye">PayÃ©</option>
              <option value="en_attente">En attente</option>
              <option value="en_retard">En retard</option>
              <option value="annule">AnnulÃ©</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <input
              type="month"
              aria-label="Filtrer par pÃ©riode"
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
                <th className="px-5 py-3.5">NÂ° Facture</th>
                <th className="px-5 py-3.5">Boutique</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">PÃ©riode</th>
                <th className="px-5 py-3.5">Montant</th>
                <th className="px-5 py-3.5">Ã‰chÃ©ance</th>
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
                    Aucune facture trouvÃ©e pour cette sÃ©lection.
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
                        {inv.shopNom ?? inv.boutique?.nom ?? "â€”"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {inv.planNom ?? inv.plan?.nom ?? "â€”"}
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
                                title="Marquer comme payÃ©e"
                                disabled={updateStatusMutation.isPending}
                                onClick={async () => {
                                  await updateStatusMutation.mutateAsync({
                                    id: inv._id ?? inv.id,
                                    statut: "paye",
                                  });
                                  setFeedback({
                                    type: "success",
                                    text: `Facture ${inv.numero} marquÃ©e comme payÃ©e.`,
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
                                    text: `Facture ${inv.numero} annulÃ©e.`,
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
                            title="AperÃ§u de la facture"
                            onClick={() => setPreviewInvoice(inv)}
                            className="rounded p-1.5 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="TÃ©lÃ©charger / Imprimer le PDF officiel"
                            disabled={isDownloadingPdf}
                            onClick={() => handlePrintPdf(inv)}
                            className="rounded p-1.5 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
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
                PrÃ©cÃ©dent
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

      <InvoiceOfficialPreviewModal
        invoice={previewInvoice}
        isDownloadingPdf={isDownloadingPdf}
        onDownloadPdf={handleDownloadPdf}
        onPrintPdf={handlePrintPdf}
        onClose={() => setPreviewInvoice(null)}
      />
    </div>
  );
}
