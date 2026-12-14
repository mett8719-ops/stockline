import { Printer } from "lucide-react";
import Button from "@/components/ui/Button.jsx";
import Modal from "@/components/ui/Modal.jsx";
import { formatDateTime } from "@/core/utils/formatDate.js";
import { formatMoney } from "@/core/utils/formatMoney.js";
import { paymentMethodLabels } from "@/core/utils/labels.js";
import "./receipt-print.css";

function Row({ label, value, strong = false }) {
  return (
    <div className={`flex justify-between gap-2 ${strong ? "font-bold" : ""}`}>
      <span>{label}</span>
      <span className="text-right tabular-nums">{value}</span>
    </div>
  );
}

/**
 * Ticket de caisse au format 80 mm (impression thermique).
 * `change` n'est connu qu'à l'encaissement ; pour une réimpression on se
 * rabat sur `monnaieRendue` renvoyé par le serveur.
 */
export default function ReceiptModal({ sale, change, onClose }) {
  if (!sale) return null;

  const lines = Array.isArray(sale.lignes) ? sale.lignes : [];
  const payments = Array.isArray(sale.paiements) ? sale.paiements : [];
  const changeAmount = Number(change ?? sale.monnaieRendue ?? 0);
  const credit = Number(sale.montantCredit ?? 0);

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="sm"
      title="Vente enregistrée"
      description={sale.reference}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Fermer
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Imprimer le ticket
          </Button>
        </>
      }
    >
      <div
        className="receipt-print-area mx-auto rounded-lg border border-dashed border-slate-300 bg-white p-3 font-mono text-xs leading-5 text-slate-900"
        aria-label="Ticket de caisse"
      >
        <p className="text-center text-sm font-bold">STOCKLINE</p>
        <p className="text-center">Ticket de caisse</p>
        <p className="text-center">{sale.reference}</p>
        <p className="text-center">{formatDateTime(sale.date)}</p>
        {sale.caissierNom && <p className="text-center">Caissier : {sale.caissierNom}</p>}
        {sale.clientNom && <p className="text-center">Client : {sale.clientNom}</p>}

        <hr className="my-2 border-dashed border-slate-400" />

        <ul className="space-y-1">
          {lines.map((line, index) => (
            <li key={`${line.produitId ?? line.produitNom}-${index}`}>
              <p className="break-words">{line.produitNom}</p>
              <Row
                label={`${line.quantite} x ${formatMoney(line.prixUnitaire ?? 0)}`}
                value={formatMoney(line.totalLigne ?? 0)}
              />
            </li>
          ))}
        </ul>

        <hr className="my-2 border-dashed border-slate-400" />

        <Row label="TOTAL" value={formatMoney(sale.montantTotal ?? 0)} strong />
        {payments.map((payment, index) => (
          <Row
            key={`${payment.mode}-${index}`}
            label={paymentMethodLabels[payment.mode] ?? payment.mode}
            value={formatMoney(payment.montant ?? 0)}
          />
        ))}
        {changeAmount > 0 && <Row label="Monnaie rendue" value={formatMoney(changeAmount)} />}
        {credit > 0 && <Row label="Reste à crédit" value={formatMoney(credit)} strong />}

        <hr className="my-2 border-dashed border-slate-400" />
        <p className="text-center">Merci pour votre achat !</p>
      </div>
    </Modal>
  );
}
