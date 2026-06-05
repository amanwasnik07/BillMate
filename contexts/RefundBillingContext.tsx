import React, { createContext, useCallback, useContext } from "react";
import { logger } from "@/lib/logger";
import { getDB } from "@/lib/db";
import { useStockHistory } from "./StockHistoryContext";
import { useApp } from "./AppContext";

export interface RefundItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  gstRate: number;
}

interface RefundBillingContextValue {
  createRefund: (
    originalInvoiceId: string,
    items: RefundItem[],
    reason: string
  ) => Promise<string>;
  cancelBill: (invoiceId: string, reason: string) => Promise<void>;
  getRefundHistory: (invoiceId: string) => Promise<any[]>;
  calculateRefundAmount: (items: RefundItem[]) => Promise<number>;
}

const RefundBillingContext = createContext<RefundBillingContextValue | null>(null);

export function useRefundBilling() {
  const ctx = useContext(RefundBillingContext);
  if (!ctx) throw new Error("useRefundBilling must be used within RefundBillingProvider");
  return ctx;
}

const genId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function RefundBillingProvider({ children }: { children: React.ReactNode }) {
  const { recordRefund } = useStockHistory();
  const { updateCustomer, customers } = useApp();

  const createRefund = useCallback(
    async (
      originalInvoiceId: string,
      items: RefundItem[],
      reason: string
    ): Promise<string> => {
      try {
        const db = getDB();

        // Fetch original invoice
        const originalInvoice = await db.getFirstAsync(
          "SELECT * FROM invoices WHERE id = ?",
          [originalInvoiceId]
        );

        if (!originalInvoice) {
          throw new Error("Original invoice not found");
        }

        // Calculate refund amount
        let subtotal = 0;
        let totalTax = 0;

        for (const item of items) {
          const itemSubtotal = item.quantity * item.price;
          subtotal += itemSubtotal;
          totalTax += (itemSubtotal * item.gstRate) / 100;

          // Record refund in stock history
          await recordRefund(item.productId, item.quantity, originalInvoiceId);
        }

        const refundTotal = subtotal + totalTax;

        // Create refund invoice
        const refundId = genId();
        const refundInvoiceNumber = `REF-${Date.now()}`;
        const now = new Date().toISOString();
        const date = new Date().toISOString().split("T")[0];

        const refundItems = items.map((item) => ({
          cartId: genId(),
          productId: item.productId,
          name: item.name,
          unit: "unit",
          price: item.price,
          qty: item.quantity,
        }));

        await db.runAsync(
          "INSERT INTO invoices (id, invoiceNumber, customerId, customerName, items, subtotal, discount, discountType, tax, total, paymentMethod, status, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [
            refundId,
            refundInvoiceNumber,
            originalInvoice.customerId || null,
            originalInvoice.customerName || null,
            JSON.stringify(refundItems),
            subtotal,
            0,
            "fixed",
            totalTax,
            refundTotal,
            "REFUND",
            "refunded",
            date,
            now,
          ]
        );

        // Update customer balance if credit customer
        if (originalInvoice.customerId) {
          const customer = customers.find((c) => c.id === originalInvoice.customerId);
          if (customer) {
            const newBalance = customer.balance - refundTotal;
            await updateCustomer(originalInvoice.customerId, { balance: newBalance });
          }
        }

        logger.info(`Refund created: ${refundId} for invoice ${originalInvoiceId}`);
        return refundId;
      } catch (e) {
        logger.error("createRefund failed", e);
        throw e;
      }
    },
    [recordRefund, updateCustomer, customers]
  );

  const cancelBill = useCallback(async (invoiceId: string, reason: string) => {
    try {
      const db = getDB();

      // Fetch invoice
      const invoice = await db.getFirstAsync(
        "SELECT * FROM invoices WHERE id = ?",
        [invoiceId]
      );

      if (!invoice) {
        throw new Error("Invoice not found");
      }

      if (invoice.status === "cancelled") {
        throw new Error("Invoice is already cancelled");
      }

      // Update invoice status
      await db.runAsync(
        "UPDATE invoices SET status = ? WHERE id = ?",
        ["cancelled", invoiceId]
      );

      // Reverse stock for all items
      const items = JSON.parse(invoice.items);
      for (const item of items) {
        await recordRefund(item.productId, item.qty, `Cancelled: ${reason}`);
      }

      // Reverse customer balance if applicable
      if (invoice.customerId) {
        const customer = customers.find((c) => c.id === invoice.customerId);
        if (customer) {
          const newBalance = customer.balance - invoice.total;
          await updateCustomer(invoice.customerId, { balance: newBalance });
        }
      }

      logger.info(`Bill cancelled: ${invoiceId}`);
    } catch (e) {
      logger.error("cancelBill failed", e);
      throw e;
    }
  }, [recordRefund, updateCustomer, customers]);

  const getRefundHistory = useCallback(async (invoiceId: string) => {
    try {
      const db = getDB();
      const result = await db.getAllAsync(
        "SELECT * FROM invoices WHERE status = 'refunded' AND id LIKE ? ORDER BY createdAt DESC",
        [`%${invoiceId}%`]
      );
      return result;
    } catch (e) {
      logger.error("getRefundHistory failed", e);
      return [];
    }
  }, []);

  const calculateRefundAmount = useCallback(async (items: RefundItem[]): Promise<number> => {
    try {
      let subtotal = 0;
      let totalTax = 0;

      for (const item of items) {
        const itemSubtotal = item.quantity * item.price;
        subtotal += itemSubtotal;
        totalTax += (itemSubtotal * item.gstRate) / 100;
      }

      return subtotal + totalTax;
    } catch (e) {
      logger.error("calculateRefundAmount failed", e);
      return 0;
    }
  }, []);

  return (
    <RefundBillingContext.Provider
      value={{
        createRefund,
        cancelBill,
        getRefundHistory,
        calculateRefundAmount,
      }}
    >
      {children}
    </RefundBillingContext.Provider>
  );
}
