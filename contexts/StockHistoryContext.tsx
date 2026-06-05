import React, { createContext, useCallback, useContext, useState } from "react";
import { logger } from "@/lib/logger";
import { getDB } from "@/lib/db";

export interface StockHistoryEntry {
  id: string;
  productId: string;
  type: "IN" | "OUT" | "SALE" | "REFUND" | "ADJUSTMENT";
  quantity: number;
  note?: string;
  date: string;
  createdAt: string;
}

interface StockHistoryContextValue {
  recordStockIn: (productId: string, quantity: number, note?: string) => Promise<void>;
  recordStockOut: (productId: string, quantity: number, note?: string) => Promise<void>;
  recordSale: (productId: string, quantity: number, invoiceId: string) => Promise<void>;
  recordRefund: (productId: string, quantity: number, invoiceId: string) => Promise<void>;
  recordAdjustment: (productId: string, quantity: number, note?: string) => Promise<void>;
  getProductHistory: (productId: string) => Promise<StockHistoryEntry[]>;
  getHistoryByDate: (startDate: string, endDate: string) => Promise<StockHistoryEntry[]>;
}

const StockHistoryContext = createContext<StockHistoryContextValue | null>(null);

export function useStockHistory() {
  const ctx = useContext(StockHistoryContext);
  if (!ctx) throw new Error("useStockHistory must be used within StockHistoryProvider");
  return ctx;
}

const genId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function StockHistoryProvider({ children }: { children: React.ReactNode }) {
  const recordStockIn = useCallback(
    async (productId: string, quantity: number, note?: string) => {
      try {
        const db = getDB();
        const id = genId();
        const now = new Date().toISOString();
        const date = new Date().toISOString().split("T")[0];

        await db.runAsync(
          "INSERT INTO stock_history (id, productId, type, quantity, note, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [id, productId, "IN", quantity, note || null, date, now]
        );

        // Update product stock
        await db.runAsync(
          "UPDATE products SET stock = stock + ? WHERE id = ?",
          [quantity, productId]
        );

        logger.info(`Stock IN recorded: ${productId} +${quantity}`);
      } catch (e) {
        logger.error("recordStockIn failed", e);
        throw e;
      }
    },
    []
  );

  const recordStockOut = useCallback(
    async (productId: string, quantity: number, note?: string) => {
      try {
        const db = getDB();
        const id = genId();
        const now = new Date().toISOString();
        const date = new Date().toISOString().split("T")[0];

        await db.runAsync(
          "INSERT INTO stock_history (id, productId, type, quantity, note, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [id, productId, "OUT", quantity, note || null, date, now]
        );

        // Update product stock
        await db.runAsync(
          "UPDATE products SET stock = stock - ? WHERE id = ?",
          [quantity, productId]
        );

        logger.info(`Stock OUT recorded: ${productId} -${quantity}`);
      } catch (e) {
        logger.error("recordStockOut failed", e);
        throw e;
      }
    },
    []
  );

  const recordSale = useCallback(
    async (productId: string, quantity: number, invoiceId: string) => {
      try {
        const db = getDB();
        const id = genId();
        const now = new Date().toISOString();
        const date = new Date().toISOString().split("T")[0];

        await db.runAsync(
          "INSERT INTO stock_history (id, productId, type, quantity, note, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [id, productId, "SALE", quantity, `Invoice: ${invoiceId}`, date, now]
        );

        // Update product stock
        await db.runAsync(
          "UPDATE products SET stock = stock - ? WHERE id = ?",
          [quantity, productId]
        );

        logger.info(`Stock SALE recorded: ${productId} -${quantity}`);
      } catch (e) {
        logger.error("recordSale failed", e);
        throw e;
      }
    },
    []
  );

  const recordRefund = useCallback(
    async (productId: string, quantity: number, invoiceId: string) => {
      try {
        const db = getDB();
        const id = genId();
        const now = new Date().toISOString();
        const date = new Date().toISOString().split("T")[0];

        await db.runAsync(
          "INSERT INTO stock_history (id, productId, type, quantity, note, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [id, productId, "REFUND", quantity, `Refund: ${invoiceId}`, date, now]
        );

        // Update product stock
        await db.runAsync(
          "UPDATE products SET stock = stock + ? WHERE id = ?",
          [quantity, productId]
        );

        logger.info(`Stock REFUND recorded: ${productId} +${quantity}`);
      } catch (e) {
        logger.error("recordRefund failed", e);
        throw e;
      }
    },
    []
  );

  const recordAdjustment = useCallback(
    async (productId: string, quantity: number, note?: string) => {
      try {
        const db = getDB();
        const id = genId();
        const now = new Date().toISOString();
        const date = new Date().toISOString().split("T")[0];
        const type = quantity >= 0 ? "IN" : "OUT";

        await db.runAsync(
          "INSERT INTO stock_history (id, productId, type, quantity, note, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [id, productId, "ADJUSTMENT", Math.abs(quantity), note || null, date, now]
        );

        // Update product stock
        await db.runAsync(
          "UPDATE products SET stock = stock + ? WHERE id = ?",
          [quantity, productId]
        );

        logger.info(`Stock ADJUSTMENT recorded: ${productId} ${quantity > 0 ? "+" : ""}${quantity}`);
      } catch (e) {
        logger.error("recordAdjustment failed", e);
        throw e;
      }
    },
    []
  );

  const getProductHistory = useCallback(
    async (productId: string): Promise<StockHistoryEntry[]> => {
      try {
        const db = getDB();
        const result = await db.getAllAsync<StockHistoryEntry>(
          "SELECT * FROM stock_history WHERE productId = ? ORDER BY date DESC, createdAt DESC",
          [productId]
        );
        return result;
      } catch (e) {
        logger.error("getProductHistory failed", e);
        return [];
      }
    },
    []
  );

  const getHistoryByDate = useCallback(
    async (startDate: string, endDate: string): Promise<StockHistoryEntry[]> => {
      try {
        const db = getDB();
        const result = await db.getAllAsync<StockHistoryEntry>(
          "SELECT * FROM stock_history WHERE date >= ? AND date <= ? ORDER BY date DESC, createdAt DESC",
          [startDate, endDate]
        );
        return result;
      } catch (e) {
        logger.error("getHistoryByDate failed", e);
        return [];
      }
    },
    []
  );

  return (
    <StockHistoryContext.Provider
      value={{
        recordStockIn,
        recordStockOut,
        recordSale,
        recordRefund,
        recordAdjustment,
        getProductHistory,
        getHistoryByDate,
      }}
    >
      {children}
    </StockHistoryContext.Provider>
  );
}
