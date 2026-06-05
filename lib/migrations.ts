import { getDB } from "./db";
import { logger } from "./logger";

const MIGRATION_VERSION = "2.0.0";

export const runMigrations = async () => {
  try {
    const db = getDB();

    // Get current migration version
    const versionResult = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM app_settings WHERE key = 'migration_version'"
    );
    const currentVersion = versionResult?.value || "1.0.0";

    logger.info(`Current migration version: ${currentVersion}`);

    // Migration from 1.0.0 to 2.0.0
    if (currentVersion === "1.0.0") {
      logger.info("Running migration 1.0.0 -> 2.0.0");

      // Add gstRate column to products if it doesn't exist
      try {
        await db.execAsync("ALTER TABLE products ADD COLUMN gstRate REAL DEFAULT 0");
        logger.info("Added gstRate column to products");
      } catch (e) {
        // Column might already exist
        logger.info("gstRate column already exists");
      }

      // Add discountType column to invoices if it doesn't exist
      try {
        await db.execAsync("ALTER TABLE invoices ADD COLUMN discountType TEXT DEFAULT 'fixed'");
        logger.info("Added discountType column to invoices");
      } catch (e) {
        logger.info("discountType column already exists");
      }

      // Add status column to invoices if it doesn't exist
      try {
        await db.execAsync("ALTER TABLE invoices ADD COLUMN status TEXT DEFAULT 'completed'");
        logger.info("Added status column to invoices");
      } catch (e) {
        logger.info("status column already exists");
      }

      // Create stock_history table if it doesn't exist
      try {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS stock_history (
            id TEXT PRIMARY KEY NOT NULL,
            productId TEXT NOT NULL,
            type TEXT NOT NULL,
            quantity REAL NOT NULL,
            note TEXT,
            date TEXT NOT NULL,
            createdAt TEXT NOT NULL
          )
        `);
        logger.info("Created stock_history table");
      } catch (e) {
        logger.info("stock_history table already exists");
      }

      // Create customer_payments table if it doesn't exist
      try {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS customer_payments (
            id TEXT PRIMARY KEY NOT NULL,
            customerId TEXT NOT NULL,
            amount REAL NOT NULL,
            paymentMethod TEXT NOT NULL,
            note TEXT,
            date TEXT NOT NULL,
            createdAt TEXT NOT NULL
          )
        `);
        logger.info("Created customer_payments table");
      } catch (e) {
        logger.info("customer_payments table already exists");
      }

      // Create app_settings table if it doesn't exist
      try {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL
          )
        `);
        logger.info("Created app_settings table");
      } catch (e) {
        logger.info("app_settings table already exists");
      }

      // Create indexes
      try {
        await db.execAsync(`
          CREATE INDEX IF NOT EXISTS idx_stock_history_product ON stock_history(productId);
          CREATE INDEX IF NOT EXISTS idx_customer_payments_customer ON customer_payments(customerId);
          CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
        `);
        logger.info("Created indexes");
      } catch (e) {
        logger.info("Indexes already exist");
      }

      // Update migration version
      await db.runAsync(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)",
        ["migration_version", MIGRATION_VERSION]
      );

      logger.info("Migration 1.0.0 -> 2.0.0 completed successfully");
    }

    // Future migrations can be added here
    // if (currentVersion === "2.0.0") { ... }

    logger.info("All migrations completed");
  } catch (e) {
    logger.error("Migration failed", e);
    throw e;
  }
};
