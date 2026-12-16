import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { parseApiError } from "@/core/api/errors.js";
import { useUpsertFeatureFlag } from "../hooks.js";
import { featureFlagSchema } from "../schemas.js";

const fieldClassName =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-platform-500 focus:ring-2 focus:ring-platform-100";

function toSlugKey(value = "") {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export default function CreateFlagDialog({ onClose, onCreated }) {
  const dialogRef = useRef(null);
  const upsertMutation = useUpsertFeatureFlag();
  const [nom, setNom] = useState("");
  const [cle, setCle] = useState("");
  const [cleTouched, setCleTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [environnement, setEnvironnement] = useState("staging");
  const [strategie, setStrategie] = useState("global");
  const [actif, setActif] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function handleNameChange(value) {
    setNom(value);
    if (!cleTouched) {
      setCle(toSlugKey(value));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    const payload = {
      cle: cle.trim(),
      nom: nom.trim(),
      description: description.trim(),
      environnement,
      actif,
      strategie,
      plansCibles: [],
      boutiquesCibles: [],
      pourcentageDeploiement: strategie === "pourcentage" ? 10 : 0,
    };

    const parsed = featureFlagSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || "Vérifie les champs saisis.");
      return;
    }

    try {
      const created = await upsertMutation.mutateAsync(parsed.data);
      onCreated(`Feature flag « ${created.nom || payload.nom} » créé.`);
    } catch (error) {
      setErrorMessage(parseApiError(error).message);
    }
  }

  const isPending = upsertMutation.isPending;

  return (
    <dialog
      aria-labelledby="create-flag-title"
      aria-modal="true"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-slate-950/50"
      onCancel={(event) => {
        event.preventDefault();
        if (!isPending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isPending) onClose();
      }}
      ref={dialogRef}
    >
      <div className="flex min-h-full items-start justify-center px-3 py-5 sm:items-center sm:px-5">
        <section className="my-auto w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-modal">
          <header className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900" id="create-flag-title">
                Nouveau feature flag
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Définissez un interrupteur fonctionnel pilotable en temps réel.
              </p>
            </div>
            <button
              aria-label="Fermer la fenêtre"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              disabled={isPending}
              onClick={onClose}
              type="button"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </header>

          <form className="space-y-4 p-5" onSubmit={handleSubmit}>
            {errorMessage && (
              <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
                {errorMessage}
              </p>
            )}

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">
                Nom lisible *
              </span>
              <input
                className={fieldClassName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="ex. Export comptable OHADA"
                required
                value={nom}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">
                Clé technique * (minuscules et underscores)
              </span>
              <input
                className={`${fieldClassName} font-mono`}
                onChange={(e) => {
                  setCleTouched(true);
                  setCle(toSlugKey(e.target.value));
                }}
                placeholder="ex. export_comptable_ohada"
                required
                value={cle}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">
                Description
              </span>
              <textarea
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-platform-500 focus:ring-2 focus:ring-platform-100"
                onChange={(e) => setDescription(e.target.value)}
                placeholder="À quoi sert cette fonctionnalité..."
                rows={2}
                value={description}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-700">
                  Environnement
                </span>
                <select
                  className={fieldClassName}
                  onChange={(e) => setEnvironnement(e.target.value)}
                  value={environnement}
                >
                  <option value="production">Production</option>
                  <option value="staging">Staging</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-700">
                  Ciblage initial
                </span>
                <select
                  className={fieldClassName}
                  onChange={(e) => setStrategie(e.target.value)}
                  value={strategie}
                >
                  <option value="global">Tous les tenants (Global)</option>
                  <option value="plan">Par plan tarifaire</option>
                  <option value="beta">Boutiques bêta</option>
                  <option value="pourcentage">Pourcentage</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                checked={actif}
                className="h-4 w-4 rounded border-slate-300 accent-platform-600"
                onChange={(e) => setActif(e.target.checked)}
                type="checkbox"
              />
              <span>Activer immédiatement ce feature flag</span>
            </label>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
                disabled={isPending}
                onClick={onClose}
                type="button"
              >
                Annuler
              </button>
              <button
                className="h-10 rounded-lg bg-platform-600 px-4 text-sm font-semibold text-white hover:bg-platform-700 disabled:opacity-60"
                disabled={isPending}
                type="submit"
              >
                {isPending ? "Création…" : "Créer le flag"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </dialog>
  );
}
