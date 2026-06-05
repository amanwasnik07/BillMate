import React, { createContext, useCallback, useContext } from "react";
import { logger } from "@/lib/logger";
import { getDB } from "@/lib/db";

export interface DayCloseSummary {
  date: string;
  totalBills: number;
  totalAmount: number;
  totalDiscount: number;
  totalTax: number;
  paymentBreakdown: {
    [key: string]: number;
  };
  expenses: number;
  netCash: number;
  creditSales: number;
  cashCollected: number;
  outstandingBalance: number;
}

interface DayCloseContextValue {
  getDaySummary: (date: string) => Promise<DayCloseSummary>;
  getDateRangeSummary: (startDate: string, endDate: string) => Promise<DayCloseSummary>;
  saveDayClose: (summary: DayCloseSummary) => Promise<void>;
  getDayCloseHistory: (limit?: number) => Promise<DayCloseSummary[]>;
}

const DayCloseContext = createContext<DayCloseContextValue | null>(null);

export function useDayClose() {
  const ctx = useContext(DayCloseContext);
  if (!ctx) throw new Error("useDayClose must be used within DayCloseProvider");
  return ctx;
}

export function DayCloseProvider({ children }: { children: React.ReactNode }) {
  const getDaySummary = useCallback(async (date: string): Promise<DayCloseSummary> => {
    try {
      const db = getDB();

      // Get all invoices for the day
      const invoices = await db.getAllAsync<any>(
        "SELECT * FROM invoices WHERE date = ? AND status != 'cancelled'",
        [date]
      );

      // Get all expenses for the day
      const expenses = await db.getAllAsync<any>(
        "SELECT * FROM expenses WHERE date = ?",
        [date]
      );

      // Get all payments for the day
      const payments = await db.getAllAsync<any>(
        "SELECT * FROM customer_payments WHERE date = ?",
        [date]
      );

      // Calculate totals
      let totalBills = 0;
      let totalAmount = 0;
      let totalDiscount = 0;
      let totalTax = 0;
      let creditSales = 0;
      const paymentBreakdown: { [key: string]: number } = {};

      for (const inv of invoices) {
        totalBills += 1;
        totalAmount += inv.total;
        totalDiscount += inv.discount;
        totalTax += inv.tax;

        // Track payment methods
        const method = inv.paymentMethod || "Cash";
        paymentBreakdown[method] = (paymentBreakdown[method] || 0) + inv.total;

        // Track credit sales
        if (inv.customerId) {
          creditSales += inv.total;
        }
      }

      // Calculate expenses
      let totalExpenses = 0;
      for (const exp of expenses) {
        totalExpenses += exp.amount;
      }

      // Calculate cash collected
      let cashCollected = 0;
      for (const payment of payments) {
        cashCollected += payment.amount;
      }

      // Get outstanding balance
      const customersResult = await db.getAllAsync<any>(
        "SELECT SUM(balance) as total FROM customers"
      );
      const outstandingBalance = customersResult[0]?.total || 0;

      // Calculate net cash
      const cashSales = (paymentBreakdown["Cash"] || 0);
      const netCash = cashSales + cashCollected - totalExpenses;

      return {
        date,
        totalBills,
        totalAmount,
        totalDiscount,
        totalTax,
        paymentBreakdown,
        expenses: totalExpenses,
        netCash,
        creditSales,
        cashCollected,
        outstandingBalance,
      };
    } catch (e) {
      logger.error("getDaySummary failed", e);
      throw e;
    }
  }, []);

  const getDateRangeSummary = useCallback(
    async (startDate: string, endDate: string): Promise<DayCloseSummary> => {
      try {
        const db = getDB();

        // Get all invoices in date range
        const invoices = await db.getAllAsync<any>(
          "SELECT * FROM invoices WHERE date >= ? AND date <= ? AND status != 'cancelled'",
          [startDate, endDate]
        );

        // Get all expenses in date range
        const expenses = await db.getAllAsync<any>(
          "SELECT * FROM expenses WHERE date >= ? AND date <= ?",
          [startDate, endDate]
        );

        // Get all payments in date range
        const payments = await db.getAllAsync<any>(
          "SELECT * FROM customer_payments WHERE date >= ? AND date <= ?",
          [startDate, endDate]
        );

        // Calculate totals
        let totalBills = 0;
        let totalAmount = 0;
        let totalDiscount = 0;
        let totalTax = 0;
        let creditSales = 0;
        const paymentBreakdown: { [key: string]: number } = {};

        for (const inv of invoices) {
          totalBills += 1;
          totalAmount += inv.total;
          totalDiscount += inv.discount;
          totalTax += inv.tax;

          const method = inv.paymentMethod || "Cash";
          paymentBreakdown[method] = (paymentBreakdown[method] || 0) + inv.total;

          if (inv.customerId) {
            creditSales += inv.total;
          }
        }

        // Calculate expenses
        let totalExpenses = 0;
        for (const exp of expenses) {
          totalExpenses += exp.amount;
        }

        // Calculate cash collected
        let cashCollected = 0;
        for (const payment of payments) {
          cashCollected += payment.amount;
        }

        // Get outstanding balance
        const customersResult = await db.getAllAsync<any>(
          "SELECT SUM(balance) as total FROM customers"
        );
        const outstandingBalance = customersResult[0]?.total || 0;

        // Calculate net cash
        const cashSales = paymentBreakdown["Cash"] || 0;
        const netCash = cashSales + cashCollected - totalExpenses;

        return {
          date: `${startDate} to ${endDate}`,
          totalBills,
          totalAmount,
          totalDiscount,
          totalTax,
          paymentBreakdown,
          expenses: totalExpenses,
          netCash,
          creditSales,
          cashCollected,
          outstandingBalance,
        };
      } catch (e) {
        logger.error("getDateRangeSummary failed", e);
        throw e;
      }
    },
    []
  );

  const saveDayClose = useCallback(async (summary: DayCloseSummary) => {
    try {
      const db = getDB();
      const id = `dayclose_${summary.date}`;

      await db.runAsync(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)",
        [id, JSON.stringify(summary)]
      );

      logger.info(`Day close saved for ${summary.date}`);
    } catch (e) {
      logger.error("saveDayClose failed", e);
      throw e;
    }
  }, []);

  const getDayCloseHistory = useCallback(async (limit: number = 30) => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<any>(
        "SELECT value FROM app_settings WHERE key LIKE 'dayclose_%' ORDER BY key DESC LIMIT ?",
        [limit]
      );

      return result.map((r) => JSON.parse(r.value));
    } catch (e) {
      logger.error("getDayCloseHistory failed", e);
      return [];
    }
  }, []);

  return (
    <DayCloseContext.Provider
      value={{
        getDaySummary,
        getDateRangeSummary,
        saveDayClose,
        getDayCloseHistory,
      }}
    >
      {children}
    </DayCloseContext.Provider>
  );
}
