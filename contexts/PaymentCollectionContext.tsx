import React, { createContext, useCallback, useContext } from "react";
import { logger } from "@/lib/logger";
import { getDB } from "@/lib/db";
import { useApp } from "./AppContext";

export interface CustomerPayment {
  id: string;
  customerId: string;
  amount: number;
  paymentMethod: string;
  note?: string;
  date: string;
  createdAt: string;
}

interface PaymentCollectionContextValue {
  recordPayment: (
    customerId: string,
    amount: number,
    paymentMethod: string,
    note?: string
  ) => Promise<CustomerPayment>;
  getCustomerPayments: (customerId: string) => Promise<CustomerPayment[]>;
  getPaymentsByDate: (startDate: string, endDate: string) => Promise<CustomerPayment[]>;
  getOutstandingBalance: (customerId: string) => Promise<number>;
  getTotalCollected: (startDate?: string, endDate?: string) => Promise<number>;
}

const PaymentCollectionContext = createContext<PaymentCollectionContextValue | null>(null);

export function usePaymentCollection() {
  const ctx = useContext(PaymentCollectionContext);
  if (!ctx) throw new Error("usePaymentCollection must be used within PaymentCollectionProvider");
  return ctx;
}

const genId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function PaymentCollectionProvider({ children }: { children: React.ReactNode }) {
  const { customers, updateCustomer } = useApp();

  const recordPayment = useCallback(
    async (
      customerId: string,
      amount: number,
      paymentMethod: string,
      note?: string
    ): Promise<CustomerPayment> => {
      try {
        const db = getDB();
        const id = genId();
        const now = new Date().toISOString();
        const date = new Date().toISOString().split("T")[0];

        // Validate customer exists
        const customer = customers.find((c) => c.id === customerId);
        if (!customer) {
          throw new Error("Customer not found");
        }

        // Record payment
        await db.runAsync(
          "INSERT INTO customer_payments (id, customerId, amount, paymentMethod, note, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [id, customerId, amount, paymentMethod, note || null, date, now]
        );

        // Update customer balance (reduce outstanding balance)
        const newBalance = Math.max(0, customer.balance - amount);
        await updateCustomer(customerId, { balance: newBalance });

        logger.info(`Payment recorded: ${customerId} - ₹${amount}`);

        return {
          id,
          customerId,
          amount,
          paymentMethod,
          note,
          date,
          createdAt: now,
        };
      } catch (e) {
        logger.error("recordPayment failed", e);
        throw e;
      }
    },
    [customers, updateCustomer]
  );

  const getCustomerPayments = useCallback(
    async (customerId: string): Promise<CustomerPayment[]> => {
      try {
        const db = getDB();
        const result = await db.getAllAsync<CustomerPayment>(
          "SELECT * FROM customer_payments WHERE customerId = ? ORDER BY date DESC, createdAt DESC",
          [customerId]
        );
        return result;
      } catch (e) {
        logger.error("getCustomerPayments failed", e);
        return [];
      }
    },
    []
  );

  const getPaymentsByDate = useCallback(
    async (startDate: string, endDate: string): Promise<CustomerPayment[]> => {
      try {
        const db = getDB();
        const result = await db.getAllAsync<CustomerPayment>(
          "SELECT * FROM customer_payments WHERE date >= ? AND date <= ? ORDER BY date DESC, createdAt DESC",
          [startDate, endDate]
        );
        return result;
      } catch (e) {
        logger.error("getPaymentsByDate failed", e);
        return [];
      }
    },
    []
  );

  const getOutstandingBalance = useCallback(
    async (customerId: string): Promise<number> => {
      try {
        const customer = customers.find((c) => c.id === customerId);
        return customer?.balance || 0;
      } catch (e) {
        logger.error("getOutstandingBalance failed", e);
        return 0;
      }
    },
    [customers]
  );

  const getTotalCollected = useCallback(
    async (startDate?: string, endDate?: string): Promise<number> => {
      try {
        const db = getDB();
        let query = "SELECT SUM(amount) as total FROM customer_payments";
        const params: any[] = [];

        if (startDate && endDate) {
          query += " WHERE date >= ? AND date <= ?";
          params.push(startDate, endDate);
        }

        const result = await db.getFirstAsync<{ total: number }>(query, params);
        return result?.total || 0;
      } catch (e) {
        logger.error("getTotalCollected failed", e);
        return 0;
      }
    },
    []
  );

  return (
    <PaymentCollectionContext.Provider
      value={{
        recordPayment,
        getCustomerPayments,
        getPaymentsByDate,
        getOutstandingBalance,
        getTotalCollected,
      }}
    >
      {children}
    </PaymentCollectionContext.Provider>
  );
}
