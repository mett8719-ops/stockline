import { useState } from "react";
import { Ban } from "lucide-react";
import Modal from "@/components/ui/Modal.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { banShopSchema } from "../schemas.js";

export default function BanShopModal({
  isOpen,
  shop,
  isPending,
  onClose,
  onConfirm,
}) {
  const [motif, setMotif] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen || !shop) return null;

  const validation = banShopSchema.safeParse({ motif, confirmation });
  const canSubmit = validation.success && !isPending;

  async function handleSubmit(event) {
    event.preventDefault();
    const parsed = banShopSchema.safeParse({ motif, confirmation });
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ||
          "Veuillez renseigner le motif et taper BANNIR.",
      );
      return;
    }

    setErrorMessage("");
    try {
      await onConfirm({ motif: parsed.data.motif });
      setMotif("");
      setConfirmation("");
    } catch (error) {
      setErrorMessage(parseApiError(error).message);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={isPending ? undefined : onClose}
      showCloseButton={false}
      size="sm"
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <Ban aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-rose-600">
              Bannir la boutique
            </h2>
            <p className="truncate text-sm text-rose-800/80">{shop.nom}</p>
          </div>
        </div>

        <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm leading-relaxed text-rose-700">
          <span className="font-semibold">Action irréversible.</span> Les
          utilisateurs de cette boutique verront un message de bannissement
          mentionnant le motif. Ils ne pourront plus accéder au système.
        </div>

        <div className="space-y-1.5">
          <label
            className="block text-sm font-medium text-slate-700"
            htmlFor="ban-shop-reason"
          >
            Motif du bannissement <span className="text-rose-600">*</span>
          </label>
          <textarea
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            disabled={isPending}
            id="ban-shop-reason"
            onChange={(event) => {
              setMotif(event.target.value);
              if (errorMessage) setErrorMessage("");
            }}
            placeholder="Ex: Non-respect des conditions d'utilisation, fraude détectée, contenu illégal..."
            rows={3}
            value={motif}
          />
        </div>

        <div className="space-y-1.5">
          <label
            className="block text-sm font-medium text-slate-700"
            htmlFor="ban-shop-confirmation"
          >
            Confirmez en tapant{" "}
            <span className="font-bold text-rose-600">BANNIR</span>
          </label>
          <input
            autoComplete="off"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            disabled={isPending}
            id="ban-shop-confirmation"
            onChange={(event) => {
              setConfirmation(event.target.value);
              if (errorMessage) setErrorMessage("");
            }}
            placeholder="BANNIR"
            type="text"
            value={confirmation}
          />
        </div>

        {errorMessage && (
          <p
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            role="alert"
          >
            {errorMessage}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            Annuler
          </button>
          <button
            className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            disabled={!canSubmit}
            type="submit"
          >
            {isPending ? "Bannissement..." : "Confirmer le bannissement"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
