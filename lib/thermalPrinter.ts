/**
 * thermalPrinter.ts
 * Bluetooth thermal printer integration via
 * react-native-thermal-receipt-printer-image-qr
 *
 * NOTE: This module only works in EAS-built APKs.
 *       It will gracefully fail in Expo Go / web.
 *
 * Supported printers: Any Android Bluetooth ESC/POS thermal printer
 * (EPSON, Xprinter, GOOJPRT, Rongta, etc.)
 */

import { Alert, Platform } from "react-native";

import type { Invoice, Settings } from "@/contexts/AppContext";

/* ─── Safe import (Expo Go fallback) ─────────────────────────── */

let ThermalPrinter: any = null;
let PrinterSDK: any = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("react-native-thermal-receipt-printer-image-qr");
  ThermalPrinter = mod.default ?? mod.ThermalPrinterModule ?? mod;
  PrinterSDK = mod;
} catch {
  // Not available — Expo Go or web env. EAS build will have it.
}

export interface BluetoothDevice {
  id: string;
  name: string;
  address: string;
}

/* ─── Device discovery ────────────────────────────────────────── */

export async function getBluetoothDevices(): Promise<BluetoothDevice[]> {
  if (!ThermalPrinter || Platform.OS !== "android") {
    Alert.alert(
      "Not Available",
      "Bluetooth printing is only available in the installed APK on Android."
    );
    return [];
  }
  try {
    const devices = await ThermalPrinter.getDeviceList();
    return (devices || []).map((d: any) => ({
      id: d.id ?? d.address,
      name: d.name ?? "Unknown Printer",
      address: d.address,
    }));
  } catch (e: any) {
    Alert.alert("Bluetooth Error", e?.message || "Could not scan for devices.");
    return [];
  }
}

/* ─── Connect ─────────────────────────────────────────────────── */

export async function connectPrinter(address: string): Promise<boolean> {
  if (!ThermalPrinter) return false;
  try {
    await ThermalPrinter.connectPrinter(address);
    return true;
  } catch (e: any) {
    Alert.alert("Connection Failed", e?.message || "Could not connect to printer.");
    return false;
  }
}

/* ─── Receipt builder ─────────────────────────────────────────── */

function buildESCReceipt(invoice: Invoice, settings: Settings): string[] {
  const lines: string[] = [];
  const hr = "--------------------------------";
  const pad = (s: string, len: number) => s.substring(0, len).padEnd(len);
  const padR = (s: string, len: number) => s.substring(0, len).padStart(len);

  // Shop header
  lines.push("[C]<b>" + settings.shopName + "</b>");
  if (settings.address) lines.push("[C]" + settings.address);
  if (settings.phone) lines.push("[C]" + settings.phone);
  if (settings.gstEnabled && settings.gstin)
    lines.push("[C]GSTIN: " + settings.gstin);

  lines.push("[C]" + hr);

  // Invoice meta
  lines.push("[L]Invoice: <b>" + invoice.invoiceNumber + "</b>");
  lines.push(
    "[L]Date: " +
      new Date(invoice.date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
  );
  if (invoice.customerName) lines.push("[L]Customer: " + invoice.customerName);
  lines.push("[L]Payment: " + invoice.paymentMethod);

  lines.push("[C]" + hr);

  // Column header
  lines.push("[L]" + pad("Item", 18) + padR("Qty", 5) + padR("Amt", 9));
  lines.push("[C]" + hr);

  // Items
  for (const item of invoice.items) {
    const name =
      item.name + (item.variant ? ` (${item.variant})` : "");
    const qty = `${item.qty}${item.unit}`;
    const amt = `${(item.price * item.qty).toFixed(0)}`;
    lines.push("[L]" + pad(name, 18) + padR(qty, 5) + padR(amt, 9));
  }

  lines.push("[C]" + hr);

  // Totals
  if (invoice.subtotal !== invoice.total) {
    lines.push(
      "[R]Subtotal: Rs " + invoice.subtotal.toFixed(2)
    );
  }
  if (invoice.discount > 0) {
    lines.push("[R]Discount: -Rs " + invoice.discount.toFixed(2));
  }
  if (invoice.tax > 0) {
    lines.push("[R]GST (18%): Rs " + invoice.tax.toFixed(2));
  }
  lines.push("[C]" + hr);
  lines.push("[R]<b>TOTAL: Rs " + invoice.total.toFixed(2) + "</b>");
  lines.push("[C]" + hr);

  // UPI info
  if (settings.upiId) {
    lines.push("[C]UPI: " + settings.upiId);
  }

  // Footer
  lines.push("[C]Thank you!");
  lines.push("[C]Visit again :)");
  lines.push("[C]");
  lines.push("[C]");
  lines.push("[C]");

  return lines;
}

/* ─── Print ───────────────────────────────────────────────────── */

export async function printInvoiceBluetooth(
  invoice: Invoice,
  settings: Settings,
  printerAddress: string
): Promise<boolean> {
  if (!ThermalPrinter || Platform.OS !== "android") {
    Alert.alert(
      "Not Available",
      "Bluetooth printing only works in the installed APK."
    );
    return false;
  }

  try {
    const connected = await connectPrinter(printerAddress);
    if (!connected) return false;

    const lines = buildESCReceipt(invoice, settings);

    for (const line of lines) {
      await ThermalPrinter.printText(line);
    }

    // UPI QR code on receipt (requires image-qr variant)
    if (settings.upiId && PrinterSDK?.printQRCode) {
      const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(settings.shopName)}&am=${invoice.total.toFixed(2)}&cu=INR`;
      await PrinterSDK.printQRCode(upiUri, 8, 1); // moduleSize=8, errorLevel=1
    }

    await ThermalPrinter.printText("[C]\n\n\n"); // paper feed
    return true;
  } catch (e: any) {
    Alert.alert("Print Error", e?.message || "Printing failed. Check printer connection.");
    return false;
  }
}

export const isThermalAvailable =
  ThermalPrinter !== null && Platform.OS === "android";
