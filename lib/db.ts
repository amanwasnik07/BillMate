import * as SQLite from "expo-sqlite";
import { logger } from "./logger";

// Define the database name
const DB_NAME = "billmate.db";

// Types for the database entities
export interface DBProduct {
  id: string;
  name: string;
  variant: string | null;
  unit: string;
  price: number;
  cost: number | null;
  stock: number;
  category: string;
  sku: string | null;
  lowStockThreshold: number | null;
  gstRate: number; // Percentage
}

export interface DBCustomer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  balance: number;
  createdAt: string;
}

export interface DBInvoice {
  id: string;
  invoiceNumber: string;
  customerId: string | null;
  customerName: string | null;
  items: string; // JSON string
  subtotal: number;
  discount: number;
  discountType: 'fixed' | 'percentage';
  tax: number;
  total: number;
  paymentMethod: string;
  status: 'completed' | 'cancelled' | 'refunded';
  date: string;
  createdAt: string;
}

export interface DBExpense {
  id: string;
  title: string;
  category: string;
  amount: number;
  paymentMethod: string;
  date: string;
  notes: string | null;
  createdAt: string;
}

export interface DBSupplier {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  gstin: string | null;
  balance: number;
  createdAt: string;
}

export interface DBTransaction {
  id: string;
  customerId: string;
  type: string;
  amount: number;
  note: string | null;
  invoiceId: string | null;
  date: string;
  createdAt: string;
}

let db: SQLite.SQLiteDatabase | null = null;

export const initDB = async () => {
  if (db) return db;
  
  try {
    db = await SQLite.openDatabaseAsync(DB_NAME);
    
    // Enable WAL mode for better performance and concurrency
    await db.execAsync("PRAGMA journal_mode = WAL;");
    
    // Create tables
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        variant TEXT,
        unit TEXT NOT NULL,
        price REAL NOT NULL,
        cost REAL,
        stock REAL NOT NULL,
        category TEXT NOT NULL,
        sku TEXT,
        lowStockThreshold REAL,
        gstRate REAL DEFAULT 0
      );
      
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        phone TEXT,
        address TEXT,
        balance REAL NOT NULL DEFAULT 0,
        createdAt TEXT NOT NULL
      );
      
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY NOT NULL,
        invoiceNumber TEXT NOT NULL,
        customerId TEXT,
        customerName TEXT,
        items TEXT NOT NULL,
        subtotal REAL NOT NULL,
        discount REAL NOT NULL,
        discountType TEXT DEFAULT 'fixed',
        tax REAL NOT NULL,
        total REAL NOT NULL,
        paymentMethod TEXT NOT NULL,
        status TEXT DEFAULT 'completed',
        date TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );
      
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        paymentMethod TEXT NOT NULL,
        date TEXT NOT NULL,
        notes TEXT,
        createdAt TEXT NOT NULL
      );
      
      CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        phone TEXT,
        address TEXT,
        gstin TEXT,
        balance REAL NOT NULL DEFAULT 0,
        createdAt TEXT NOT NULL
      );
      
      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY NOT NULL,
        customerId TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        note TEXT,
        invoiceId TEXT,
        date TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );
      
      CREATE TABLE IF NOT EXISTS stock_history (
        id TEXT PRIMARY KEY NOT NULL,
        productId TEXT NOT NULL,
        type TEXT NOT NULL, -- 'IN', 'OUT', 'SALE', 'REFUND'
        quantity REAL NOT NULL,
        note TEXT,
        date TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS customer_payments (
        id TEXT PRIMARY KEY NOT NULL,
        customerId TEXT NOT NULL,
        amount REAL NOT NULL,
        paymentMethod TEXT NOT NULL,
        note TEXT,
        date TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      
      CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
      CREATE INDEX IF NOT EXISTS idx_transactions_customer ON transactions(customerId);
      CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(date);
      CREATE INDEX IF NOT EXISTS idx_stock_history_product ON stock_history(productId);
    `);
    
    logger.info("Database initialized successfully");
    return db;
  } catch (error) {
    logger.error("Failed to initialize database", error);
    throw error;
  }
};

export const getDB = () => {
  if (!db) throw new Error("Database not initialized. Call initDB() first.");
  return db;
};
