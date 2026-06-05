import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import React, { createContext, useCallback, useContext } from "react";
import { logger } from "@/lib/logger";
import { getDB } from "@/lib/db";
import { useApp } from "./AppContext";

export interface CSVProduct {
  name: string;
  variant?: string;
  unit: string;
  price: number;
  cost?: number;
  stock: number;
  category: string;
  sku?: string;
  lowStockThreshold?: number;
  gstRate?: number;
}

export interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
  duplicates: string[];
}

interface CSVImportContextValue {
  importProductsFromCSV: (csvContent: string) => Promise<ImportResult>;
  pickAndImportCSV: () => Promise<ImportResult | null>;
  validateCSVRow: (row: any, rowNumber: number) => { valid: boolean; error?: string };
  generateCSVTemplate: () => string;
}

const CSVImportContext = createContext<CSVImportContextValue | null>(null);

export function useCSVImport() {
  const ctx = useContext(CSVImportContext);
  if (!ctx) throw new Error("useCSVImport must be used within CSVImportProvider");
  return ctx;
}

const genId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const parseCSV = (content: string): any[] => {
  const lines = content.split("\n").filter((line) => line.trim());
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim());
    const row: any = {};

    headers.forEach((header, idx) => {
      row[header] = values[idx] || "";
    });

    rows.push(row);
  }

  return rows;
};

export function CSVImportProvider({ children }: { children: React.ReactNode }) {
  const { products } = useApp();

  const validateCSVRow = useCallback(
    (row: any, rowNumber: number): { valid: boolean; error?: string } => {
      try {
        // Required fields
        if (!row.name || !row.name.trim()) {
          return { valid: false, error: `Row ${rowNumber}: Product name is required` };
        }

        if (!row.unit || !row.unit.trim()) {
          return { valid: false, error: `Row ${rowNumber}: Unit is required` };
        }

        if (!row.price || isNaN(parseFloat(row.price))) {
          return { valid: false, error: `Row ${rowNumber}: Valid price is required` };
        }

        if (!row.stock || isNaN(parseFloat(row.stock))) {
          return { valid: false, error: `Row ${rowNumber}: Valid stock is required` };
        }

        if (!row.category || !row.category.trim()) {
          return { valid: false, error: `Row ${rowNumber}: Category is required` };
        }

        // Optional numeric fields
        if (row.cost && isNaN(parseFloat(row.cost))) {
          return { valid: false, error: `Row ${rowNumber}: Cost must be a valid number` };
        }

        if (row.lowStockThreshold && isNaN(parseFloat(row.lowStockThreshold))) {
          return { valid: false, error: `Row ${rowNumber}: Low stock threshold must be a valid number` };
        }

        if (row.gstRate && isNaN(parseFloat(row.gstRate))) {
          return { valid: false, error: `Row ${rowNumber}: GST rate must be a valid number` };
        }

        const gstRate = row.gstRate ? parseFloat(row.gstRate) : 0;
        if (gstRate < 0 || gstRate > 100) {
          return { valid: false, error: `Row ${rowNumber}: GST rate must be between 0 and 100` };
        }

        return { valid: true };
      } catch (e) {
        return { valid: false, error: `Row ${rowNumber}: ${(e as Error).message}` };
      }
    },
    []
  );

  const importProductsFromCSV = useCallback(
    async (csvContent: string): Promise<ImportResult> => {
      try {
        const rows = parseCSV(csvContent);
        const result: ImportResult = {
          success: 0,
          failed: 0,
          errors: [],
          duplicates: [],
        };

        if (rows.length === 0) {
          result.errors.push("No valid rows found in CSV");
          return result;
        }

        const db = getDB();
        const existingSKUs = new Set(products.map((p) => p.sku));

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const validation = validateCSVRow(row, i + 2); // +2 because row 1 is header

          if (!validation.valid) {
            result.errors.push(validation.error!);
            result.failed += 1;
            continue;
          }

          try {
            const sku = row.sku?.trim() || null;

            // Check for duplicates
            if (sku && existingSKUs.has(sku)) {
              result.duplicates.push(`${row.name} (SKU: ${sku})`);
              result.failed += 1;
              continue;
            }

            const id = genId();
            const price = parseFloat(row.price);
            const cost = row.cost ? parseFloat(row.cost) : null;
            const stock = parseFloat(row.stock);
            const category = row.category.trim();
            const gstRate = row.gstRate ? parseFloat(row.gstRate) : 0;
            const lowStockThreshold = row.lowStockThreshold
              ? parseFloat(row.lowStockThreshold)
              : null;

            await db.runAsync(
              "INSERT INTO products (id, name, variant, unit, price, cost, stock, category, sku, lowStockThreshold, gstRate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
              [
                id,
                row.name.trim(),
                row.variant?.trim() || null,
                row.unit.trim(),
                price,
                cost,
                stock,
                category,
                sku,
                lowStockThreshold,
                gstRate,
              ]
            );

            if (sku) {
              existingSKUs.add(sku);
            }

            result.success += 1;
            logger.info(`Imported product: ${row.name}`);
          } catch (e) {
            result.errors.push(`Row ${i + 2}: ${(e as Error).message}`);
            result.failed += 1;
          }
        }

        logger.info(
          `CSV import completed: ${result.success} success, ${result.failed} failed`
        );
        return result;
      } catch (e) {
        logger.error("importProductsFromCSV failed", e);
        return {
          success: 0,
          failed: 0,
          errors: [(e as Error).message],
          duplicates: [],
        };
      }
    },
    [products, validateCSVRow]
  );

  const pickAndImportCSV = useCallback(async (): Promise<ImportResult | null> => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "application/vnd.ms-excel"],
      });

      if (result.canceled) {
        return null;
      }

      const file = result.assets[0];
      const content = await FileSystem.readAsStringAsync(file.uri);

      return await importProductsFromCSV(content);
    } catch (e) {
      logger.error("pickAndImportCSV failed", e);
      return {
        success: 0,
        failed: 0,
        errors: [(e as Error).message],
        duplicates: [],
      };
    }
  }, [importProductsFromCSV]);

  const generateCSVTemplate = useCallback((): string => {
    const headers = [
      "name",
      "variant",
      "unit",
      "price",
      "cost",
      "stock",
      "category",
      "sku",
      "lowStockThreshold",
      "gstRate",
    ];

    const sampleRows = [
      [
        "Rice",
        "",
        "kg",
        "50",
        "40",
        "100",
        "Groceries",
        "RICE001",
        "20",
        "5",
      ],
      [
        "Milk",
        "1L",
        "piece",
        "60",
        "50",
        "50",
        "Dairy",
        "MILK001",
        "10",
        "5",
      ],
      [
        "Bread",
        "",
        "piece",
        "30",
        "20",
        "30",
        "Bakery",
        "BREAD001",
        "5",
        "5",
      ],
    ];

    const csv = [
      headers.join(","),
      ...sampleRows.map((row) => row.join(",")),
    ].join("\n");

    return csv;
  }, []);

  return (
    <CSVImportContext.Provider
      value={{
        importProductsFromCSV,
        pickAndImportCSV,
        validateCSVRow,
        generateCSVTemplate,
      }}
    >
      {children}
    </CSVImportContext.Provider>
  );
}
