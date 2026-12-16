import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  Plus,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { StocklineLogo } from "@/components/brand/StocklineLogo.jsx";
import { formatCdf, formatInvoiceDate, formatPeriodLabel, getInvoiceStatusMeta } from "../schemas.js";

function formatAmount(value, devise = "XAF") {
  const n = Math.round(Number(value || 0));
  return `${n.toLocaleString("fr-FR")} ${devise}`;
}

const PERIOD_PRESETS = [
  "Abonnement mensuel",
  "Abonnement trimestriel",
  "Abonnement annuel",
  "Renouvellement mensuel",
  "Mise en service & formation",
  "Autre (personnalisé)",
];

export function InvoiceComposerPanel({
  shops = [],
  isSubmitting,
  onCancel,
  onSubmit,
}) {
  const [shopId, setShopId] = useState("");
  const [devise, setDevise] = useState("XAF");
  const [periodePreset, setPeriodePreset] = useState("Abonnement mensuel");
  const [periodeLibelle, setPeriodeLibelle] = useState("Abonnement mensuel");
  const [dateEcheance, setDateEcheance] = useState(() => {
    const d = new Date(Date.now() + 14 * 864e5);
    return d.toISOString().slice(0, 10);
  });
  const [tauxTva, setTauxTva] = useState("0");
  const [statut, setStatut] = useState("en_attente");
  const [notes, setNotes] = useState("");
  const [lignes, setLignes] = useState([
    { designation: "Abonnement Stockline", quantite: 1, prixUnitaire: 45000 },
  ]);
  const [error, setError] = useState("");

  function handleShopChange(nextShopId) {
    setShopId(nextShopId);
    const found = shops.find((s) => (s._id || s.id) === nextShopId);
    if (found?.devise) setDevise(found.devise);
  }

  function updateLine(index, field, value) {
    setLignes((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  }

  function addLine() {
    setLignes((prev) => [...prev, { designation: "", quantite: 1, prixUnitaire: 0 }]);
  }

  function removeLine(index) {
    if (lignes.length <= 1) return;
    setLignes((prev) => prev.filter((_, idx) => idx !== index));
  }

  const sousTotalHt = lignes.reduce(
    (sum, l) => sum + Number(l.quantite || 0) * Number(l.prixUnitaire || 0),
    0,
  );
  const tvaRate = Math.min(100, Math.max(0, Number(tauxTva || 0)));
  const montantTva = Math.round((sousTotalHt * tvaRate) / 100);
  const totalTtc = sousTotalHt + montantTva;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!shopId) {
      setError("Veuillez sélectionner une boutique destinataire.");
      return;
    }
    const cleanLines = lignes.map((l) => ({
      designation: String(l.designation || "").trim(),
      quantite: Number(l.quantite || 0),
      prixUnitaire: Number(l.prixUnitaire || 0),
    }));
    if (cleanLines.some((l) => !l.designation || l.quantite < 1 || l.prixUnitaire < 0)) {
      setError("Chaque ligne doit avoir une désignation, une quantité ≥ 1 et un prix positif.");
      return;
    }

    try {
      await onSubmit({
        shopId,
        devise,
        periodeLibelle: periodeLibelle.trim() || "Facturation manuelle",
        dateEcheance,
        statut,
        tauxTva: tvaRate,
        lignes: cleanLines,
        montant: totalTtc,
        notes: notes.trim() || undefined,
      });
    } catch (err) {
      setError(err?.response?.data?.error?.message || "Impossible d'émettre la facture.");
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <StocklineLogo variant="symbol" theme="light" size="sm" />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Nouvelle facture officielle Stockline
            </h2>
            <p className="text-xs text-slate-500">
              Génération numérotée, signée cryptographiquement (QR + certificat) et exportable en PDF
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <X className="h-4 w-4" />
          Fermer
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Boutique destinataire *
            </label>
            <select
              required
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-platform-500 focus:ring-2 focus:ring-platform-100"
              value={shopId}
              onChange={(e) => handleShopChange(e.target.value)}
            >
              <option value="">Sélectionner une boutique...</option>
              {shops.map((s) => (
                <option key={s._id || s.id} value={s._id || s.id}>
                  {s.code ? `${s.code} · ` : ""}{s.nom} {s.ville ? `(${s.ville})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Période / Libellé *
            </label>
            <select
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-platform-500"
              value={periodePreset}
              onChange={(e) => {
                const val = e.target.value;
                setPeriodePreset(val);
                if (val !== "Autre (personnalisé)") {
                  setPeriodeLibelle(val);
                } else {
                  setPeriodeLibelle("");
                }
              }}
            >
              {PERIOD_PRESETS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {periodePreset === "Autre (personnalisé)" && (
              <input
                required
                maxLength={80}
                placeholder="Saisissez le libellé personnalisé..."
                className="mt-2 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-platform-500"
                value={periodeLibelle}
                onChange={(e) => setPeriodeLibelle(e.target.value)}
              />
            )}
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Date d&apos;échéance *
            </label>
            <input
              required
              type="date"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-platform-500"
              value={dateEcheance}
              onChange={(e) => setDateEcheance(e.target.value)}
            />
          </div>
        </div>

        {/* Tableau des lignes */}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Désignation</th>
                <th className="w-28 px-3 py-3 text-right">Qté</th>
                <th className="w-40 px-3 py-3 text-right">Prix unitaire ({devise})</th>
                <th className="w-40 px-4 py-3 text-right">Total ligne</th>
                <th className="w-12 px-2 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lignes.map((ligne, idx) => {
                const lineTotal = Number(ligne.quantite || 0) * Number(ligne.prixUnitaire || 0);
                return (
                  <tr key={idx}>
                    <td className="px-4 py-2.5">
                      <input
                        required
                        maxLength={200}
                        placeholder="Ex: Abonnement Plan Pro / Prestation..."
                        className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm"
                        value={ligne.designation}
                        onChange={(e) => updateLine(idx, "designation", e.target.value)}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        required
                        type="number"
                        min="1"
                        max="10000"
                        className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-right text-sm"
                        value={ligne.quantite}
                        onChange={(e) => updateLine(idx, "quantite", e.target.value)}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        required
                        type="number"
                        min="0"
                        className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-right text-sm"
                        value={ligne.prixUnitaire}
                        onChange={(e) => updateLine(idx, "prixUnitaire", e.target.value)}
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                      {formatAmount(lineTotal, devise)}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        disabled={lignes.length <= 1}
                        onClick={() => removeLine(idx)}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        title="Supprimer la ligne"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5">
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-platform-600 hover:text-platform-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Ajouter une ligne de facturation
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600">Devise</label>
                <select
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  value={devise}
                  onChange={(e) => setDevise(e.target.value)}
                >
                  <option value="XAF">XAF</option>
                  <option value="CDF">CDF</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">TVA (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  value={tauxTva}
                  onChange={(e) => setTauxTva(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Statut initial</label>
                <select
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                  value={statut}
                  onChange={(e) => setStatut(e.target.value)}
                >
                  <option value="en_attente">En attente</option>
                  <option value="paye">Payée immédiatement</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">
                Notes / Conditions légales (optionnel)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                placeholder="Ex: Règlement par Mobile Money ou virement bancaire sous 14 jours."
                className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Sous-total HT</span>
                <span className="font-medium text-slate-900">{formatAmount(sousTotalHt, devise)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>TVA ({tvaRate}%)</span>
                <span className="font-medium text-slate-900">{formatAmount(montantTva, devise)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
                <span>Total TTC</span>
                <span className="text-platform-600">{formatAmount(totalTtc, devise)}</span>
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-platform-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-platform-700 disabled:opacity-50"
              >
                {isSubmitting ? "Émission..." : "Émettre la facture certifiée"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

export function DocumentVerifyPanel({ verifyMutation, onClose }) {
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  const videoRef = useRef(null);

  useEffect(() => {
    if (!scannerOpen) return undefined;
    let mounted = true;
    let stream = null;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia || !("BarcodeDetector" in window)) {
          setScanMsg("Scanner caméra non supporté par ce navigateur. Saisissez le numéro ou certificat ci-dessous.");
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (videoRef.current && mounted) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        const scan = async () => {
          if (!mounted || !videoRef.current) return;
          try {
            const found = await detector.detect(videoRef.current);
            if (found?.length > 0 && found[0].rawValue) {
              setCode(found[0].rawValue);
              setScannerOpen(false);
              const res = await verifyMutation.mutateAsync(found[0].rawValue);
              setResult(res);
              return;
            }
          } catch {
            // Continue scanning
          }
          if (mounted) window.setTimeout(scan, 450);
        };
        scan();
      } catch {
        setScanMsg("Caméra indisponible. Saisissez le code manuellement.");
      }
    }

    start();
    return () => {
      mounted = false;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [scannerOpen, verifyMutation]);

  async function handleVerify(e) {
    e.preventDefault();
    if (!code.trim()) return;
    const res = await verifyMutation.mutateAsync(code.trim());
    setResult(res);
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Vérificateur &amp; Scanner d&apos;authenticité
            </h2>
            <p className="text-xs text-slate-500">
              Authentifiez une facture plateforme (PF-..., SL-CERT-...), un document boutique ou un ticket POS
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          Fermer
        </button>
      </div>

      <form onSubmit={handleVerify} className="mt-4 flex flex-wrap gap-3">
        <input
          required
          className="h-11 min-w-[260px] flex-1 rounded-xl border border-slate-200 px-4 font-mono text-sm text-slate-900 outline-none focus:border-platform-500"
          placeholder="Ex: PF-2026-0001, SL-CERT-..., FAC-2026-0001 ou JSON du QR Code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button
          type="button"
          onClick={() => {
            setScanMsg("");
            setScannerOpen((v) => !v);
          }}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {scannerOpen ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
          {scannerOpen ? "Fermer caméra" : "Scanner QR"}
        </button>
        <button
          type="submit"
          disabled={verifyMutation.isPending}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-platform-600 px-5 text-sm font-semibold text-white hover:bg-platform-700 disabled:opacity-50"
        >
          {verifyMutation.isPending ? "Vérification..." : "Vérifier l'authenticité"}
        </button>
      </form>

      {scannerOpen && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-3 text-center">
          <video ref={videoRef} className="mx-auto max-h-56 rounded-lg" muted playsInline />
          {scanMsg && <p className="mt-2 text-xs text-amber-300">{scanMsg}</p>}
        </div>
      )}

      {result && (
        <div
          className={`mt-4 rounded-xl border p-4 ${
            result.authentique
              ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
              : "border-rose-200 bg-rose-50/70 text-rose-900"
          }`}
        >
          <div className="flex items-start gap-3">
            {result.authentique ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            )}
            <div className="space-y-1 text-sm">
              <p className="font-bold">
                {result.authentique ? "Document authentique vérifié" : "Document non authentifié"}
              </p>
              <p className="text-xs opacity-90">{result.integrite}</p>
              {result.authentique && (
                <div className="mt-2 grid gap-1 font-mono text-xs sm:grid-cols-2">
                  <span>Source : {result.source}</span>
                  <span>Numéro : {result.numero}</span>
                  <span>Boutique : {result.boutique}</span>
                  {result.montant != null && (
                    <span>Montant : {formatAmount(result.montant, result.devise)}</span>
                  )}
                  {result.certificat && <span>Certificat : {result.certificat}</span>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function InvoiceOfficialPreviewModal({
  invoice,
  isDownloadingPdf,
  onDownloadPdf,
  onPrintPdf,
  onClose,
}) {
  if (!invoice) return null;
  const statusMeta = getInvoiceStatusMeta(invoice.statut);
  const devise = invoice.devise || "XAF";
  const lignes =
    Array.isArray(invoice.lignes) && invoice.lignes.length > 0
      ? invoice.lignes
      : [
          {
            designation: `Abonnement Plan ${invoice.planNom ?? "Standard"}`,
            quantite: 1,
            prixUnitaire: invoice.montant,
            totalLigne: invoice.montant,
          },
        ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Facture certifiée {invoice.numero}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <StocklineLogo
              variant="horizontal"
              theme="light"
              size="md"
              subtitle="Facturation SaaS & Abonnements"
            />
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.cls}`}>
              {statusMeta.label}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 border-y border-slate-100 py-4 text-sm">
            <div>
              <p className="text-xs text-slate-400">Facturé à</p>
              <p className="font-semibold text-slate-900">{invoice.shopNom ?? "—"}</p>
              <p className="text-xs text-slate-500">Période : {formatPeriodLabel(invoice)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Émise / Échéance</p>
              <p className="font-medium text-slate-800">
                {formatInvoiceDate(invoice.dateEmission)} → {formatInvoiceDate(invoice.dateEcheance)}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Désignation</th>
                  <th className="px-3 py-2.5 text-right">Qté</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lignes.map((l, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2.5 text-slate-800">{l.designation}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600">{l.quantite ?? 1}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                      {formatAmount(l.totalLigne ?? invoice.montant, devise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-sm font-medium text-slate-500">Total TTC</span>
            <span className="text-xl font-bold text-slate-900">
              {invoice.devise ? formatAmount(invoice.montant, invoice.devise) : formatCdf(invoice.montant)}
            </span>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50/70 p-3.5 text-xs text-brand-900">
            <ShieldCheck className="h-5 w-5 shrink-0 text-brand-600" />
            <div className="min-w-0">
              <p className="font-semibold">Document légalisé &amp; authentifiable (QR Code inclus dans le PDF)</p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-brand-700">
                {invoice.signatureNumerique || "Signature générée automatiquement au téléchargement PDF"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={() => onPrintPdf(invoice)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            Imprimer PDF
          </button>
          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={() => onDownloadPdf(invoice)}
            className="inline-flex items-center gap-2 rounded-lg bg-platform-600 px-4 py-2 text-sm font-medium text-white hover:bg-platform-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {isDownloadingPdf ? "Génération..." : "Télécharger PDF officiel"}
          </button>
        </div>
      </div>
    </div>
  );
}
