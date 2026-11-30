import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Smartphone, XCircle } from "lucide-react";
import Modal from "@/components/ui/Modal.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { usePaymentStatusPolling, usePaySubscription } from "../hooks.js";
import {
  MOBILE_OPERATORS,
  formatSubscriptionAmount,
  paySubscriptionSchema,
} from "../schemas.js";

export default function PaySubscriptionModal({
  isOpen,
  invoice,
  onClose,
  onPaymentSuccess,
}) {
  const [operateur, setOperateur] = useState("mtn");
  const [telephone, setTelephone] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentId, setPaymentId] = useState(null);
  const [immediateStatus, setImmediateStatus] = useState(null);
  const notifiedSuccessRef = useRef(false);

  const payMutation = usePaySubscription();
  const pollingQuery = usePaymentStatusPolling(paymentId, {
    enabled: Boolean(isOpen && paymentId && immediateStatus !== "SUCCESS"),
  });

  const liveStatus =
    immediateStatus === "SUCCESS"
      ? "SUCCESS"
      : pollingQuery.data?.statut || (paymentId ? "PENDING" : null);

  useEffect(() => {
    if (liveStatus === "SUCCESS" && !notifiedSuccessRef.current) {
      notifiedSuccessRef.current = true;
      onPaymentSuccess?.();
    }
  }, [liveStatus, onPaymentSuccess]);

  if (!isOpen || !invoice) return null;

  const invoiceId = invoice._id || invoice.id;
  const amountLabel = formatSubscriptionAmount(invoice.montant, invoice.devise);

  function handleResetAndClose() {
    if (payMutation.isPending) return;
    setPaymentId(null);
    setImmediateStatus(null);
    setErrorMessage("");
    notifiedSuccessRef.current = false;
    onClose?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const parsed = paySubscriptionSchema.safeParse({
      invoiceId,
      operateur,
      telephone,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ||
          "Vérifiez votre numéro Mobile Money.",
      );
      return;
    }

    setErrorMessage("");
    notifiedSuccessRef.current = false;

    try {
      const result = await payMutation.mutateAsync(parsed.data);
      setPaymentId(result?.paymentId || null);
      setImmediateStatus(result?.statut || "PENDING");
    } catch (error) {
      setErrorMessage(parseApiError(error).message);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleResetAndClose}
      showCloseButton={false}
      size="sm"
    >
      {liveStatus === "SUCCESS" ? (
        <div className="space-y-4 py-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 aria-hidden="true" className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Paiement confirmé
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Votre facture{" "}
              <span className="font-semibold">{invoice.numero}</span> ({amountLabel})
              a été réglée. Votre abonnement est actif.
            </p>
          </div>
          <button
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            onClick={handleResetAndClose}
            type="button"
          >
            Terminer
          </button>
        </div>
      ) : liveStatus === "FAILED" ? (
        <div className="space-y-4 py-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <XCircle aria-hidden="true" className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Paiement non validé
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              La transaction a été refusée ou a expiré. Vous pouvez réessayer.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={handleResetAndClose}
              type="button"
            >
              Fermer
            </button>
            <button
              className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              onClick={() => {
                setPaymentId(null);
                setImmediateStatus(null);
              }}
              type="button"
            >
              Réessayer
            </button>
          </div>
        </div>
      ) : liveStatus === "PENDING" ? (
        <div className="space-y-4 py-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Validation sur votre téléphone
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Une demande de paiement de{" "}
              <span className="font-semibold">{amountLabel}</span> a été envoyée au{" "}
              <span className="font-mono font-medium">{telephone}</span>. Confirmez
              avec votre code PIN Mobile Money.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Vérification automatique en cours toutes les 5 secondes...
            </p>
          </div>
          <button
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={handleResetAndClose}
            type="button"
          >
            Fermer
          </button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Smartphone aria-hidden="true" className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-900">
                Régulariser par Mobile Money
              </h2>
              <p className="truncate text-sm text-slate-500">
                Facture {invoice.numero || "abonnement"} · {amountLabel}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Opérateur</p>
            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_OPERATORS.map((op) => {
                const isSelected = op.id === operateur;
                return (
                  <button
                    key={op.id}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      isSelected
                        ? "border-brand-600 bg-brand-50/70 text-brand-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                    disabled={payMutation.isPending}
                    onClick={() => setOperateur(op.id)}
                    type="button"
                  >
                    {op.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="subscription-phone"
            >
              Numéro Mobile Money
            </label>
            <input
              autoComplete="tel"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              disabled={payMutation.isPending}
              id="subscription-phone"
              onChange={(event) => {
                setTelephone(event.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder="Ex: +242 06 123 4567"
              type="tel"
              value={telephone}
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
              disabled={payMutation.isPending}
              onClick={handleResetAndClose}
              type="button"
            >
              Annuler
            </button>
            <button
              className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
              disabled={payMutation.isPending}
              type="submit"
            >
              {payMutation.isPending ? "Envoi..." : `Payer ${amountLabel}`}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
