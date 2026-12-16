import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Calendar, Package, Printer, ShoppingBag } from "lucide-react";
import { formatMoney } from "@/core/utils/formatMoney.js";
import { getSalesReport } from "../api.js";
import ExportReportButton from "../components/ExportReportButton.jsx";

const PAYMENT_LABELS = {
  especes: "Espèces",
  mobile_money: "Mobile Money",
  credit: "Crédit client",
  carte: "Carte",
  virement: "Virement",
};

export default function ReportsPage() {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedDate, setSelectedDate] = useState(today);

  const range = useMemo(() => {
    const day = selectedDate || today;
    return {
      from: `${day}T00:00:00.000Z`,
      to: `${day}T23:59:59.999Z`,
    };
  }, [selectedDate, today]);

  const { data: dailyReport, isLoading, isError } = useQuery({
    queryKey: ["reports", "daily-summary", range.from, range.to],
    queryFn: () => getSalesReport(range),
    staleTime: 30_000,
  });

  const totaux = dailyReport?.totaux;
  const parModePaiement = dailyReport?.parModePaiement ?? [];
  const parCaissier = dailyReport?.parCaissier ?? [];

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-brand-700">Pilotage boutique</p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <BarChart3 className="h-6 w-6 text-brand-600" aria-hidden="true" />
              Rapports
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Consultez le récapitulatif quotidien et exportez les indicateurs de ventes ou du stock.
            </p>
          </div>
          <ExportReportButton />
        </header>

        {/* Récapitulatif quotidien (Fin de journée) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Récapitulatif quotidien (Fin de journée)
              </h2>
              <p className="text-xs text-slate-500">
                Synthèse des ventes, bénéfices, modes d&apos;encaissement et caissiers
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700">
                <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <input
                  aria-label="Date du récapitulatif quotidien"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent text-sm outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Imprimer
              </button>
            </div>
          </div>

          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Chargement du récapitulatif du jour...
            </p>
          ) : isError ? (
            <p className="py-8 text-center text-sm text-red-600">
              Impossible de charger le récapitulatif pour cette date.
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Chiffre d&apos;affaires</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatMoney(totaux?.chiffreAffaires ?? 0)}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3.5">
                  <p className="text-xs text-emerald-700">Bénéfice brut</p>
                  <p className="mt-1 text-lg font-bold text-emerald-800">
                    {formatMoney(totaux?.benefice ?? 0)}
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3.5">
                  <p className="text-xs text-blue-700">Ventes réalisées</p>
                  <p className="mt-1 text-lg font-bold text-blue-900">
                    {totaux?.nombreVentes ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Panier moyen</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatMoney(totaux?.panierMoyen ?? 0)}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Par mode de paiement
                  </h3>
                  {parModePaiement.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-400">Aucun encaissement ce jour.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-sm">
                      {parModePaiement.map((row, idx) => {
                        const mode = row._id ?? row.mode ?? "autre";
                        return (
                          <li key={`${mode}-${idx}`} className="flex items-center justify-between">
                            <span className="text-slate-700">
                              {PAYMENT_LABELS[mode] ?? mode}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {formatMoney(row.total ?? row.montant ?? 0)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-slate-100 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Par caissier
                  </h3>
                  {parCaissier.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-400">Aucune vente enregistrée.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-sm">
                      {parCaissier.map((row, idx) => (
                        <li key={`${row._id ?? idx}`} className="flex items-center justify-between">
                          <span className="text-slate-700">
                            {row.nom ?? row.caissierNom ?? "Caissier"}{" "}
                            <span className="text-xs text-slate-400">
                              ({row.nombreVentes ?? row.count ?? 0} ventes)
                            </span>
                          </span>
                          <span className="font-semibold text-slate-900">
                            {formatMoney(row.total ?? row.chiffreAffaires ?? 0)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-slate-900">Rapport des ventes</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Chiffre d’affaires, bénéfice, panier moyen, comparatif, produits vendus,
              caissiers et modes de paiement pour la période choisie.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Package className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-slate-900">Rapport du stock</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Valorisation, catégories, alertes de stock bas, produits proches de
              péremption et références dormantes.
            </p>
          </article>
        </section>
      </div>
    </main>
  );
}
