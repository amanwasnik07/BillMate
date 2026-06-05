/**
 * invoicePDF.ts
 * Generates a professional PDF invoice and shares it.
 * Uses expo-print (HTML → PDF) + qrcode (SVG QR for UPI).
 * No native dependencies — works in EAS builds and bare RN.
 */

import * as FileSystem from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import QRCode from "qrcode";

import type { Invoice, Settings } from "@/contexts/AppContext";

/* ─── helpers ─────────────────────────────────────────────────── */

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatRs(n: number) {
  return "&#8377;" + n.toFixed(2);
}

/* ─── HTML builder ────────────────────────────────────────────── */

async function buildInvoiceHTML(
  invoice: Invoice,
  settings: Settings
): Promise<string> {
  // UPI QR — SVG string (no canvas needed)
  let qrBlock = "";
  if (settings.upiId && invoice.paymentMethod !== "Credit") {
    const upiUri = [
      "upi://pay",
      `?pa=${encodeURIComponent(settings.upiId)}`,
      `&pn=${encodeURIComponent(settings.paymentName || settings.shopName)}`,
      `&am=${invoice.total.toFixed(2)}`,
      "&cu=INR",
      `&tn=${encodeURIComponent("Inv " + invoice.invoiceNumber)}`,
    ].join("");

    const qrSvg = await QRCode.toString(upiUri, {
      type: "svg",
      width: 120,
      margin: 1,
    });

    qrBlock = `
      <div class="qr-wrap">
        <p class="qr-label">Scan to Pay via UPI</p>
        ${qrSvg}
        <p class="qr-sub">${settings.upiId}</p>
      </div>`;
  }

  const itemRows = invoice.items
    .map(
      (item) => `
      <tr>
        <td>${item.name}${item.variant ? ` <span class="variant">(${item.variant})</span>` : ""}</td>
        <td class="center">${item.qty}&nbsp;${item.unit}</td>
        <td class="right">${formatRs(item.price)}</td>
        <td class="right bold">${formatRs(item.price * item.qty)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 13px;
         color: #1a1a1a; padding: 28px; background: #fff; }

  /* ── Header ── */
  .header { text-align: center; padding-bottom: 16px;
            border-bottom: 2.5px solid #5046E5; margin-bottom: 16px; }
  .shop-name { font-size: 22px; font-weight: 800; color: #5046E5; }
  .shop-sub  { color: #555; font-size: 12px; margin-top: 3px; line-height: 1.6; }

  /* ── Meta row ── */
  .meta { display: flex; justify-content: space-between;
          background: #F8FAFC; border-radius: 8px;
          padding: 10px 14px; margin-bottom: 18px; }
  .meta-col { line-height: 1.8; font-size: 12.5px; }
  .meta-col strong { font-size: 13px; }
  .badge { display: inline-block; background: #EEF2FF; color: #5046E5;
           padding: 2px 10px; border-radius: 20px; font-size: 11px;
           font-weight: 700; margin-top: 4px; }

  /* ── Items table ── */
  table  { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  th     { background: #5046E5; color: #fff; padding: 8px 10px;
           font-size: 12px; text-align: left; }
  td     { padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 12.5px; }
  tr:nth-child(even) td { background: #F8FAFC; }
  .variant { color: #888; font-size: 11px; }
  .center  { text-align: center; }
  .right   { text-align: right; }
  .bold    { font-weight: 700; }

  /* ── Totals ── */
  .totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 24px; }
  .totals { width: 220px; }
  .t-row  { display: flex; justify-content: space-between;
            padding: 4px 0; font-size: 13px; }
  .t-row.disc  { color: #10B981; }
  .t-row.final { border-top: 2px solid #5046E5; margin-top: 6px;
                 padding-top: 8px; font-weight: 800; font-size: 16px; color: #5046E5; }

  /* ── QR ── */
  .qr-wrap { text-align: center; border-top: 1px dashed #ccc;
             padding-top: 18px; margin-top: 4px; }
  .qr-label { font-weight: 700; font-size: 13px; margin-bottom: 8px; }
  .qr-sub   { color: #666; font-size: 12px; margin-top: 4px; }
  .qr-wrap svg { display: inline-block; }

  /* ── Footer ── */
  .footer { text-align: center; margin-top: 22px; font-size: 11px; color: #aaa; }
</style>
</head>
<body>

  <div class="header">
    <div class="shop-name">${settings.shopName}</div>
    <div class="shop-sub">
      ${settings.address ? settings.address + "<br/>" : ""}
      ${settings.phone ? "&#128222; " + settings.phone + "<br/>" : ""}
      ${settings.gstEnabled && settings.gstin ? "GSTIN: " + settings.gstin : ""}
    </div>
  </div>

  <div class="meta">
    <div class="meta-col">
      <strong>Invoice #:</strong> ${invoice.invoiceNumber}<br/>
      <strong>Date:</strong> ${formatDate(invoice.date)}
    </div>
    <div class="meta-col" style="text-align:right">
      <strong>${invoice.customerName || "Walk-in Customer"}</strong><br/>
      <span class="badge">${invoice.paymentMethod}</span>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th class="center">Qty</th>
        <th class="right">Rate</th>
        <th class="right">Amount</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>

  <div class="totals-wrap">
    <div class="totals">
      <div class="t-row"><span>Subtotal</span><span>${formatRs(invoice.subtotal)}</span></div>
      ${invoice.discount > 0 ? `<div class="t-row disc"><span>Discount</span><span>-${formatRs(invoice.discount)}</span></div>` : ""}
      ${invoice.tax > 0 ? `<div class="t-row"><span>GST (18%)</span><span>${formatRs(invoice.tax)}</span></div>` : ""}
      <div class="t-row final"><span>Total</span><span>${formatRs(invoice.total)}</span></div>
    </div>
  </div>

  ${qrBlock}

  <div class="footer">Thank you for shopping at ${settings.shopName} &bull; Powered by BillMate</div>

</body>
</html>`;
}

/* ─── Public API ──────────────────────────────────────────────── */

/**
 * Save invoice as PDF and return the local file URI.
 */
export async function saveInvoicePDF(
  invoice: Invoice,
  settings: Settings
): Promise<string> {
  const html = await buildInvoiceHTML(invoice, settings);
  const { uri } = await Print.printToFileAsync({ html, base64: false });

  // Rename to a friendly filename
  const dest =
    FileSystem.documentDirectory +
    `BillMate_${invoice.invoiceNumber.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
  await FileSystem.moveAsync({ from: uri, to: dest });
  return dest;
}

/**
 * Save PDF then open the OS share sheet.
 */
export async function shareInvoicePDF(
  invoice: Invoice,
  settings: Settings
): Promise<void> {
  const uri = await saveInvoicePDF(invoice, settings);
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error("Sharing is not available on this device.");
  }
  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    dialogTitle: `Invoice ${invoice.invoiceNumber}`,
    UTI: "com.adobe.pdf",
  });
}

/**
 * Open the system print dialog (WiFi/USB printers).
 */
export async function printInvoiceDialog(
  invoice: Invoice,
  settings: Settings
): Promise<void> {
  const html = await buildInvoiceHTML(invoice, settings);
  await Print.printAsync({ html });
}
