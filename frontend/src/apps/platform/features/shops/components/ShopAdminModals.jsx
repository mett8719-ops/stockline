import { useState } from "react";
import { Upload, X } from "lucide-react";
import Papa from "papaparse";
import { parseApiError } from "@/core/api/errors.js";

const fieldClass =
  "mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-platform-500 focus:ring-2 focus:ring-platform-100";

export function CreateShopModal({ plans = [], isSubmitting, onClose, onSubmit }) {
  const [form, setForm] = useState({
    nom: "",
    typeActivite: "boutique_detail",
    ville: "Brazzaville",
    pays: "Congo",
    devise: "XAF",
    tauxTva: "0",
    planId: plans[0]?._id || plans[0]?.id || "",
    cycleFacturation: "monthly",
    proprietaireNom: "",
    proprietaireEmail: "",
    proprietaireTelephone: "",
    motDePasse: "Boutique2026!",
  });
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await onSubmit({
        ...form,
        tauxTva: Number(form.tauxTva || 0),
        planId: form.planId || undefined,
      });
    } catch (err) {
      setError(parseApiError(err).message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Créer une boutique</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-600">Nom de la boutique *</label>
              <input
                required
                className={fieldClass}
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                placeholder="Ex: Superette du Centre"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Type d&apos;activité</label>
              <select
                className={fieldClass}
                value={form.typeActivite}
                onChange={(e) => setForm({ ...form, typeActivite: e.target.value })}
              >
                <option value="boutique_detail">Boutique détail</option>
                <option value="depot_grossiste">Dépôt / Grossiste</option>
                <option value="supermarche">Supermarché</option>
                <option value="pharmacie">Pharmacie</option>
                <option value="quincaillerie">Quincaillerie</option>
                <option value="autre">Autre</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Ville *</label>
              <input
                required
                className={fieldClass}
                value={form.ville}
                onChange={(e) => setForm({ ...form, ville: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Devise / TVA (%)</label>
              <div className="mt-1 flex gap-2">
                <select
                  className="h-10 w-28 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900"
                  value={form.devise}
                  onChange={(e) => setForm({ ...form, devise: e.target.value })}
                >
                  <option value="XAF">XAF</option>
                  <option value="CDF">CDF</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                </select>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  value={form.tauxTva}
                  onChange={(e) => setForm({ ...form, tauxTva: e.target.value })}
                  placeholder="TVA %"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Plan tarifaire</label>
              <select
                className={fieldClass}
                value={form.planId}
                onChange={(e) => setForm({ ...form, planId: e.target.value })}
              >
                {plans.map((p) => (
                  <option key={p._id || p.id} value={p._id || p.id}>
                    {p.nom} ({Number(p.prix || 0).toLocaleString("fr-FR")} XAF)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Cycle</label>
              <select
                className={fieldClass}
                value={form.cycleFacturation}
                onChange={(e) => setForm({ ...form, cycleFacturation: e.target.value })}
              >
                <option value="monthly">Mensuel</option>
                <option value="yearly">Annuel</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Compte Gérant (Admin boutique)
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-slate-600">Nom complet *</label>
                <input
                  required
                  className={fieldClass}
                  value={form.proprietaireNom}
                  onChange={(e) => setForm({ ...form, proprietaireNom: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Email de connexion *</label>
                <input
                  required
                  type="email"
                  className={fieldClass}
                  value={form.proprietaireEmail}
                  onChange={(e) => setForm({ ...form, proprietaireEmail: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Téléphone</label>
                <input
                  className={fieldClass}
                  value={form.proprietaireTelephone}
                  onChange={(e) => setForm({ ...form, proprietaireTelephone: e.target.value })}
                  placeholder="+24206..."
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Mot de passe initial</label>
                <input
                  required
                  minLength={8}
                  className={fieldClass}
                  value={form.motDePasse}
                  onChange={(e) => setForm({ ...form, motDePasse: e.target.value })}
                />
              </div>
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-platform-600 px-4 py-2 text-sm font-semibold text-white hover:bg-platform-700 disabled:opacity-50"
            >
              {isSubmitting ? "Création..." : "Créer la boutique"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditShopModal({ shop, isSubmitting, onClose, onSubmit }) {
  const [form, setForm] = useState({
    nom: shop?.nom || "",
    ville: shop?.ville || "",
    pays: shop?.pays || "Congo",
    devise: shop?.devise || "XAF",
    tauxTva: String(shop?.tauxTva ?? 0),
    telephone: shop?.telephone || "",
    email: shop?.email || "",
  });
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await onSubmit({
        id: shop.id || shop._id,
        ...form,
        tauxTva: Number(form.tauxTva || 0),
      });
    } catch (err) {
      setError(parseApiError(err).message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Personnaliser {shop?.nom}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Nom</label>
            <input
              required
              className={fieldClass}
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Ville</label>
              <input
                className={fieldClass}
                value={form.ville}
                onChange={(e) => setForm({ ...form, ville: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Devise</label>
              <select
                className={fieldClass}
                value={form.devise}
                onChange={(e) => setForm({ ...form, devise: e.target.value })}
              >
                <option value="XAF">XAF</option>
                <option value="CDF">CDF</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Taux TVA (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                className={fieldClass}
                value={form.tauxTva}
                onChange={(e) => setForm({ ...form, tauxTva: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Téléphone</label>
              <input
                className={fieldClass}
                value={form.telephone}
                onChange={(e) => setForm({ ...form, telephone: e.target.value })}
              />
            </div>
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-platform-600 px-4 py-2 text-sm font-semibold text-white hover:bg-platform-700"
            >
              {isSubmitting ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ImportShopsModal({ isSubmitting, onClose, onSubmit }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError("");

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      try {
        if (file.name.toLowerCase().endsWith(".json")) {
          const parsed = JSON.parse(content);
          const list = Array.isArray(parsed) ? parsed : parsed.shops || [];
          setRows(list.slice(0, 50));
        } else {
          const result = Papa.parse(content, { header: true, skipEmptyLines: true });
          setRows((result.data || []).slice(0, 50));
        }
      } catch {
        setError("Format invalide. Utilisez un fichier CSV ou JSON valide.");
        setRows([]);
      }
    };
    reader.readAsText(file);
  }

  async function handleConfirm() {
    if (rows.length === 0) return;
    setError("");
    try {
      await onSubmit(rows);
    } catch (err) {
      setError(parseApiError(err).message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Importer des boutiques (CSV / JSON)</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400">
            <X size={18} />
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Colonnes attendues : <code>nom, proprietaireEmail, proprietaireNom, ville, planNom, devise</code> (max 50 lignes).
        </p>

        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center hover:border-platform-400">
          <Upload className="h-7 w-7 text-platform-600" />
          <span className="mt-2 text-sm font-medium text-slate-700">
            {fileName || "Choisir un fichier .csv ou .json"}
          </span>
          <input type="file" accept=".csv,.json" onChange={handleFile} className="hidden" />
        </label>

        {rows.length > 0 && (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {rows.length} boutique(s) prête(s) à être importée(s).
          </p>
        )}
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">
            Annuler
          </button>
          <button
            type="button"
            disabled={rows.length === 0 || isSubmitting}
            onClick={handleConfirm}
            className="rounded-xl bg-platform-600 px-4 py-2 text-sm font-semibold text-white hover:bg-platform-700 disabled:opacity-50"
          >
            {isSubmitting ? "Importation..." : "Lancer l'import"}
          </button>
        </div>
      </div>
    </div>
  );
}
