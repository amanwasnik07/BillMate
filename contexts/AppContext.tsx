import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Alert } from "react-native";
import { logger } from "@/lib/logger";
import { initDB, getDB, DBProduct, DBCustomer, DBInvoice, DBExpense, DBSupplier, DBTransaction } from "@/lib/db";

export interface Settings {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  category: string;
  gstEnabled: boolean;
  gstin: string;
  upiId: string;
  paymentName: string;
  language: string;
}

export interface Product {
  id: string;
  name: string;
  variant?: string;
  unit: string;
  price: number;
  cost?: number;
  stock: number;
  category: string;
  sku?: string;
  lowStockThreshold?: number;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  balance: number;
  createdAt: string;
}

export interface CartItem {
  cartId: string;
  productId: string;
  name: string;
  variant?: string;
  unit: string;
  price: number;
  qty: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId?: string;
  customerName?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: string;
  date: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  paymentMethod: string;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  gstin?: string;
  balance: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  customerId: string;
  type: "credit" | "payment" | "sale";
  amount: number;
  note?: string;
  invoiceId?: string;
  date: string;
  createdAt: string;
}

const DEFAULT_SETTINGS: Settings = {
  shopName: "My Shop",
  ownerName: "",
  phone: "",
  address: "",
  category: "General Store",
  gstEnabled: false,
  gstin: "",
  upiId: "",
  paymentName: "",
  language: "en",
};

interface AppContextValue {
  isSetupComplete: boolean;
  shopId: string;
  settings: Settings;
  updateSettings: (s: Partial<Settings>) => Promise<void>;
  completeSetup: () => Promise<void>;
  products: Product[];
  loadProducts: () => Promise<void>;
  addProduct: (p: Omit<Product, "id">) => Promise<Product>;
  updateProduct: (id: string, p: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  customers: Customer[];
  loadCustomers: () => Promise<void>;
  addCustomer: (
    c: Omit<Customer, "id" | "balance" | "createdAt">
  ) => Promise<Customer>;
  updateCustomer: (id: string, c: Partial<Customer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  invoices: Invoice[];
  loadInvoices: () => Promise<void>;
  addInvoice: (inv: Omit<Invoice, "id" | "createdAt">) => Promise<Invoice>;
  expenses: Expense[];
  loadExpenses: () => Promise<void>;
  addExpense: (e: Omit<Expense, "id" | "createdAt">) => Promise<Expense>;
  deleteExpense: (id: string) => Promise<void>;
  suppliers: Supplier[];
  loadSuppliers: () => Promise<void>;
  addSupplier: (s: Omit<Supplier, "id" | "createdAt">) => Promise<Supplier>;
  updateSupplier: (id: string, s: Partial<Supplier>) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;
  getCustomerTransactions: (customerId: string) => Promise<Transaction[]>;
  addTransaction: (
    t: Omit<Transaction, "id" | "createdAt">
  ) => Promise<Transaction>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

const genId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [shopId, setShopId] = useState("");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isReady, setIsReady] = useState(false);

  // Migration from AsyncStorage to SQLite
  const migrateToSQLite = async (sid: string) => {
    try {
      const db = getDB();
      const migrationFlag = await AsyncStorage.getItem(`bm_migrated_${sid}`);
      if (migrationFlag === "true") return;

      logger.info("Starting migration to SQLite...");

      // Migrate Products
      const prodsRaw = await AsyncStorage.getItem(`bm_products_${sid}`);
      if (prodsRaw) {
        const prods = JSON.parse(prodsRaw) as Product[];
        for (const p of prods) {
          await db.runAsync(
            "INSERT OR REPLACE INTO products (id, name, variant, unit, price, cost, stock, category, sku, lowStockThreshold) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [p.id, p.name, p.variant || null, p.unit, p.price, p.cost || null, p.stock, p.category, p.sku || null, p.lowStockThreshold || null]
          );
        }
      }

      // Migrate Customers
      const custsRaw = await AsyncStorage.getItem(`bm_customers_${sid}`);
      if (custsRaw) {
        const custs = JSON.parse(custsRaw) as Customer[];
        for (const c of custs) {
          await db.runAsync(
            "INSERT OR REPLACE INTO customers (id, name, phone, address, balance, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
            [c.id, c.name, c.phone || null, c.address || null, c.balance, c.createdAt]
          );
        }
      }

      // Migrate Invoices
      const invsRaw = await AsyncStorage.getItem(`bm_invoices_${sid}`);
      if (invsRaw) {
        const invs = JSON.parse(invsRaw) as Invoice[];
        for (const inv of invs) {
          await db.runAsync(
            "INSERT OR REPLACE INTO invoices (id, invoiceNumber, customerId, customerName, items, subtotal, discount, tax, total, paymentMethod, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [inv.id, inv.invoiceNumber, inv.customerId || null, inv.customerName || null, JSON.stringify(inv.items), inv.subtotal, inv.discount, inv.tax, inv.total, inv.paymentMethod, inv.date, inv.createdAt]
          );
        }
      }

      // Migrate Expenses
      const expsRaw = await AsyncStorage.getItem(`bm_expenses_${sid}`);
      if (expsRaw) {
        const exps = JSON.parse(expsRaw) as Expense[];
        for (const e of exps) {
          await db.runAsync(
            "INSERT OR REPLACE INTO expenses (id, title, category, amount, paymentMethod, date, notes, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [e.id, e.title, e.category, e.amount, e.paymentMethod, e.date, e.notes || null, e.createdAt]
          );
        }
      }

      // Migrate Suppliers
      const supsRaw = await AsyncStorage.getItem(`bm_suppliers_${sid}`);
      if (supsRaw) {
        const sups = JSON.parse(supsRaw) as Supplier[];
        for (const s of sups) {
          await db.runAsync(
            "INSERT OR REPLACE INTO suppliers (id, name, phone, address, gstin, balance, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [s.id, s.name, s.phone || null, s.address || null, s.gstin || null, s.balance, s.createdAt]
          );
        }
      }

      await AsyncStorage.setItem(`bm_migrated_${sid}`, "true");
      logger.info("Migration to SQLite completed successfully");
    } catch (e) {
      logger.error("Migration to SQLite failed", e);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        logger.info("AppContext: Initializing Database");
        await initDB();
        
        const [setupFlag, storedShopId, storedSettingsRaw] = await Promise.all([
          AsyncStorage.getItem("billmate_setup_complete"),
          AsyncStorage.getItem("billmate_shop_id"),
          AsyncStorage.getItem("billmate_settings"),
        ]);

        const sid = storedShopId || genId();
        if (!storedShopId) {
          await AsyncStorage.setItem("billmate_shop_id", sid);
        }
        setShopId(sid);

        if (storedSettingsRaw) {
          try {
            const parsed = JSON.parse(storedSettingsRaw);
            setSettings({ ...DEFAULT_SETTINGS, ...parsed });
          } catch (e) {
            logger.error("Failed to parse settings", e);
          }
        }

        const isComplete = setupFlag === "true";
        if (isComplete) {
          setIsSetupComplete(true);
          await migrateToSQLite(sid);
          
          // Load data from SQLite
          await Promise.all([
            loadProducts(),
            loadCustomers(),
            loadInvoices(),
            loadExpenses(),
            loadSuppliers()
          ]);
        }
      } catch (e) {
        logger.error("AppContext: unexpected error during init", e);
      } finally {
        setIsReady(true);
      }
    })();
  }, []);

  const updateSettings = useCallback(
    async (s: Partial<Settings>) => {
      const updated = { ...settings, ...s };
      setSettings(updated);
      await AsyncStorage.setItem("billmate_settings", JSON.stringify(updated));
    },
    [settings]
  );

  const completeSetup = useCallback(async () => {
    await AsyncStorage.setItem("billmate_setup_complete", "true");
    setIsSetupComplete(true);
  }, []);

  // Products
  const loadProducts = useCallback(async () => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<DBProduct>("SELECT * FROM products ORDER BY name ASC");
      setProducts(result.map(p => ({
        ...p,
        variant: p.variant || undefined,
        cost: p.cost || undefined,
        sku: p.sku || undefined,
        lowStockThreshold: p.lowStockThreshold || undefined
      })));
    } catch (e) {
      logger.error("loadProducts failed", e);
    }
  }, []);

  const addProduct = useCallback(
    async (p: Omit<Product, "id">): Promise<Product> => {
      const id = genId();
      const newP: Product = { ...p, id };
      try {
        const db = getDB();
        await db.runAsync(
          "INSERT INTO products (id, name, variant, unit, price, cost, stock, category, sku, lowStockThreshold) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [id, p.name, p.variant || null, p.unit, p.price, p.cost || null, p.stock, p.category, p.sku || null, p.lowStockThreshold || null]
        );
        await loadProducts();
        return newP;
      } catch (e) {
        logger.error("addProduct failed", e);
        throw e;
      }
    },
    [loadProducts]
  );

  const updateProduct = useCallback(
    async (id: string, p: Partial<Product>) => {
      try {
        const db = getDB();
        const current = products.find(item => item.id === id);
        if (!current) return;
        const updated = { ...current, ...p };
        await db.runAsync(
          "UPDATE products SET name=?, variant=?, unit=?, price=?, cost=?, stock=?, category=?, sku=?, lowStockThreshold=? WHERE id=?",
          [updated.name, updated.variant || null, updated.unit, updated.price, updated.cost || null, updated.stock, updated.category, updated.sku || null, updated.lowStockThreshold || null, id]
        );
        await loadProducts();
      } catch (e) {
        logger.error("updateProduct failed", e);
      }
    },
    [products, loadProducts]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      try {
        const db = getDB();
        await db.runAsync("DELETE FROM products WHERE id=?", [id]);
        await loadProducts();
      } catch (e) {
        logger.error("deleteProduct failed", e);
      }
    },
    [loadProducts]
  );

  // Customers
  const loadCustomers = useCallback(async () => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<DBCustomer>("SELECT * FROM customers ORDER BY name ASC");
      setCustomers(result.map(c => ({
        ...c,
        phone: c.phone || undefined,
        address: c.address || undefined
      })));
    } catch (e) {
      logger.error("loadCustomers failed", e);
    }
  }, []);

  const addCustomer = useCallback(
    async (c: Omit<Customer, "id" | "balance" | "createdAt">): Promise<Customer> => {
      const id = genId();
      const createdAt = new Date().toISOString();
      const newC: Customer = { ...c, id, balance: 0, createdAt };
      try {
        const db = getDB();
        await db.runAsync(
          "INSERT INTO customers (id, name, phone, address, balance, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
          [id, c.name, c.phone || null, c.address || null, 0, createdAt]
        );
        await loadCustomers();
        return newC;
      } catch (e) {
        logger.error("addCustomer failed", e);
        throw e;
      }
    },
    [loadCustomers]
  );

  const updateCustomer = useCallback(
    async (id: string, c: Partial<Customer>) => {
      try {
        const db = getDB();
        const current = customers.find(item => item.id === id);
        if (!current) return;
        const updated = { ...current, ...c };
        await db.runAsync(
          "UPDATE customers SET name=?, phone=?, address=?, balance=? WHERE id=?",
          [updated.name, updated.phone || null, updated.address || null, updated.balance, id]
        );
        await loadCustomers();
      } catch (e) {
        logger.error("updateCustomer failed", e);
      }
    },
    [customers, loadCustomers]
  );

  const deleteCustomer = useCallback(
    async (id: string) => {
      try {
        const db = getDB();
        await db.runAsync("DELETE FROM customers WHERE id=?", [id]);
        await loadCustomers();
      } catch (e) {
        logger.error("deleteCustomer failed", e);
      }
    },
    [loadCustomers]
  );

  // Invoices
  const loadInvoices = useCallback(async () => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<DBInvoice>("SELECT * FROM invoices ORDER BY date DESC");
      setInvoices(result.map(inv => ({
        ...inv,
        customerId: inv.customerId || undefined,
        customerName: inv.customerName || undefined,
        items: JSON.parse(inv.items)
      })));
    } catch (e) {
      logger.error("loadInvoices failed", e);
    }
  }, []);

  const addInvoice = useCallback(
    async (inv: Omit<Invoice, "id" | "createdAt">): Promise<Invoice> => {
      const id = genId();
      const createdAt = new Date().toISOString();
      const newInv: Invoice = { ...inv, id, createdAt };
      
      try {
        const db = getDB();
        
        // Use transaction for invoice creation and stock deduction
        await db.withTransactionAsync(async () => {
          await db.runAsync(
            "INSERT INTO invoices (id, invoiceNumber, customerId, customerName, items, subtotal, discount, tax, total, paymentMethod, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [id, inv.invoiceNumber, inv.customerId || null, inv.customerName || null, JSON.stringify(inv.items), inv.subtotal, inv.discount, inv.tax, inv.total, inv.paymentMethod, inv.date, createdAt]
          );

          // Deduct stock
          for (const item of inv.items) {
            await db.runAsync(
              "UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?",
              [item.qty, item.productId]
            );
          }

          // Update customer balance on credit
          if (inv.customerId && inv.paymentMethod === "Credit") {
            await db.runAsync(
              "UPDATE customers SET balance = balance + ? WHERE id = ?",
              [inv.total, inv.customerId]
            );
            
            // Add transaction record
            await db.runAsync(
              "INSERT INTO transactions (id, customerId, type, amount, note, invoiceId, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
              [genId(), inv.customerId, "sale", inv.total, `Invoice ${inv.invoiceNumber}`, id, inv.date, createdAt]
            );
          }
        });

        await Promise.all([loadInvoices(), loadProducts(), loadCustomers()]);
        return newInv;
      } catch (e) {
        logger.error("addInvoice failed", e);
        Alert.alert("Error", "Failed to save invoice. Please check storage.");
        throw e;
      }
    },
    [loadInvoices, loadProducts, loadCustomers]
  );

  // Expenses
  const loadExpenses = useCallback(async () => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<DBExpense>("SELECT * FROM expenses ORDER BY date DESC");
      setExpenses(result.map(e => ({
        ...e,
        notes: e.notes || undefined
      })));
    } catch (e) {
      logger.error("loadExpenses failed", e);
    }
  }, []);

  const addExpense = useCallback(
    async (e: Omit<Expense, "id" | "createdAt">): Promise<Expense> => {
      const id = genId();
      const createdAt = new Date().toISOString();
      const newE: Expense = { ...e, id, createdAt };
      try {
        const db = getDB();
        await db.runAsync(
          "INSERT INTO expenses (id, title, category, amount, paymentMethod, date, notes, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [id, e.title, e.category, e.amount, e.paymentMethod, e.date, e.notes || null, createdAt]
        );
        await loadExpenses();
        return newE;
      } catch (e) {
        logger.error("addExpense failed", e);
        throw e;
      }
    },
    [loadExpenses]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      try {
        const db = getDB();
        await db.runAsync("DELETE FROM expenses WHERE id=?", [id]);
        await loadExpenses();
      } catch (e) {
        logger.error("deleteExpense failed", e);
      }
    },
    [loadExpenses]
  );

  // Suppliers
  const loadSuppliers = useCallback(async () => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<DBSupplier>("SELECT * FROM suppliers ORDER BY name ASC");
      setSuppliers(result.map(s => ({
        ...s,
        phone: s.phone || undefined,
        address: s.address || undefined,
        gstin: s.gstin || undefined
      })));
    } catch (e) {
      logger.error("loadSuppliers failed", e);
    }
  }, []);

  const addSupplier = useCallback(
    async (s: Omit<Supplier, "id" | "createdAt">): Promise<Supplier> => {
      const id = genId();
      const createdAt = new Date().toISOString();
      const newS: Supplier = { ...s, id, createdAt };
      try {
        const db = getDB();
        await db.runAsync(
          "INSERT INTO suppliers (id, name, phone, address, gstin, balance, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [id, s.name, s.phone || null, s.address || null, s.gstin || null, s.balance, createdAt]
        );
        await loadSuppliers();
        return newS;
      } catch (e) {
        logger.error("addSupplier failed", e);
        throw e;
      }
    },
    [loadSuppliers]
  );

  const updateSupplier = useCallback(
    async (id: string, s: Partial<Supplier>) => {
      try {
        const db = getDB();
        const current = suppliers.find(item => item.id === id);
        if (!current) return;
        const updated = { ...current, ...s };
        await db.runAsync(
          "UPDATE suppliers SET name=?, phone=?, address=?, gstin=?, balance=? WHERE id=?",
          [updated.name, updated.phone || null, updated.address || null, updated.gstin || null, updated.balance, id]
        );
        await loadSuppliers();
      } catch (e) {
        logger.error("updateSupplier failed", e);
      }
    },
    [suppliers, loadSuppliers]
  );

  const deleteSupplier = useCallback(
    async (id: string) => {
      try {
        const db = getDB();
        await db.runAsync("DELETE FROM suppliers WHERE id=?", [id]);
        await loadSuppliers();
      } catch (e) {
        logger.error("deleteSupplier failed", e);
      }
    },
    [loadSuppliers]
  );

  // Transactions
  const getCustomerTransactions = useCallback(async (customerId: string): Promise<Transaction[]> => {
    try {
      const db = getDB();
      const result = await db.getAllAsync<DBTransaction>(
        "SELECT * FROM transactions WHERE customerId = ? ORDER BY date DESC",
        [customerId]
      );
      return result.map(t => ({
        ...t,
        type: t.type as any,
        note: t.note || undefined,
        invoiceId: t.invoiceId || undefined
      }));
    } catch (e) {
      logger.error("getCustomerTransactions failed", e);
      return [];
    }
  }, []);

  const addTransaction = useCallback(
    async (t: Omit<Transaction, "id" | "createdAt">): Promise<Transaction> => {
      const id = genId();
      const createdAt = new Date().toISOString();
      const newT: Transaction = { ...t, id, createdAt };
      try {
        const db = getDB();
        await db.runAsync(
          "INSERT INTO transactions (id, customerId, type, amount, note, invoiceId, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [id, t.customerId, t.type, t.amount, t.note || null, t.invoiceId || null, t.date, createdAt]
        );
        return newT;
      } catch (e) {
        logger.error("addTransaction failed", e);
        throw e;
      }
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        isSetupComplete,
        shopId,
        settings,
        updateSettings,
        completeSetup,
        products,
        loadProducts,
        addProduct,
        updateProduct,
        deleteProduct,
        customers,
        loadCustomers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        invoices,
        loadInvoices,
        addInvoice,
        expenses,
        loadExpenses,
        addExpense,
        deleteExpense,
        suppliers,
        loadSuppliers,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        getCustomerTransactions,
        addTransaction,
      }}
    >
      {isReady ? children : null}
    </AppContext.Provider>
  );
}
