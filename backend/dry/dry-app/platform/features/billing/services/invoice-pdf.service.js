const crypto = require("crypto");
const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");

const CERT_SECRET =
  process.env.STOCKLINE_CERT_SECRET ||
  process.env.JWT_SECRET ||
  "stockline-cert-fallback-secret";

function computeInvoiceSignature(invoice) {
  const payload = [
    invoice.numero,
    String(invoice.shopId?._id || invoice.shopId || ""),
    String(invoice.montant ?? 0),
    invoice.devise || "XAF",
  ].join("|");

  const digest = crypto
    .createHmac("sha256", CERT_SECRET)
    .update(payload)
    .digest("hex")
    .toUpperCase();

  return `SL-CERT-${digest.slice(0, 4)}-${digest.slice(4, 8)}-${digest.slice(8, 12)}`;
}

function buildVerificationPayload(invoice, signature) {
  return JSON.stringify({
    issuer: "Stockline Africa",
    numero: invoice.numero,
    signature,
    montant: invoice.montant,
    devise: invoice.devise || "XAF",
  });
}

function formatMoneyPdf(amount, devise = "XAF") {
  const n = Number(amount || 0);
  const formatted = Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${formatted} ${devise}`;
}

function formatDatePdf(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function drawStocklineLogo(doc, x, y, size = 36) {
  const s = size / 64;
  doc.save();
  doc.translate(x, y);
  doc.scale(s);

  // Tuile bleue officielle #2563EB
  doc.roundedRect(0, 0, 64, 64, 15).fill("#2563EB");

  // S blanc officiel
  doc
    .path("M36 17H23a7.5 7.5 0 0 0 0 15h18a7.5 7.5 0 0 1 0 15H17")
    .lineWidth(8)
    .lineCap("round")
    .strokeColor("#FFFFFF")
    .stroke();

  // Carton ambre #F59E0B
  doc.roundedRect(43, 12, 10, 10, 2.5).fill("#F59E0B");
  doc.restore();
}

async function generatePlatformInvoicePdfBuffer(invoice, shop) {
  const signature = invoice.signatureNumerique || computeInvoiceSignature(invoice);
  const qrPayload = buildVerificationPayload(invoice, signature);
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 140,
    margin: 1,
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });
  const qrBuffer = Buffer.from(qrDataUrl.split(",")[1], "base64");

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = doc.page.width - 96;

    // ── Bandeau supérieur officiel ──
    drawStocklineLogo(doc, 48, 44, 38);
    doc
      .fillColor("#0F172A")
      .font("Helvetica-Bold")
      .fontSize(18)
      .text("Stockline Africa", 96, 46);
    doc
      .fillColor("#64748B")
      .font("Helvetica")
      .fontSize(9.5)
      .text("Plateforme SaaS de gestion commerciale · Brazzaville, Congo", 96, 68);

    // Bloc numéro de facture à droite
    doc
      .fillColor("#6D28D9")
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(`FACTURE ${invoice.numero}`, 320, 46, { width: 227, align: "right" });

    const statusLabelMap = {
      paye: "PAYÉE",
      en_attente: "EN ATTENTE",
      en_retard: "EN RETARD",
      annule: "ANNULÉE",
    };
    doc
      .fillColor("#475569")
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(
        `Statut : ${statusLabelMap[invoice.statut] || invoice.statut}`,
        320,
        68,
        { width: 227, align: "right" },
      );

    doc
      .moveTo(48, 102)
      .lineTo(48 + pageWidth, 102)
      .lineWidth(1)
      .strokeColor("#E2E8F0")
      .stroke();

    // ── Destinataire & Dates ──
    doc
      .fillColor("#64748B")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("FACTURÉ À", 48, 120);
    doc
      .fillColor("#0F172A")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(shop?.nom || invoice.shopNom || "Boutique", 48, 134);
    doc
      .fillColor("#475569")
      .font("Helvetica")
      .fontSize(9.5)
      .text(
        [
          shop?.code ? `Code tenant : ${shop.code}` : null,
          shop?.ville ? `${shop.ville}${shop?.pays ? `, ${shop.pays}` : ""}` : null,
          shop?.email || null,
          shop?.rccm ? `RCCM : ${shop.rccm}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        48,
        151,
        { width: 260 },
      );

    doc
      .fillColor("#64748B")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("DATES & PÉRIODE", 330, 120, { width: 217, align: "right" });
    doc
      .fillColor("#0F172A")
      .font("Helvetica")
      .fontSize(9.5)
      .text(`Émise le : ${formatDatePdf(invoice.dateEmission)}`, 330, 136, {
        width: 217,
        align: "right",
      })
      .text(`Échéance : ${formatDatePdf(invoice.dateEcheance)}`, 330, 151, {
        width: 217,
        align: "right",
      })
      .text(`Période : ${invoice.periodeLibelle || "—"}`, 330, 166, {
        width: 217,
        align: "right",
      });

    // ── Tableau des lignes ──
    const tableTop = 212;
    doc.roundedRect(48, tableTop, pageWidth, 26, 6).fill("#F1F5F9");
    doc
      .fillColor("#475569")
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("DÉSIGNATION", 60, tableTop + 8)
      .text("QTÉ", 320, tableTop + 8, { width: 45, align: "right" })
      .text("P.U.", 375, tableTop + 8, { width: 75, align: "right" })
      .text("TOTAL", 455, tableTop + 8, { width: 80, align: "right" });

    const lignes =
      Array.isArray(invoice.lignes) && invoice.lignes.length > 0
        ? invoice.lignes
        : [
            {
              designation: `Abonnement Stockline — Plan ${invoice.planNom || "Standard"} (${invoice.periodeLibelle || "Mensuel"})`,
              quantite: 1,
              prixUnitaire: invoice.montant,
              totalLigne: invoice.montant,
            },
          ];

    let y = tableTop + 36;
    const devise = invoice.devise || "XAF";
    for (const ligne of lignes) {
      doc
        .fillColor("#0F172A")
        .font("Helvetica")
        .fontSize(9.5)
        .text(ligne.designation, 60, y, { width: 250 })
        .text(String(ligne.quantite || 1), 320, y, { width: 45, align: "right" })
        .text(formatMoneyPdf(ligne.prixUnitaire, devise), 375, y, {
          width: 75,
          align: "right",
        })
        .font("Helvetica-Bold")
        .text(formatMoneyPdf(ligne.totalLigne, devise), 455, y, {
          width: 80,
          align: "right",
        });

      y += 28;
      doc
        .moveTo(48, y - 6)
        .lineTo(48 + pageWidth, y - 6)
        .lineWidth(0.5)
        .strokeColor("#E2E8F0")
        .stroke();
    }

    // ── Totaux ──
    const sousTotal = invoice.sousTotalHt ?? invoice.montant;
    const tva = invoice.montantTva ?? 0;
    y += 14;
    doc
      .fillColor("#64748B")
      .font("Helvetica")
      .fontSize(9.5)
      .text("Sous-total HT :", 340, y, { width: 110, align: "right" })
      .fillColor("#0F172A")
      .text(formatMoneyPdf(sousTotal, devise), 455, y, { width: 80, align: "right" });

    if (tva > 0) {
      y += 18;
      doc
        .fillColor("#64748B")
        .text(`TVA (${invoice.tauxTva || 0}%) :`, 340, y, {
          width: 110,
          align: "right",
        })
        .fillColor("#0F172A")
        .text(formatMoneyPdf(tva, devise), 455, y, { width: 80, align: "right" });
    }

    y += 24;
    doc.roundedRect(330, y - 6, 217, 32, 6).fill("#EFF6FF");
    doc
      .fillColor("#1E3A8A")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("TOTAL TTC :", 340, y + 4, { width: 105, align: "right" })
      .text(formatMoneyPdf(invoice.montant, devise), 450, y + 4, {
        width: 85,
        align: "right",
      });

    if (invoice.notes) {
      y += 46;
      doc
        .fillColor("#64748B")
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text("NOTES & CONDITIONS", 48, y);
      doc
        .fillColor("#475569")
        .font("Helvetica")
        .fontSize(9)
        .text(invoice.notes, 48, y + 14, { width: pageWidth });
    }

    // ── Sceau d'authenticité & QR Code en bas de page ──
    const sealY = 665;
    doc
      .roundedRect(48, sealY, pageWidth, 102, 8)
      .lineWidth(1)
      .strokeColor("#CBD5E1")
      .stroke();

    doc.image(qrBuffer, 60, sealY + 11, { width: 80, height: 80 });

    doc
      .fillColor("#0F172A")
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("Document certifié & authentifiable Stockline Africa", 154, sealY + 16);
    doc
      .fillColor("#475569")
      .font("Helvetica")
      .fontSize(8.5)
      .text(
        "Scannez ce QR code ou saisissez le numéro et la signature numérique dans la console de vérification Stockline pour confirmer l'authenticité et l'intégrité de cette facture.",
        154,
        sealY + 33,
        { width: 375 },
      );
    doc
      .fillColor("#2563EB")
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(`Certificat : ${signature}`, 154, sealY + 72);

    doc.end();
  });
}

module.exports = {
  computeInvoiceSignature,
  generatePlatformInvoicePdfBuffer,
};
