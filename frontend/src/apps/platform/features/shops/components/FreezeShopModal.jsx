import { useState } from "react";
import { Snowflake } from "lucide-react";
import Modal from "@/components/ui/Modal.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { FREEZE_DURATIONS, SUPPORT_CONTACT_EMAIL } from "../schemas.js";

export default function FreezeShopModal({
  isOpen,
  shop,
  isPending,
  onClose,
  onConfirm,
}) {
  const [selectedKey, setSelectedKey] = useState("7d");
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen || !shop) return null;

  const selectedDuration =
    FREEZE_DURATIONS.find((d) => d.key === selectedKey) ?? FREEZE_DURATIONS[2];

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    try {
      await onConfirm({
        dureeHeures: selectedDuration.dureeHeures,
        motif: `Gel administratif (${selectedDuration.label})`,
      });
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
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Snowflake aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">
              Geler la boutique
            </h2>
            <p className="truncate text-sm text-slate-500">{shop.nom}</p>
          </div>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/80 p-4 text-sm leading-relaxed text-blue-700">
          <span className="font-semibold">Effet :</span> Quand les utilisateurs de
          cette boutique tentent de se connecter, ils verront un message les
          informant que la boutique est temporairement suspendue et leur demandant
          de contacter le support :{" "}
          <span className="font-semibold">{SUPPORT_CONTACT_EMAIL}</span>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-medium text-slate-700">Durée du gel</p>
          <div className="grid grid-cols-3 gap-2.5">
            {FREEZE_DURATIONS.map((duration) => {
              const isSelected = duration.key === selectedDuration.key;
              return (
                <button
                  key={duration.key}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/70 text-blue-700 shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                  disabled={isPending}
                  onClick={() => setSelectedKey(duration.key)}
                  type="button"
                >
                  {duration.label}
                </button>
              );
            })}
          </div>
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
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            disabled={isPending}
            type="submit"
          >
            <Snowflake aria-hidden="true" className="h-4 w-4" />
            {isPending ? "Application..." : `Geler — ${selectedDuration.label}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
