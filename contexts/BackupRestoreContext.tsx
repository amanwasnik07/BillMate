import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import React, { createContext, useCallback, useContext } from "react";
import { logger } from "@/lib/logger";
import { getDB } from "@/lib/db";
import { useApp } from "./AppContext";

interface BackupData {
  version: string;
  timestamp: string;
  products: any[];
  customers: any[];
  invoices: any[];
  expenses: any[];
  suppliers: any[];
  transactions: any[];
  stockHistory: any[];
  settings: any;
}

interface BackupRestoreContextValue {
  createBackup: () => Promise<string>;
  exportBackup: () => Promise<void>;
  restoreBackup: (jsonData: string) => Promise<void>;
  getBackupInfo: (jsonData: string) => Promise<BackupData | null>;
}

const BackupRestoreContext = createContext<BackupRestoreContextValue | null>(null);

export function useBackupRestore() {
  const ctx = useContext(BackupRestoreContext);
  if (!ctx) throw new Error("useBackupRestore must be used within BackupRestoreProvider");
  return ctx;
}

export function BackupRestoreProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useApp();

  const createBackup = useCallback(async (): Promise<string> => {
    try {
      const db = getDB();

      // Fetch all data
      const [products, customers, invoices, expenses, suppliers, transactions, stockHistory] =
        await Promise.all([
          db.getAllAsync("SELECT * FROM products"),
          db.getAllAsync("SELECT * FROM customers"),
          db.getAllAsync("SELECT * FROM invoices"),
          db.getAllAsync("SELECT * FROM expenses"),
          db.getAllAsync("SELECT * FROM suppliers"),
          db.getAllAsync("SELECT * FROM transactions"),
          db.getAllAsync("SELECT * FROM stock_history"),
        ]);

      // Parse invoice items from JSON strings
      const parsedInvoices = invoices.map((inv: any) => ({
        ...inv,
        items: JSON.parse(inv.items),
      }));

      const backupData: BackupData = {
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        products,
        customers,
        invoices: parsedInvoices,
        expenses,
        suppliers,
        transactions,
        stockHistory,
        settings,
      };

      const jsonString = JSON.stringify(backupData, null, 2);
      logger.info("Backup created successfully");
      return jsonString;
    } catch (e) {
      logger.error("createBackup failed", e);
      throw e;
    }
  }, [settings]);

  const exportBackup = useCallback(async () => {
    try {
      const backupJson = await createBackup();
      const timestamp = new Date().toISOString().split("T")[0];
      const filename = `billmate_backup_${timestamp}.json`;
      const filepath = `${FileSystem.documentDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(filepath, backupJson);

      // Share the file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filepath, {
          mimeType: "application/json",
          dialogTitle: "Export BillMate Backup",
        });
      } else {
        logger.info(`Backup saved to: ${filepath}`);
      }
    } catch (e) {
      logger.error("exportBackup failed", e);
      throw e;
    }
  }, [createBackup]);

  const restoreBackup = useCallback(
    async (jsonData: string) => {
      try {
        const backupData: BackupData = JSON.parse(jsonData);

        // Validate backup structure
        if (!backupData.version || !backupData.timestamp) {
          throw new Error("Invalid backup file format");
        }

        const db = getDB();

        // Clear existing data
        await db.execAsync(`
          DELETE FROM products;
          DELETE FROM customers;
          DELETE FROM invoices;
          DELETE FROM expenses;
          DELETE FROM suppliers;
          DELETE FROM transactions;
          DELETE FROM stock_history;
        `);

        // Restore products
        for (const p of backupData.products) {
          await db.runAsync(
            "INSERT INTO products (id, name, variant, unit, price, cost, stock, category, sku, lowStockThreshold, gstRate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
              p.id,
              p.name,
              p.variant || null,
              p.unit,
              p.price,
              p.cost || null,
              p.stock,
              p.category,
              p.sku || null,
              p.lowStockThreshold || null,
              p.gstRate || 0,
            ]
          );
        }

        // Restore customers
        for (const c of backupData.customers) {
          await db.runAsync(
            "INSERT INTO customers (id, name, phone, address, balance, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
            [c.id, c.name, c.phone || null, c.address || null, c.balance, c.createdAt]
          );
        }

        // Restore invoices
        for (const inv of backupData.invoices) {
          await db.runAsync(
            "INSERT INTO invoices (id, invoiceNumber, customerId, customerName, items, subtotal, discount, discountType, tax, total, paymentMethod, status, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
              inv.id,
              inv.invoiceNumber,
              inv.customerId || null,
              inv.customerName || null,
              JSON.stringify(inv.items),
              inv.subtotal,
              inv.discount,
              inv.discountType || "fixed",
              inv.tax,
              inv.total,
              inv.paymentMethod,
              inv.status || "completed",
              inv.date,
              inv.createdAt,
            ]
          );
        }

        // Restore expenses
        for (const e of backupData.expenses) {
          await db.runAsync(
            "INSERT INTO expenses (id, title, category, amount, paymentMethod, date, notes, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [e.id, e.title, e.category, e.amount, e.paymentMethod, e.date, e.notes || null, e.createdAt]
          );
        }

        // Restore suppliers
        for (const s of backupData.suppliers) {
          await db.runAsync(
            "INSERT INTO suppliers (id, name, phone, address, gstin, balance, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [s.id, s.name, s.phone || null, s.address || null, s.gstin || null, s.balance, s.createdAt]
          );
        }

        // Restore transactions
        for (const t of backupData.transactions) {
          await db.runAsync(
            "INSERT INTO transactions (id, customerId, type, amount, note, invoiceId, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [t.id, t.customerId, t.type, t.amount, t.note || null, t.invoiceId || null, t.date, t.createdAt]
          );
        }

        // Restore stock history
        for (const sh of backupData.stockHistory) {
          await db.runAsync(
            "INSERT INTO stock_history (id, productId, type, quantity, note, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [sh.id, sh.productId, sh.type, sh.quantity, sh.note || null, sh.date, sh.createdAt]
          );
        }

        logger.info("Backup restored successfully");
      } catch (e) {
        logger.error("restoreBackup failed", e);
        throw e;
      }
    },
    []
  );

  const getBackupInfo = useCallback(async (jsonData: string): Promise<BackupData | null> => {
    try {
      const backupData: BackupData = JSON.parse(jsonData);
      return backupData;
    } catch (e) {
      logger.error("getBackupInfo failed", e);
      return null;
    }
  }, []);

  return (
    <BackupRestoreContext.Provider
      value={{
        createBackup,
        exportBackup,
        restoreBackup,
        getBackupInfo,
      }}
    >
      {children}
    </BackupRestoreContext.Provider>
  );
}
