import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  defaultSettings,
  initialBranches,
  initialBrands,
  initialCategories,
  initialCustomers,
  initialExpenses,
  initialPayments,
  initialProducts,
  initialPurchases,
  initialQuotations,
  initialSales,
  initialSalesReturns,
  initialSuppliers,
  initialTransfers,
  initialUsers,
} from '../data/initialData';
import {
  auth,
  authorizeGmailBackup,
  clearGmailAccessToken,
  getGmailAccessToken,
  signInWithGoogle,
  signOutCloud,
} from '../firebase';
import {
  DEFAULT_GMAIL_BACKUP_EMAIL,
  GmailAuthExpiredError,
  isValidBackupEmail,
  sendStoreBackupViaGmail,
} from '../services/gmailBackup';
import {
  clearCloudCreatedAtCache,
  commitCloudChanges,
  deleteSubdocFromCloud,
  FullStoreSnapshot,
  saveSubdocToCloud,
  saveWorkspaceToCloud,
  subscribeToShopWorkspace,
  uploadStoreSnapshotToCloud,
} from '../services/firestoreSync';
import {
  Branch,
  Brand,
  Category,
  Customer,
  CustomerLedgerEntry,
  Expense,
  PaymentMethodType,
  PaymentRecord,
  Product,
  Purchase,
  Quotation,
  SalesReturn,
  SaleItem,
  SaleTransaction,
  ShopSettings,
  StockTransfer,
  Supplier,
  SupplierLedgerEntry,
  TabType,
  UserAccount,
} from '../types';

export type CloudSyncStatus = 'local' | 'connecting' | 'synced' | 'syncing' | 'error';

export interface LocalRecoveryInfo {
  salesCount: number;
  purchasesCount: number;
  productsCount: number;
  customersCount: number;
  suppliersCount: number;
  quotationsCount: number;
  expensesCount: number;
  totalUniqueRecords: number;
  shopName: string;
  hasCustomWorkspace: boolean;
}

export interface GmailBackupPrefs {
  targetEmail: string;
  autoBackupEnabled: boolean;
  lastBackupAt: string | null;
  lastBackupSummary: string | null;
  lastBackupTargetEmail: string | null;
}

export interface PendingGmailBackup {
  reason: string;
  queuedAt: string;
}

interface AppContextType {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  settings: ShopSettings;
  updateSettings: (newSettings: ShopSettings) => void;

  // Language & Localization
  language: 'en' | 'bn';
  setLanguage: (lang: 'en' | 'bn') => void;

  // Cloud Auth & Sync
  authReady: boolean;
  cloudUser: User | null;
  cloudStatus: CloudSyncStatus;
  cloudError: string | null;
  clearCloudError: () => void;
  loginWithGoogle: () => Promise<void>;
  logoutFromCloud: () => Promise<void>;
  syncCurrentBrowserToCloud: () => Promise<void>;
  pendingLocalRecovery: LocalRecoveryInfo | null;
  mergeLocalRecoveryToCloud: () => Promise<void>;
  replaceCloudWithLocalRecovery: () => Promise<void>;
  dismissLocalRecovery: () => void;
  vaultRecoveryInfo: LocalRecoveryInfo | null;
  restoreFromVault: (mode: 'merge' | 'replace') => Promise<void>;

  // Gmail Auto-Backup
  gmailBackupPrefs: GmailBackupPrefs;
  updateGmailBackupPrefs: (
    updates: Partial<Pick<GmailBackupPrefs, 'targetEmail' | 'autoBackupEnabled'>>
  ) => void;
  gmailAuthorized: boolean;
  pendingGmailBackup: PendingGmailBackup | null;
  dismissPendingGmailBackup: () => void;
  isGmailBackupModalOpen: boolean;
  gmailBackupTriggerReason: string;
  openGmailBackupConfirm: (reason?: string) => void;
  closeGmailBackupConfirm: () => void;
  gmailBackupSending: boolean;
  gmailBackupError: string | null;
  gmailBackupSuccessMsg: string | null;
  clearGmailBackupStatus: () => void;
  authorizeGmailForBackup: () => Promise<void>;
  confirmAndSendGmailBackup: () => Promise<void>;

  // Roles & Security
  users: UserAccount[];
  currentUser: UserAccount;
  switchUser: (userId: string) => void;
  addUser: (user: Omit<UserAccount, 'id'>) => UserAccount;
  updateUser: (id: string, updates: Partial<UserAccount>) => void;
  deleteUser: (id: string) => void;
  isAdmin: boolean;

  // Branches
  branches: Branch[];
  activeBranch: Branch;
  setActiveBranchId: (branchId: string) => void;

  // Categories & Brands
  categories: Category[];
  addCategory: (name: string, description?: string) => Category;
  updateCategory: (id: string, name: string, description?: string) => void;
  deleteCategory: (id: string) => void;

  brands: Brand[];
  addBrand: (name: string, country?: string) => Brand;
  updateBrand: (id: string, name: string, country?: string) => void;
  deleteBrand: (id: string) => void;

  // Suppliers & Supplier Ledger
  suppliers: Supplier[];
  addSupplier: (supplier: Omit<Supplier, 'id' | 'totalPurchased' | 'totalPaid' | 'createdAt'>) => Supplier;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => void;
  recordSupplierPayment: (supplierId: string, amount: number, paymentMethod: string, note?: string) => void;

  // Customers & Customer Ledger
  customers: Customer[];
  addCustomer: (customer: Omit<Customer, 'id' | 'totalSpent' | 'totalOrders' | 'dueAmount' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;

  // Products
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (id: string, quantityDelta: number, reason?: string) => void;

  // Purchases
  purchases: Purchase[];
  recordPurchase: (purchase: Omit<Purchase, 'id' | 'invoiceNo'> & { invoiceNo?: string }) => Purchase;

  // Sales / POS
  sales: SaleTransaction[];
  recordSale: (saleData: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    items: SaleItem[];
    subtotal: number;
    discountAmount: number;
    discountPercent: number;
    taxAmount: number;
    grandTotal: number;
    paidAmount: number;
    dueAmount: number;
    paymentMethod: PaymentMethodType;
    cashierNote?: string;
    date?: string;
    soldBy?: string;
    sendSms?: boolean;
  }) => SaleTransaction;
  updateSale: (
    saleId: string,
    updates: {
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      date: string;
      items: SaleItem[];
      subtotal: number;
      discountAmount: number;
      discountPercent: number;
      taxAmount: number;
      grandTotal: number;
      paidAmount: number;
      dueAmount: number;
      paymentMethod: PaymentMethodType;
      cashierNote?: string;
      soldBy?: string;
    }
  ) => SaleTransaction | undefined;
  deleteSale: (saleId: string) => void;

  // Payments / Dues Ledger
  payments: PaymentRecord[];
  recordCustomerPayment: (customerPhone: string, customerName: string, amount: number, paymentMethod: PaymentMethodType, note?: string) => void;

  // Expenses & Operating Costs
  expenses: Expense[];
  recordExpense: (expense: Omit<Expense, 'id' | 'voucherNo'>) => Expense;
  deleteExpense: (id: string) => void;

  // Stock Transfers
  transfers: StockTransfer[];
  recordStockTransfer: (transfer: Omit<StockTransfer, 'id' | 'transferNo'>) => StockTransfer;

  // Sales Returns & Warranty Claims
  salesReturns: SalesReturn[];
  recordSalesReturn: (returnData: Omit<SalesReturn, 'id' | 'returnNo'>) => SalesReturn;

  // Quotations (CCTV Camera & Computer)
  quotations: Quotation[];
  addQuotation: (quotation: Omit<Quotation, 'id' | 'quotationNo'> & { quotationNo?: string }) => Quotation;
  updateQuotation: (id: string, updates: Partial<Quotation>) => void;
  deleteQuotation: (id: string) => void;

  // SMS Simulator
  lastSimulatedSMS: { phone: string; message: string; timestamp: string } | null;
  clearSimulatedSMS: () => void;

  // System Utilities & Backup
  resetToSampleData: () => void;
  clearAllData: () => void;
  exportDatabaseJSON: () => string;
  importDatabaseJSON: (jsonString: string) => boolean;

  // Helpers
  formatMoney: (amount: number) => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// LocalStorage Keys
const STORAGE_KEYS = {
  SETTINGS: 'retailpulse_settings_v5',
  BRANCHES: 'retailpulse_branches_v5',
  USERS: 'retailpulse_users_v5',
  CURRENT_USER_ID: 'retailpulse_cur_user_v5',
  CATEGORIES: 'retailpulse_categories_v5',
  BRANDS: 'retailpulse_brands_v5',
  SUPPLIERS: 'retailpulse_suppliers_v5',
  CUSTOMERS: 'retailpulse_customers_v5',
  PRODUCTS: 'retailpulse_products_v5',
  PURCHASES: 'retailpulse_purchases_v5',
  SALES: 'retailpulse_sales_v5',
  PAYMENTS: 'retailpulse_payments_v5',
  EXPENSES: 'retailpulse_expenses_v5',
  TRANSFERS: 'retailpulse_transfers_v5',
  RETURNS: 'retailpulse_returns_v5',
  QUOTATIONS: 'retailpulse_quotations_v5',
  LANGUAGE: 'retailpulse_lang_v5',
};

const RECOVERY_VAULT_KEY = 'retailpulse_recovery_vault_v1';
const GMAIL_BACKUP_PREFS_KEY = 'retailpulse_gmail_backup_prefs_v1';

const SAMPLE_IDS = {
  suppliers: new Set(initialSuppliers.map((s) => s.id)),
  customers: new Set(initialCustomers.map((c) => c.id)),
  products: new Set(initialProducts.map((p) => p.id)),
  purchases: new Set(initialPurchases.map((p) => p.id)),
  sales: new Set(initialSales.map((s) => s.id)),
  payments: new Set(initialPayments.map((p) => p.id)),
  expenses: new Set(initialExpenses.map((e) => e.id)),
  transfers: new Set(initialTransfers.map((t) => t.id)),
  salesReturns: new Set(initialSalesReturns.map((r) => r.id)),
  quotations: new Set(initialQuotations.map((q) => q.id)),
};

function isSnapshotNonDefault(snap: FullStoreSnapshot): boolean {
  if (snap.settings?.shopName && snap.settings.shopName !== defaultSettings.shopName && snap.settings.shopName !== 'Manha Computer & CCTV') {
    return true;
  }
  if (snap.users?.some((u) => !initialUsers.some((iu) => iu.id === u.id && iu.name === u.name))) {
    return true;
  }
  if (snap.sales?.some((s) => !SAMPLE_IDS.sales.has(s.id))) return true;
  if (snap.purchases?.some((p) => !SAMPLE_IDS.purchases.has(p.id))) return true;
  if (snap.products?.some((p) => !SAMPLE_IDS.products.has(p.id))) return true;
  if (snap.customers?.some((c) => !SAMPLE_IDS.customers.has(c.id))) return true;
  if (snap.suppliers?.some((s) => !SAMPLE_IDS.suppliers.has(s.id))) return true;
  if (snap.quotations?.some((q) => !SAMPLE_IDS.quotations.has(q.id))) return true;
  if (snap.expenses?.some((e) => !SAMPLE_IDS.expenses.has(e.id))) return true;
  return false;
}

function summarizeSnapshotVsTargets(
  snap: FullStoreSnapshot,
  targetSets?: {
    sales?: Set<string>;
    purchases?: Set<string>;
    products?: Set<string>;
    customers?: Set<string>;
    suppliers?: Set<string>;
    quotations?: Set<string>;
    expenses?: Set<string>;
  },
  targetShopName?: string,
  targetUsers?: UserAccount[]
): LocalRecoveryInfo | null {
  const newSales = snap.sales.filter(
    (s) => !(targetSets?.sales || SAMPLE_IDS.sales).has(s.id) && !SAMPLE_IDS.sales.has(s.id)
  );
  const newPurchases = snap.purchases.filter(
    (p) => !(targetSets?.purchases || SAMPLE_IDS.purchases).has(p.id) && !SAMPLE_IDS.purchases.has(p.id)
  );
  const newProducts = snap.products.filter(
    (p) => !(targetSets?.products || SAMPLE_IDS.products).has(p.id) && !SAMPLE_IDS.products.has(p.id)
  );
  const newCustomers = snap.customers.filter(
    (c) => !(targetSets?.customers || SAMPLE_IDS.customers).has(c.id) && !SAMPLE_IDS.customers.has(c.id)
  );
  const newSuppliers = snap.suppliers.filter(
    (s) => !(targetSets?.suppliers || SAMPLE_IDS.suppliers).has(s.id) && !SAMPLE_IDS.suppliers.has(s.id)
  );
  const newQuotations = snap.quotations.filter(
    (q) => !(targetSets?.quotations || SAMPLE_IDS.quotations).has(q.id) && !SAMPLE_IDS.quotations.has(q.id)
  );
  const newExpenses = snap.expenses.filter(
    (e) => !(targetSets?.expenses || SAMPLE_IDS.expenses).has(e.id) && !SAMPLE_IDS.expenses.has(e.id)
  );

  const totalUnique =
    newSales.length +
    newPurchases.length +
    newProducts.length +
    newCustomers.length +
    newSuppliers.length +
    newQuotations.length +
    newExpenses.length;

  const customShop =
    Boolean(snap.settings?.shopName) &&
    snap.settings.shopName !== defaultSettings.shopName &&
    snap.settings.shopName !== 'Manha Computer & CCTV' &&
    snap.settings.shopName !== targetShopName;

  const customStaff = Boolean(
    targetUsers &&
      snap.users.some((lu) => !targetUsers.some((tu) => tu.id === lu.id && tu.name === lu.name))
  );

  if (totalUnique === 0 && !customShop && !customStaff) return null;

  return {
    salesCount: newSales.length,
    purchasesCount: newPurchases.length,
    productsCount: newProducts.length,
    customersCount: newCustomers.length,
    suppliersCount: newSuppliers.length,
    quotationsCount: newQuotations.length,
    expensesCount: newExpenses.length,
    totalUniqueRecords: totalUnique,
    shopName: snap.settings.shopName,
    hasCustomWorkspace: customShop || customStaff,
  };
}

function loadLegacyOrCurrentStored<T>(key: string, fallback: T): T {
  const candidates = [
    key,
    key.replace('_v5', '_v4'),
    key.replace('_v5', '_v3'),
    key.replace('_v5', '_v2'),
    key.replace('_v5', '_v1'),
  ];
  for (const candidate of candidates) {
    try {
      const stored = localStorage.getItem(candidate);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn(`Failed to parse localStorage for ${candidate}`, e);
    }
  }
  return fallback;
}

function sortByNewest<T extends { date?: string; createdAt?: string; id: string }>(arr: T[]): T[] {
  return [...arr].sort((a, b) => {
    const da = Date.parse(a.date || a.createdAt || '') || 0;
    const db = Date.parse(b.date || b.createdAt || '') || 0;
    if (db !== da) return db - da;
    return b.id.localeCompare(a.id);
  });
}

function uniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

function formatCloudErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: unknown };
      if (parsed && typeof parsed.error === 'string' && parsed.error.trim().length > 0) {
        if (parsed.error.toLowerCase().includes('missing or insufficient permissions')) {
          return 'Cloud sync could not verify permissions. Please refresh or sign in again.';
        }
        return parsed.error;
      }
    } catch {
      // fall through
    }
  }
  if (trimmed.toLowerCase().includes('missing or insufficient permissions')) {
    return 'Cloud sync could not verify permissions. Please refresh or sign in again.';
  }
  return trimmed || 'Cloud sync error occurred.';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');

  // Load state helper (supports v5 plus legacy v4/v3/v2/v1 fallback)
  const loadStored = <T,>(key: string, fallback: T): T =>
    loadLegacyOrCurrentStored<T>(key, fallback);

  // Settings
  const [settings, setSettings] = useState<ShopSettings>(() => {
    const stored = loadStored<ShopSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
    if (stored.shopName === 'Manha Computer & CCTV') {
      return { ...stored, shopName: 'Manha Computer' };
    }
    return stored;
  });

  // Language
  const [language, setLanguageState] = useState<'en' | 'bn'>(() =>
    loadStored<'en' | 'bn'>(STORAGE_KEYS.LANGUAGE, settings.language || 'en')
  );

  // Branches
  const [branches, setBranches] = useState<Branch[]>(() =>
    loadStored<Branch[]>(STORAGE_KEYS.BRANCHES, initialBranches)
  );

  const activeBranch =
    branches.find((b) => b.id === settings.activeBranchId) || branches[0] || initialBranches[0];

  // Users & Roles
  const [users, setUsers] = useState<UserAccount[]>(() =>
    loadStored<UserAccount[]>(STORAGE_KEYS.USERS, initialUsers)
  );

  const [currentUserId, setCurrentUserId] = useState<string>(() =>
    loadStored<string>(STORAGE_KEYS.CURRENT_USER_ID, initialUsers[0].id)
  );

  const currentUser = users.find((u) => u.id === currentUserId) || users[0] || initialUsers[0];
  const isAdmin = currentUser.role === 'admin';

  // Catalog & Inventory
  const [categories, setCategories] = useState<Category[]>(() =>
    loadStored<Category[]>(STORAGE_KEYS.CATEGORIES, initialCategories)
  );

  const [brands, setBrands] = useState<Brand[]>(() =>
    loadStored<Brand[]>(STORAGE_KEYS.BRANDS, initialBrands)
  );

  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    loadStored<Supplier[]>(STORAGE_KEYS.SUPPLIERS, initialSuppliers)
  );

  const [customers, setCustomers] = useState<Customer[]>(() =>
    loadStored<Customer[]>(STORAGE_KEYS.CUSTOMERS, initialCustomers)
  );

  const [products, setProducts] = useState<Product[]>(() =>
    loadStored<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts)
  );

  const [purchases, setPurchases] = useState<Purchase[]>(() =>
    loadStored<Purchase[]>(STORAGE_KEYS.PURCHASES, initialPurchases)
  );

  const [sales, setSales] = useState<SaleTransaction[]>(() =>
    loadStored<SaleTransaction[]>(STORAGE_KEYS.SALES, initialSales)
  );

  const [payments, setPayments] = useState<PaymentRecord[]>(() =>
    loadStored<PaymentRecord[]>(STORAGE_KEYS.PAYMENTS, initialPayments)
  );

  const [expenses, setExpenses] = useState<Expense[]>(() =>
    loadStored<Expense[]>(STORAGE_KEYS.EXPENSES, initialExpenses)
  );

  const [transfers, setTransfers] = useState<StockTransfer[]>(() =>
    loadStored<StockTransfer[]>(STORAGE_KEYS.TRANSFERS, initialTransfers)
  );

  const [salesReturns, setSalesReturns] = useState<SalesReturn[]>(() =>
    loadStored<SalesReturn[]>(STORAGE_KEYS.RETURNS, initialSalesReturns)
  );

  const [quotations, setQuotations] = useState<Quotation[]>(() =>
    loadStored<Quotation[]>(STORAGE_KEYS.QUOTATIONS, initialQuotations)
  );

  // Cloud Auth & Sync State
  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('local');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [pendingLocalRecovery, setPendingLocalRecovery] = useState<LocalRecoveryInfo | null>(null);
  const [vaultSnapshot, setVaultSnapshot] = useState<FullStoreSnapshot | null>(() => {
    try {
      const raw = localStorage.getItem(RECOVERY_VAULT_KEY);
      if (raw) return JSON.parse(raw) as FullStoreSnapshot;
    } catch {
      // ignore
    }
    return null;
  });

  const clearCloudError = () => setCloudError(null);

  // Gmail Auto-Backup Preferences & Session State (tokens strictly stay in memory, never localStorage)
  const [gmailBackupPrefs, setGmailBackupPrefs] = useState<GmailBackupPrefs>(() => {
    try {
      const raw = localStorage.getItem(GMAIL_BACKUP_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GmailBackupPrefs>;
        return {
          targetEmail:
            parsed.targetEmail && isValidBackupEmail(parsed.targetEmail)
              ? parsed.targetEmail.trim()
              : DEFAULT_GMAIL_BACKUP_EMAIL,
          autoBackupEnabled: parsed.autoBackupEnabled !== false,
          lastBackupAt: parsed.lastBackupAt || null,
          lastBackupSummary: parsed.lastBackupSummary || null,
          lastBackupTargetEmail: parsed.lastBackupTargetEmail || null,
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      targetEmail: DEFAULT_GMAIL_BACKUP_EMAIL,
      autoBackupEnabled: true,
      lastBackupAt: null,
      lastBackupSummary: null,
      lastBackupTargetEmail: null,
    };
  });
  const gmailBackupPrefsRef = useRef<GmailBackupPrefs>(gmailBackupPrefs);
  gmailBackupPrefsRef.current = gmailBackupPrefs;

  useEffect(() => {
    try {
      localStorage.setItem(GMAIL_BACKUP_PREFS_KEY, JSON.stringify(gmailBackupPrefs));
    } catch {
      // ignore
    }
  }, [gmailBackupPrefs]);

  const [gmailAuthorized, setGmailAuthorized] = useState<boolean>(() => Boolean(getGmailAccessToken()));
  const [pendingGmailBackup, setPendingGmailBackup] = useState<PendingGmailBackup | null>(null);
  const [isGmailBackupModalOpen, setIsGmailBackupModalOpen] = useState(false);
  const [gmailBackupTriggerReason, setGmailBackupTriggerReason] = useState('Manual Full Store Backup');
  const [gmailBackupSending, setGmailBackupSending] = useState(false);
  const [gmailBackupError, setGmailBackupError] = useState<string | null>(null);
  const [gmailBackupSuccessMsg, setGmailBackupSuccessMsg] = useState<string | null>(null);

  const queueGmailBackup = (reason: string) => {
    if (!gmailBackupPrefsRef.current.autoBackupEnabled) return;
    setPendingGmailBackup({ reason, queuedAt: new Date().toISOString() });
  };

  const dismissPendingGmailBackup = () => setPendingGmailBackup(null);

  const clearGmailBackupStatus = () => {
    setGmailBackupError(null);
    setGmailBackupSuccessMsg(null);
  };

  const updateGmailBackupPrefs = (
    updates: Partial<Pick<GmailBackupPrefs, 'targetEmail' | 'autoBackupEnabled'>>
  ) => {
    setGmailBackupPrefs((prev) => ({
      ...prev,
      ...(updates.targetEmail !== undefined ? { targetEmail: updates.targetEmail.trim() } : {}),
      ...(updates.autoBackupEnabled !== undefined
        ? { autoBackupEnabled: updates.autoBackupEnabled }
        : {}),
    }));
  };

  const openGmailBackupConfirm = (reason?: string) => {
    setGmailBackupError(null);
    setGmailBackupTriggerReason(
      reason || pendingGmailBackup?.reason || 'Manual Full Store Backup'
    );
    setGmailAuthorized(Boolean(getGmailAccessToken()));
    setIsGmailBackupModalOpen(true);
  };

  const closeGmailBackupConfirm = () => {
    if (gmailBackupSending) return;
    setIsGmailBackupModalOpen(false);
    setGmailBackupError(null);
  };

  // Mirror full state in ref for synchronous reads during sequential calls & cloud diffing
  const storeRef = useRef<FullStoreSnapshot>({
    settings,
    branches,
    users,
    categories,
    brands,
    currentUserId,
    language,
    suppliers,
    customers,
    products,
    purchases,
    sales,
    payments,
    expenses,
    transfers,
    salesReturns,
    quotations,
  });

  storeRef.current = {
    settings,
    branches,
    users,
    categories,
    brands,
    currentUserId,
    language,
    suppliers,
    customers,
    products,
    purchases,
    sales,
    payments,
    expenses,
    transfers,
    salesReturns,
    quotations,
  };

  // Preserve an immutable recovery vault whenever local state has real user edits
  useEffect(() => {
    if (cloudStatus === 'connecting' || pendingLocalRecovery) return;
    if (isSnapshotNonDefault(storeRef.current)) {
      try {
        localStorage.setItem(RECOVERY_VAULT_KEY, JSON.stringify(storeRef.current));
        setVaultSnapshot(storeRef.current);
      } catch {
        // ignore quota errors
      }
    }
  }, [settings, users, suppliers, customers, products, purchases, sales, quotations, expenses, cloudStatus, pendingLocalRecovery]);

  // Pre-login local snapshot stored for smart old-link recovery check
  const localSnapshotBeforeCloudRef = useRef<FullStoreSnapshot | null>(null);
  const cloudRecoveryCheckedRef = useRef<boolean>(false);
  const seedingCloudRef = useRef<boolean>(false);
  const workspaceReceivedRef = useRef<boolean>(false);
  const cloudWorkspaceMetaRef = useRef<{ shopName?: string; users?: UserAccount[] }>({});

  // Track latest cloud snapshot sets to detect local-only records
  const cloudSetsRef = useRef<{
    sales?: Set<string>;
    purchases?: Set<string>;
    products?: Set<string>;
    customers?: Set<string>;
    suppliers?: Set<string>;
    quotations?: Set<string>;
    expenses?: Set<string>;
  }>({});

  // SMS Simulator State
  const [lastSimulatedSMS, setLastSimulatedSMS] = useState<{
    phone: string;
    message: string;
    timestamp: string;
  } | null>(null);

  const clearSimulatedSMS = () => setLastSimulatedSMS(null);

  // Sync to LocalStorage ONLY when safe (do not overwrite existing localStorage while cloud recovery is pending!)
  const shouldWriteLocalCache = cloudStatus !== 'connecting' && pendingLocalRecovery === null;

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, JSON.stringify(language));
  }, [language, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
  }, [branches, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, JSON.stringify(currentUserId));
  }, [currentUserId, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.BRANDS, JSON.stringify(brands));
  }, [brands, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
  }, [suppliers, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }, [customers, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.PURCHASES, JSON.stringify(purchases));
  }, [purchases, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));
  }, [sales, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  }, [payments, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.TRANSFERS, JSON.stringify(transfers));
  }, [transfers, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify(salesReturns));
  }, [salesReturns, shouldWriteLocalCache]);

  useEffect(() => {
    if (!shouldWriteLocalCache) return;
    localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(quotations));
  }, [quotations, shouldWriteLocalCache]);

  // Helper to run cloud mutations cleanly
  const runCloudTask = (task: () => Promise<void>) => {
    if (!cloudUser) return;
    setCloudStatus('syncing');
    task()
      .then(() => {
        setCloudStatus('synced');
        setCloudError(null);
      })
      .catch((err) => {
        setCloudStatus('error');
        setCloudError(formatCloudErrorMessage(err));
      });
  };

  // Subscribe to Auth State Changes
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (!user) {
        clearCloudCreatedAtCache();
        clearGmailAccessToken();
        setGmailAuthorized(false);
        setCloudStatus('local');
        setPendingLocalRecovery(null);
        cloudRecoveryCheckedRef.current = false;
        seedingCloudRef.current = false;
        cloudSetsRef.current = {};
      } else {
        setGmailAuthorized(Boolean(getGmailAccessToken()));
      }
    });
    return () => unsubAuth();
  }, []);

  // Attach Real-Time Firestore Sync when Authenticated
  useEffect(() => {
    if (!authReady || !cloudUser) return;

    // Capture current localStorage snapshot BEFORE cloud hydrates state & back up non-default data to vault
    if (!localSnapshotBeforeCloudRef.current) {
      const snap = { ...storeRef.current };
      localSnapshotBeforeCloudRef.current = snap;
      if (isSnapshotNonDefault(snap)) {
        try {
          localStorage.setItem(RECOVERY_VAULT_KEY, JSON.stringify(snap));
          setVaultSnapshot(snap);
        } catch {
          // ignore
        }
      }
    }
    cloudRecoveryCheckedRef.current = false;
    seedingCloudRef.current = false;
    workspaceReceivedRef.current = false;
    cloudWorkspaceMetaRef.current = {};
    cloudSetsRef.current = {};
    setCloudStatus('connecting');

    const uid = cloudUser.uid;
    const email = cloudUser.email || '';

    const checkLocalRecoveryOffer = () => {
      if (cloudRecoveryCheckedRef.current || seedingCloudRef.current) return;
      const sets = cloudSetsRef.current;
      if (
        !workspaceReceivedRef.current ||
        !sets.sales ||
        !sets.products ||
        !sets.customers ||
        !sets.suppliers ||
        !sets.purchases ||
        !sets.quotations ||
        !sets.expenses
      ) {
        return;
      }

      cloudRecoveryCheckedRef.current = true;
      const localSnap = localSnapshotBeforeCloudRef.current;
      if (!localSnap) return;

      const diff = summarizeSnapshotVsTargets(
        localSnap,
        sets,
        cloudWorkspaceMetaRef.current.shopName,
        cloudWorkspaceMetaRef.current.users
      );

      if (diff) {
        setPendingLocalRecovery(diff);
      }
    };

    const unsub = subscribeToShopWorkspace(uid, {
      onWorkspace: async (ws) => {
        if (!ws) {
          // Brand new cloud account: automatically seed cloud with this browser's current data!
          if (!seedingCloudRef.current) {
            seedingCloudRef.current = true;
            setCloudStatus('syncing');
            try {
              const seedSnap = localSnapshotBeforeCloudRef.current || storeRef.current;
              await uploadStoreSnapshotToCloud(uid, email, seedSnap);
              setCloudStatus('synced');
              setPendingLocalRecovery(null);
            } catch (err) {
              setCloudStatus('error');
              setCloudError(formatCloudErrorMessage(err));
            } finally {
              seedingCloudRef.current = false;
            }
          }
          return;
        }

        workspaceReceivedRef.current = true;
        cloudWorkspaceMetaRef.current = {
          shopName: ws.settings?.shopName,
          users: ws.users,
        };

        if (ws.settings) setSettings(ws.settings);
        if (ws.branches) setBranches(ws.branches);
        if (ws.users) setUsers(ws.users);
        if (ws.categories) setCategories(ws.categories);
        if (ws.brands) setBrands(ws.brands);
        if (ws.currentUserId) setCurrentUserId(ws.currentUserId);
        if (ws.language) setLanguageState(ws.language);
        setCloudStatus('synced');
        checkLocalRecoveryOffer();
      },
      onCollection: (subcol, items) => {
        if (seedingCloudRef.current) return;
        const idSet = new Set((items as Array<{ id: string }>).map((x) => x.id));

        switch (subcol) {
          case 'suppliers':
            cloudSetsRef.current.suppliers = idSet;
            setSuppliers(sortByNewest(items as Supplier[]));
            break;
          case 'customers':
            cloudSetsRef.current.customers = idSet;
            setCustomers(sortByNewest(items as Customer[]));
            break;
          case 'products':
            cloudSetsRef.current.products = idSet;
            setProducts(sortByNewest(items as Product[]));
            break;
          case 'purchases':
            cloudSetsRef.current.purchases = idSet;
            setPurchases(sortByNewest(items as Purchase[]));
            break;
          case 'sales':
            cloudSetsRef.current.sales = idSet;
            setSales(sortByNewest(items as SaleTransaction[]));
            break;
          case 'payments':
            setPayments(sortByNewest(items as PaymentRecord[]));
            break;
          case 'expenses':
            cloudSetsRef.current.expenses = idSet;
            setExpenses(sortByNewest(items as Expense[]));
            break;
          case 'transfers':
            setTransfers(sortByNewest(items as StockTransfer[]));
            break;
          case 'salesReturns':
            setSalesReturns(sortByNewest(items as SalesReturn[]));
            break;
          case 'quotations':
            cloudSetsRef.current.quotations = idSet;
            setQuotations(sortByNewest(items as Quotation[]));
            break;
        }
        setCloudStatus('synced');
        checkLocalRecoveryOffer();
      },
      onError: (err) => {
        setCloudStatus('error');
        setCloudError(formatCloudErrorMessage(err));
      },
    });

    return () => {
      unsub();
    };
  }, [authReady, cloudUser]);

  const loginWithGoogle = async () => {
    setCloudError(null);
    const snap = { ...storeRef.current };
    localSnapshotBeforeCloudRef.current = snap;
    if (isSnapshotNonDefault(snap)) {
      try {
        localStorage.setItem(RECOVERY_VAULT_KEY, JSON.stringify(snap));
        setVaultSnapshot(snap);
      } catch {
        // ignore
      }
    }
    try {
      await signInWithGoogle();
      setGmailAuthorized(Boolean(getGmailAccessToken()));
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      const friendlyMsg = rawMsg.includes('popup-blocked')
        ? 'Browser blocked the Google login popup. Please allow popups for this site or use JSON/Transfer Code backup in Settings.'
        : rawMsg;
      setCloudError(friendlyMsg);
      throw err;
    }
  };

  const authorizeGmailForBackup = async () => {
    setGmailBackupError(null);
    try {
      await authorizeGmailBackup();
      setGmailAuthorized(Boolean(getGmailAccessToken()));
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Gmail authorization failed.';
      const friendlyMsg = rawMsg.includes('popup-blocked')
        ? 'Browser blocked the Google authorization popup. Please allow popups for this site and try again.'
        : rawMsg;
      setGmailBackupError(friendlyMsg);
      throw err;
    }
  };

  const logoutFromCloud = async () => {
    await signOutCloud();
    setGmailAuthorized(false);
    localSnapshotBeforeCloudRef.current = null;
    setPendingLocalRecovery(null);
    setCloudStatus('local');
  };

  const syncCurrentBrowserToCloud = async () => {
    if (!cloudUser) return;
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      await uploadStoreSnapshotToCloud(cloudUser.uid, cloudUser.email || '', storeRef.current, {
        replaceAllExisting: true,
      });
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudError(formatCloudErrorMessage(err));
    }
  };

  const buildMergedSnapshot = (cloudNow: FullStoreSnapshot, localSnap: FullStoreSnapshot): FullStoreSnapshot => {
    const mergeById = <T extends { id: string }>(cloudArr: T[], localArr: T[], sampleIds: Set<string>): T[] => {
      const map = new Map<string, T>();
      cloudArr.forEach((item) => map.set(item.id, item));
      localArr.forEach((item) => {
        if (!map.has(item.id) || !sampleIds.has(item.id)) {
          map.set(item.id, item);
        }
      });
      return Array.from(map.values());
    };

    const mergeConfigList = <T extends { id: string }>(cloudArr: T[], localArr: T[]): T[] => {
      const map = new Map<string, T>();
      cloudArr.forEach((item) => map.set(item.id, item));
      localArr.forEach((item) => {
        if (!map.has(item.id)) map.set(item.id, item);
      });
      return Array.from(map.values());
    };

    return {
      settings:
        localSnap.settings.shopName !== defaultSettings.shopName ||
        cloudNow.settings.shopName === defaultSettings.shopName
          ? localSnap.settings
          : cloudNow.settings,
      branches: mergeConfigList(cloudNow.branches, localSnap.branches),
      users: mergeConfigList(cloudNow.users, localSnap.users),
      categories: mergeConfigList(cloudNow.categories, localSnap.categories),
      brands: mergeConfigList(cloudNow.brands, localSnap.brands),
      currentUserId: cloudNow.currentUserId || localSnap.currentUserId,
      language: cloudNow.language || localSnap.language,
      suppliers: mergeById(cloudNow.suppliers, localSnap.suppliers, SAMPLE_IDS.suppliers),
      customers: mergeById(cloudNow.customers, localSnap.customers, SAMPLE_IDS.customers),
      products: mergeById(cloudNow.products, localSnap.products, SAMPLE_IDS.products),
      purchases: mergeById(cloudNow.purchases, localSnap.purchases, SAMPLE_IDS.purchases),
      sales: mergeById(cloudNow.sales, localSnap.sales, SAMPLE_IDS.sales),
      payments: mergeById(cloudNow.payments, localSnap.payments, SAMPLE_IDS.payments),
      expenses: mergeById(cloudNow.expenses, localSnap.expenses, SAMPLE_IDS.expenses),
      transfers: mergeById(cloudNow.transfers, localSnap.transfers, SAMPLE_IDS.transfers),
      salesReturns: mergeById(cloudNow.salesReturns, localSnap.salesReturns, SAMPLE_IDS.salesReturns),
      quotations: mergeById(cloudNow.quotations, localSnap.quotations, SAMPLE_IDS.quotations),
    };
  };

  const mergeLocalRecoveryToCloud = async () => {
    if (!cloudUser || !localSnapshotBeforeCloudRef.current) return;
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      const mergedSnapshot = buildMergedSnapshot(storeRef.current, localSnapshotBeforeCloudRef.current);
      await uploadStoreSnapshotToCloud(cloudUser.uid, cloudUser.email || '', mergedSnapshot);
      setPendingLocalRecovery(null);
      localSnapshotBeforeCloudRef.current = null;
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudError(formatCloudErrorMessage(err));
    }
  };

  const replaceCloudWithLocalRecovery = async () => {
    if (!cloudUser || !localSnapshotBeforeCloudRef.current) return;
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      const targetSnap = localSnapshotBeforeCloudRef.current;
      await uploadStoreSnapshotToCloud(cloudUser.uid, cloudUser.email || '', targetSnap, {
        replaceAllExisting: true,
      });
      setPendingLocalRecovery(null);
      localSnapshotBeforeCloudRef.current = null;
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudError(formatCloudErrorMessage(err));
    }
  };

  const dismissLocalRecovery = () => {
    setPendingLocalRecovery(null);
    localSnapshotBeforeCloudRef.current = null;
  };

  const vaultRecoveryInfo: LocalRecoveryInfo | null = vaultSnapshot
    ? summarizeSnapshotVsTargets(
        vaultSnapshot,
        {
          sales: new Set(sales.map((s) => s.id)),
          purchases: new Set(purchases.map((p) => p.id)),
          products: new Set(products.map((p) => p.id)),
          customers: new Set(customers.map((c) => c.id)),
          suppliers: new Set(suppliers.map((s) => s.id)),
          quotations: new Set(quotations.map((q) => q.id)),
          expenses: new Set(expenses.map((e) => e.id)),
        },
        settings.shopName,
        users
      )
    : null;

  const restoreFromVault = async (mode: 'merge' | 'replace') => {
    if (!vaultSnapshot) return;
    const nextSnap =
      mode === 'merge' ? buildMergedSnapshot(storeRef.current, vaultSnapshot) : vaultSnapshot;
    applyFullSnapshot(nextSnap);
    setPendingLocalRecovery(null);
  };

  // Persist root workspace helper
  const syncWorkspace = (overrides?: Partial<FullStoreSnapshot>) => {
    const s = { ...storeRef.current, ...overrides };
    storeRef.current = s;
    if (!cloudUser) return;
    runCloudTask(() =>
      saveWorkspaceToCloud(cloudUser.uid, cloudUser.email || '', {
        settings: s.settings,
        branches: s.branches,
        users: s.users,
        categories: s.categories,
        brands: s.brands,
        currentUserId: s.currentUserId,
        language: s.language,
      })
    );
  };

  const setLanguage = (lang: 'en' | 'bn') => {
    const nextSettings = { ...storeRef.current.settings, language: lang };
    setLanguageState(lang);
    setSettings(nextSettings);
    syncWorkspace({ language: lang, settings: nextSettings });
  };

  const setActiveBranchId = (branchId: string) => {
    const nextSettings = { ...storeRef.current.settings, activeBranchId: branchId };
    setSettings(nextSettings);
    syncWorkspace({ settings: nextSettings });
  };

  const switchUser = (userId: string) => {
    const found = storeRef.current.users.find((u) => u.id === userId);
    if (found) {
      setCurrentUserId(found.id);
      syncWorkspace({ currentUserId: found.id });
    }
  };

  const addUser = (userData: Omit<UserAccount, 'id'>): UserAccount => {
    const newUser: UserAccount = {
      ...userData,
      id: uniqueId('usr'),
      name: userData.name.trim(),
      pin: userData.pin || '0000',
    };
    const nextUsers = [...storeRef.current.users, newUser];
    setUsers(nextUsers);
    syncWorkspace({ users: nextUsers });
    return newUser;
  };

  const updateUser = (id: string, updates: Partial<UserAccount>) => {
    const nextUsers = storeRef.current.users.map((u) => (u.id === id ? { ...u, ...updates } : u));
    setUsers(nextUsers);
    syncWorkspace({ users: nextUsers });
  };

  const deleteUser = (id: string) => {
    const prev = storeRef.current.users;
    if (prev.length <= 1) return;
    const remaining = prev.filter((u) => u.id !== id);
    let nextCurId = storeRef.current.currentUserId;
    if (nextCurId === id && remaining.length > 0) {
      nextCurId = remaining[0].id;
      setCurrentUserId(nextCurId);
    }
    setUsers(remaining);
    syncWorkspace({ users: remaining, currentUserId: nextCurId });
  };

  // Settings update
  const updateSettings = (newSettings: ShopSettings) => {
    setSettings(newSettings);
    syncWorkspace({ settings: newSettings });
    queueGmailBackup('Store Settings Updated');
  };

  // Categories
  const addCategory = (name: string, description?: string): Category => {
    const newCat: Category = {
      id: uniqueId('cat'),
      name,
      description,
      itemCount: 0,
    };
    const nextCats = [...storeRef.current.categories, newCat];
    setCategories(nextCats);
    syncWorkspace({ categories: nextCats });
    return newCat;
  };

  const updateCategory = (id: string, name: string, description?: string) => {
    const nextCats = storeRef.current.categories.map((c) =>
      c.id === id ? { ...c, name, description } : c
    );
    setCategories(nextCats);
    syncWorkspace({ categories: nextCats });
  };

  const deleteCategory = (id: string) => {
    const nextCats = storeRef.current.categories.filter((c) => c.id !== id);
    setCategories(nextCats);
    syncWorkspace({ categories: nextCats });
  };

  // Brands
  const addBrand = (name: string, country?: string): Brand => {
    const newBrand: Brand = {
      id: uniqueId('br'),
      name,
      country,
    };
    const nextBrands = [...storeRef.current.brands, newBrand];
    setBrands(nextBrands);
    syncWorkspace({ brands: nextBrands });
    return newBrand;
  };

  const updateBrand = (id: string, name: string, country?: string) => {
    const nextBrands = storeRef.current.brands.map((b) =>
      b.id === id ? { ...b, name, country } : b
    );
    setBrands(nextBrands);
    syncWorkspace({ brands: nextBrands });
  };

  const deleteBrand = (id: string) => {
    const nextBrands = storeRef.current.brands.filter((b) => b.id !== id);
    setBrands(nextBrands);
    syncWorkspace({ brands: nextBrands });
  };

  // Suppliers & Supplier Ledger
  const addSupplier = (
    supplierData: Omit<Supplier, 'id' | 'totalPurchased' | 'totalPaid' | 'createdAt'>
  ): Supplier => {
    const newSupplier: Supplier = {
      ...supplierData,
      id: uniqueId('sup'),
      totalPurchased: 0,
      totalPaid: 0,
      dueAmount: supplierData.dueAmount || 0,
      createdAt: new Date().toISOString(),
      ledger: supplierData.dueAmount
        ? [
            {
              id: uniqueId('sled'),
              date: new Date().toISOString(),
              type: 'opening_balance',
              refNo: 'OPENING',
              description: 'Initial supplier opening due balance',
              debit: 0,
              credit: supplierData.dueAmount,
              balance: supplierData.dueAmount,
            },
          ]
        : [],
    };
    const nextSuppliers = [newSupplier, ...storeRef.current.suppliers];
    storeRef.current = { ...storeRef.current, suppliers: nextSuppliers };
    setSuppliers(nextSuppliers);
    if (cloudUser) {
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'suppliers', newSupplier as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup(`New Supplier Added (${newSupplier.name})`);
    return newSupplier;
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    let updatedItem: Supplier | undefined;
    const nextSuppliers = storeRef.current.suppliers.map((s) => {
      if (s.id === id) {
        updatedItem = { ...s, ...updates };
        return updatedItem;
      }
      return s;
    });
    storeRef.current = { ...storeRef.current, suppliers: nextSuppliers };
    setSuppliers(nextSuppliers);
    if (cloudUser && updatedItem) {
      const target = updatedItem;
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'suppliers', target as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup('Supplier Updated');
  };

  const deleteSupplier = (id: string) => {
    const nextSuppliers = storeRef.current.suppliers.filter((s) => s.id !== id);
    storeRef.current = { ...storeRef.current, suppliers: nextSuppliers };
    setSuppliers(nextSuppliers);
    if (cloudUser) {
      runCloudTask(() => deleteSubdocFromCloud(cloudUser.uid, 'suppliers', id));
    }
    queueGmailBackup('Supplier Removed');
  };

  const recordSupplierPayment = (
    supplierId: string,
    amount: number,
    paymentMethod: string,
    note?: string
  ) => {
    let updatedSup: Supplier | undefined;
    const nextSuppliers = storeRef.current.suppliers.map((s) => {
      if (s.id === supplierId) {
        const newDue = Math.max(0, s.dueAmount - amount);
        const newPaid = s.totalPaid + amount;
        const ledgerEntry: SupplierLedgerEntry = {
          id: uniqueId('sled'),
          date: new Date().toISOString(),
          type: 'payment_made',
          refNo: `PAY-SUP-${Date.now().toString().slice(-4)}`,
          description: note ? `Payment: ${note}` : `Due settlement paid via ${paymentMethod}`,
          debit: amount,
          credit: 0,
          balance: newDue,
        };
        updatedSup = {
          ...s,
          totalPaid: newPaid,
          dueAmount: newDue,
          ledger: [...(s.ledger || []), ledgerEntry],
        };
        return updatedSup;
      }
      return s;
    });

    storeRef.current = { ...storeRef.current, suppliers: nextSuppliers };
    setSuppliers(nextSuppliers);

    let pRecord: PaymentRecord | undefined;
    if (updatedSup) {
      pRecord = {
        id: uniqueId('pay'),
        date: new Date().toISOString(),
        type: 'supplier_due_paid',
        partyType: 'supplier',
        partyId: updatedSup.id,
        partyName: updatedSup.name,
        partyPhone: updatedSup.phone,
        amount,
        paymentMethod: paymentMethod as PaymentMethodType,
        note: note || `Due settlement for supplier ${updatedSup.name}`,
      };
      const nextPayments = [pRecord, ...storeRef.current.payments];
      storeRef.current = { ...storeRef.current, payments: nextPayments };
      setPayments(nextPayments);
    }

    if (cloudUser && updatedSup) {
      const upserts: Array<{ subcol: 'suppliers' | 'payments'; item: Record<string, unknown> }> = [
        { subcol: 'suppliers', item: updatedSup as unknown as Record<string, unknown> },
      ];
      if (pRecord) {
        upserts.push({ subcol: 'payments', item: pRecord as unknown as Record<string, unknown> });
      }
      runCloudTask(() => commitCloudChanges(cloudUser.uid, { upserts }));
    }
    queueGmailBackup(`Supplier Payment (${updatedSup?.name || 'Supplier'})`);
  };

  // Customers & Customer Ledger
  const addCustomer = (
    customerData: Omit<Customer, 'id' | 'totalSpent' | 'totalOrders' | 'dueAmount' | 'createdAt'>
  ): Customer => {
    const newCustomer: Customer = {
      ...customerData,
      id: uniqueId('cust'),
      totalSpent: 0,
      totalOrders: 0,
      dueAmount: 0,
      createdAt: new Date().toISOString(),
      ledger: [],
    };
    const nextCustomers = [newCustomer, ...storeRef.current.customers];
    storeRef.current = { ...storeRef.current, customers: nextCustomers };
    setCustomers(nextCustomers);
    if (cloudUser) {
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'customers', newCustomer as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup(`New Customer (${newCustomer.name})`);
    return newCustomer;
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    let updatedCust: Customer | undefined;
    const nextCustomers = storeRef.current.customers.map((c) => {
      if (c.id === id) {
        updatedCust = { ...c, ...updates };
        return updatedCust;
      }
      return c;
    });
    storeRef.current = { ...storeRef.current, customers: nextCustomers };
    setCustomers(nextCustomers);
    if (cloudUser && updatedCust) {
      const target = updatedCust;
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'customers', target as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup('Customer Updated');
  };

  const deleteCustomer = (id: string) => {
    const nextCustomers = storeRef.current.customers.filter((c) => c.id !== id);
    storeRef.current = { ...storeRef.current, customers: nextCustomers };
    setCustomers(nextCustomers);
    if (cloudUser) {
      runCloudTask(() => deleteSubdocFromCloud(cloudUser.uid, 'customers', id));
    }
    queueGmailBackup('Customer Removed');
  };

  // Products
  const addProduct = (productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Product => {
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...productData,
      id: uniqueId('prod'),
      createdAt: now,
      updatedAt: now,
    };
    const nextProducts = [newProduct, ...storeRef.current.products];
    storeRef.current = { ...storeRef.current, products: nextProducts };
    setProducts(nextProducts);
    if (cloudUser) {
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'products', newProduct as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup(`New Product (${newProduct.name})`);
    return newProduct;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    let updatedProd: Product | undefined;
    const nextProducts = storeRef.current.products.map((p) => {
      if (p.id === id) {
        updatedProd = { ...p, ...updates, updatedAt: new Date().toISOString() };
        return updatedProd;
      }
      return p;
    });
    storeRef.current = { ...storeRef.current, products: nextProducts };
    setProducts(nextProducts);
    if (cloudUser && updatedProd) {
      const target = updatedProd;
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'products', target as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup('Product Updated');
  };

  const deleteProduct = (id: string) => {
    const nextProducts = storeRef.current.products.filter((p) => p.id !== id);
    storeRef.current = { ...storeRef.current, products: nextProducts };
    setProducts(nextProducts);
    if (cloudUser) {
      runCloudTask(() => deleteSubdocFromCloud(cloudUser.uid, 'products', id));
    }
    queueGmailBackup('Product Removed');
  };

  const adjustStock = (id: string, quantityDelta: number) => {
    let updatedProd: Product | undefined;
    const nextProducts = storeRef.current.products.map((p) => {
      if (p.id === id) {
        const newStock = Math.max(0, p.stock + quantityDelta);
        updatedProd = { ...p, stock: newStock, updatedAt: new Date().toISOString() };
        return updatedProd;
      }
      return p;
    });
    storeRef.current = { ...storeRef.current, products: nextProducts };
    setProducts(nextProducts);
    if (cloudUser && updatedProd) {
      const target = updatedProd;
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'products', target as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup('Stock Adjusted');
  };

  // Purchases & Supplier mapping
  const recordPurchase = (
    purchaseData: Omit<Purchase, 'id' | 'invoiceNo'> & { invoiceNo?: string }
  ): Purchase => {
    const customInvoice = purchaseData.invoiceNo?.trim();
    const invoiceNo =
      customInvoice || `PUR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newPurchase: Purchase = {
      ...purchaseData,
      id: uniqueId('po'),
      invoiceNo,
      branchId: purchaseData.branchId || activeBranch.id,
    };

    const nextPurchases = [newPurchase, ...storeRef.current.purchases];

    // Increase stock, update prices, and append serials
    const itemMap = new Map<
      string,
      { quantity: number; unitCost: number; sellingPrice?: number; serialNumbers?: string[] }
    >();
    newPurchase.items.forEach((item) => {
      const existing = itemMap.get(item.productId);
      itemMap.set(item.productId, {
        quantity: (existing?.quantity || 0) + item.quantity,
        unitCost: item.unitCost,
        sellingPrice: item.sellingPrice,
        serialNumbers: [...(existing?.serialNumbers || []), ...(item.serialNumbers || [])],
      });
    });

    const modifiedProducts: Product[] = [];
    const nextProducts = storeRef.current.products.map((p) => {
      if (itemMap.has(p.id)) {
        const info = itemMap.get(p.id)!;
        const existingSerials = p.serialNumbers || [];
        const newSerials = (info.serialNumbers || []).filter((sn) => sn && sn.trim().length > 0);
        const updated: Product = {
          ...p,
          stock: p.stock + info.quantity,
          buyingPrice: info.unitCost || p.buyingPrice,
          sellingPrice:
            info.sellingPrice && info.sellingPrice > 0 ? info.sellingPrice : p.sellingPrice,
          serialNumbers: [...existingSerials, ...newSerials],
          updatedAt: new Date().toISOString(),
        };
        modifiedProducts.push(updated);
        return updated;
      }
      return p;
    });

    // Update supplier total, due, ledger
    let modifiedSupplier: Supplier | undefined;
    const nextSuppliers = storeRef.current.suppliers.map((s) => {
      if (s.id === newPurchase.supplierId) {
        const newDue = s.dueAmount + newPurchase.dueAmount;
        const ledgerEntry: SupplierLedgerEntry = {
          id: uniqueId('sled'),
          date: newPurchase.date,
          type: 'purchase_invoice',
          refNo: newPurchase.invoiceNo,
          description: `Purchase Invoice: ${newPurchase.items
            .map((i) => `${i.productName} (x${i.quantity})`)
            .join(', ')}`,
          debit: newPurchase.paidAmount,
          credit: newPurchase.totalAmount,
          balance: newDue,
        };
        modifiedSupplier = {
          ...s,
          totalPurchased: s.totalPurchased + newPurchase.totalAmount,
          totalPaid: s.totalPaid + newPurchase.paidAmount,
          dueAmount: newDue,
          ledger: [...(s.ledger || []), ledgerEntry],
        };
        return modifiedSupplier;
      }
      return s;
    });

    // Payment log if paid > 0
    let pRecord: PaymentRecord | undefined;
    let nextPayments = storeRef.current.payments;
    if (newPurchase.paidAmount > 0) {
      pRecord = {
        id: uniqueId('pay'),
        date: new Date().toISOString(),
        type: 'supplier_due_paid',
        refInvoiceNo: newPurchase.invoiceNo,
        partyType: 'supplier',
        partyId: newPurchase.supplierId,
        partyName: newPurchase.supplierName,
        amount: newPurchase.paidAmount,
        paymentMethod: newPurchase.paymentMethod as PaymentMethodType,
        note: `Payment for purchase order ${newPurchase.invoiceNo}`,
      };
      nextPayments = [pRecord, ...nextPayments];
    }

    storeRef.current = {
      ...storeRef.current,
      purchases: nextPurchases,
      products: nextProducts,
      suppliers: nextSuppliers,
      payments: nextPayments,
    };
    setPurchases(nextPurchases);
    setProducts(nextProducts);
    setSuppliers(nextSuppliers);
    if (pRecord) setPayments(nextPayments);

    if (cloudUser) {
      const upserts: Array<{
        subcol: 'purchases' | 'products' | 'suppliers' | 'payments';
        item: Record<string, unknown>;
      }> = [{ subcol: 'purchases', item: newPurchase as unknown as Record<string, unknown> }];
      modifiedProducts.forEach((p) =>
        upserts.push({ subcol: 'products', item: p as unknown as Record<string, unknown> })
      );
      if (modifiedSupplier) {
        upserts.push({
          subcol: 'suppliers',
          item: modifiedSupplier as unknown as Record<string, unknown>,
        });
      }
      if (pRecord) {
        upserts.push({ subcol: 'payments', item: pRecord as unknown as Record<string, unknown> });
      }
      runCloudTask(() => commitCloudChanges(cloudUser.uid, { upserts }));
    }

    queueGmailBackup(`New Purchase (${newPurchase.invoiceNo})`);
    return newPurchase;
  };

  // Record Sale / POS Checkout
  const recordSale = (saleData: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    items: SaleItem[];
    subtotal: number;
    discountAmount: number;
    discountPercent: number;
    taxAmount: number;
    grandTotal: number;
    paidAmount: number;
    dueAmount: number;
    paymentMethod: PaymentMethodType;
    cashierNote?: string;
    date?: string;
    soldBy?: string;
    sendSms?: boolean;
  }): SaleTransaction => {
    const invoiceNo = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = saleData.date || new Date().toISOString();
    const { sendSms, ...salePayload } = saleData;

    const newSale: SaleTransaction = {
      ...salePayload,
      id: uniqueId('sale'),
      invoiceNo,
      date: nowIso,
      status: saleData.dueAmount <= 0.01 ? 'Paid' : 'Partial',
      branchId: activeBranch.id,
      soldBy: saleData.soldBy || currentUser.name,
    };

    const nextSales = [newSale, ...storeRef.current.sales];

    // Deduct sold items from stock & remove sold serials
    const deductMap = new Map<string, { quantity: number; soldSerials: string[] }>();
    newSale.items.forEach((item) => {
      const itemSerials: string[] = [];
      if (item.serialNumber && item.serialNumber.trim()) {
        itemSerials.push(item.serialNumber.trim());
      }
      if (item.serialNumbers && item.serialNumbers.length > 0) {
        item.serialNumbers.forEach((sn) => {
          if (sn && sn.trim() && !itemSerials.includes(sn.trim())) {
            itemSerials.push(sn.trim());
          }
        });
      }
      const existing = deductMap.get(item.productId) || { quantity: 0, soldSerials: [] };
      deductMap.set(item.productId, {
        quantity: existing.quantity + item.quantity,
        soldSerials: [...existing.soldSerials, ...itemSerials],
      });
    });

    const modifiedProducts: Product[] = [];
    const nextProducts = storeRef.current.products.map((p) => {
      if (deductMap.has(p.id)) {
        const { quantity, soldSerials } = deductMap.get(p.id)!;
        const remainingSerials = (p.serialNumbers || []).filter((sn) => !soldSerials.includes(sn));
        const updated: Product = {
          ...p,
          stock: Math.max(0, p.stock - quantity),
          serialNumbers: remainingSerials,
          updatedAt: new Date().toISOString(),
        };
        modifiedProducts.push(updated);
        return updated;
      }
      return p;
    });

    // Payment log if paid > 0
    let pRecord: PaymentRecord | undefined;
    let nextPayments = storeRef.current.payments;
    if (newSale.paidAmount > 0) {
      pRecord = {
        id: uniqueId('pay'),
        date: newSale.date,
        type: 'customer_due_received',
        refInvoiceNo: newSale.invoiceNo,
        partyType: 'customer',
        partyName: newSale.customerName,
        partyPhone: newSale.customerPhone,
        amount: newSale.paidAmount,
        paymentMethod: newSale.paymentMethod,
        note: `POS Sale Settlement (${newSale.invoiceNo})`,
      };
      nextPayments = [pRecord, ...nextPayments];
    }

    // Customer update / create
    let affectedCustomer: Customer;
    const prevCustomers = storeRef.current.customers;
    const existingCust = prevCustomers.find(
      (c) =>
        c.phone.trim() === newSale.customerPhone.trim() ||
        c.name.toLowerCase() === newSale.customerName.toLowerCase()
    );

    const ledgerEntry: CustomerLedgerEntry = {
      id: uniqueId('cled'),
      date: newSale.date,
      type: 'sale_invoice',
      refNo: newSale.invoiceNo,
      description: `Sale: ${newSale.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}`,
      debit: newSale.grandTotal,
      credit: newSale.paidAmount,
      balance: (existingCust ? existingCust.dueAmount : 0) + newSale.dueAmount,
    };

    let nextCustomers: Customer[];
    if (existingCust) {
      affectedCustomer = {
        ...existingCust,
        name: newSale.customerName || existingCust.name,
        email: newSale.customerEmail || existingCust.email,
        totalSpent: existingCust.totalSpent + newSale.grandTotal,
        totalOrders: existingCust.totalOrders + 1,
        dueAmount: existingCust.dueAmount + newSale.dueAmount,
        ledger: [...(existingCust.ledger || []), ledgerEntry],
      };
      nextCustomers = prevCustomers.map((c) =>
        c.id === existingCust.id ? affectedCustomer : c
      );
    } else {
      affectedCustomer = {
        id: uniqueId('cust'),
        name: newSale.customerName,
        phone: newSale.customerPhone,
        email: newSale.customerEmail,
        totalSpent: newSale.grandTotal,
        totalOrders: 1,
        dueAmount: newSale.dueAmount,
        createdAt: newSale.date,
        ledger: [ledgerEntry],
      };
      nextCustomers = [affectedCustomer, ...prevCustomers];
    }

    storeRef.current = {
      ...storeRef.current,
      sales: nextSales,
      products: nextProducts,
      payments: nextPayments,
      customers: nextCustomers,
    };
    setSales(nextSales);
    setProducts(nextProducts);
    if (pRecord) setPayments(nextPayments);
    setCustomers(nextCustomers);

    if (cloudUser) {
      const upserts: Array<{
        subcol: 'sales' | 'products' | 'payments' | 'customers';
        item: Record<string, unknown>;
      }> = [
        { subcol: 'sales', item: newSale as unknown as Record<string, unknown> },
        { subcol: 'customers', item: affectedCustomer as unknown as Record<string, unknown> },
      ];
      modifiedProducts.forEach((p) =>
        upserts.push({ subcol: 'products', item: p as unknown as Record<string, unknown> })
      );
      if (pRecord) {
        upserts.push({ subcol: 'payments', item: pRecord as unknown as Record<string, unknown> });
      }
      runCloudTask(() => commitCloudChanges(cloudUser.uid, { upserts }));
    }

    // Automated simulated SMS dispatch
    const shouldSendSms = sendSms !== undefined ? sendSms : settings.smsSimulationEnabled;
    if (shouldSendSms) {
      const smsText = `Dear ${newSale.customerName}, thanks for choosing ${settings.shopName}! Invoice: #${newSale.invoiceNo}. Total: ${settings.currencySymbol}${newSale.grandTotal.toLocaleString()}. Paid: ${settings.currencySymbol}${newSale.paidAmount.toLocaleString()}${newSale.dueAmount > 0 ? `, Due: ${settings.currencySymbol}${newSale.dueAmount.toLocaleString()}` : ''}. Retain slip for warranty claims. Helpline: ${settings.phone}`;
      setLastSimulatedSMS({
        phone: newSale.customerPhone,
        message: smsText,
        timestamp: new Date().toLocaleTimeString(),
      });
    }

    queueGmailBackup(`New Sale (${newSale.invoiceNo})`);
    return newSale;
  };

  // Update Existing Sale Invoice
  const updateSale = (
    saleId: string,
    updates: {
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      date: string;
      items: SaleItem[];
      subtotal: number;
      discountAmount: number;
      discountPercent: number;
      taxAmount: number;
      grandTotal: number;
      paidAmount: number;
      dueAmount: number;
      paymentMethod: PaymentMethodType;
      cashierNote?: string;
      soldBy?: string;
    }
  ): SaleTransaction | undefined => {
    const oldSale = storeRef.current.sales.find((s) => s.id === saleId);
    if (!oldSale) return undefined;

    const newSale: SaleTransaction = {
      ...oldSale,
      ...updates,
      id: oldSale.id,
      invoiceNo: oldSale.invoiceNo,
      status: updates.dueAmount <= 0.01 ? 'Paid' : 'Partial',
    };

    const nextSales = storeRef.current.sales.map((s) => (s.id === saleId ? newSale : s));

    // Reconcile product stock & serial numbers
    const extractSerials = (items: SaleItem[]) => {
      const map = new Map<string, { quantity: number; serials: string[] }>();
      items.forEach((item) => {
        const list: string[] = [];
        if (item.serialNumber?.trim()) list.push(item.serialNumber.trim());
        item.serialNumbers?.forEach((sn) => {
          if (sn?.trim() && !list.includes(sn.trim())) list.push(sn.trim());
        });
        const prevEntry = map.get(item.productId) || { quantity: 0, serials: [] };
        map.set(item.productId, {
          quantity: prevEntry.quantity + item.quantity,
          serials: [...prevEntry.serials, ...list],
        });
      });
      return map;
    };

    const restoreMap = extractSerials(oldSale.items);
    const deductMap = extractSerials(newSale.items);

    const modifiedProducts: Product[] = [];
    const nextProducts = storeRef.current.products.map((p) => {
      const restored = restoreMap.get(p.id);
      const deducted = deductMap.get(p.id);
      if (!restored && !deducted) return p;

      const nextStock = Math.max(
        0,
        p.stock + (restored?.quantity || 0) - (deducted?.quantity || 0)
      );
      const serialSet = new Set(p.serialNumbers || []);
      restored?.serials.forEach((sn) => serialSet.add(sn));
      deducted?.serials.forEach((sn) => serialSet.delete(sn));

      const updated: Product = {
        ...p,
        stock: nextStock,
        serialNumbers: Array.from(serialSet),
        updatedAt: new Date().toISOString(),
      };
      modifiedProducts.push(updated);
      return updated;
    });

    // Reconcile payment record
    const deletedPaymentIds = storeRef.current.payments
      .filter((p) => p.refInvoiceNo === oldSale.invoiceNo && p.type === 'customer_due_received')
      .map((p) => p.id);
    const withoutOldPayments = storeRef.current.payments.filter(
      (p) => !(p.refInvoiceNo === oldSale.invoiceNo && p.type === 'customer_due_received')
    );

    let newPaymentRecord: PaymentRecord | undefined;
    let nextPayments = withoutOldPayments;
    if (newSale.paidAmount > 0) {
      newPaymentRecord = {
        id: uniqueId('pay'),
        date: newSale.date,
        type: 'customer_due_received',
        refInvoiceNo: newSale.invoiceNo,
        partyType: 'customer',
        partyName: newSale.customerName,
        partyPhone: newSale.customerPhone,
        amount: newSale.paidAmount,
        paymentMethod: newSale.paymentMethod,
        note: `POS Sale Settlement (${newSale.invoiceNo})`,
      };
      nextPayments = [newPaymentRecord, ...withoutOldPayments];
    }

    // Reconcile customer balances & ledger
    const matchesCustomer = (c: Customer, name: string, phone: string) =>
      (phone.trim() !== 'N/A' && phone.trim() !== '' && c.phone.trim() === phone.trim()) ||
      c.name.toLowerCase() === name.trim().toLowerCase();

    const modifiedCustomers: Customer[] = [];
    const sameCustomer =
      oldSale.customerName.trim().toLowerCase() === newSale.customerName.trim().toLowerCase() &&
      oldSale.customerPhone.trim() === newSale.customerPhone.trim();

    let nextCustomers: Customer[];
    if (sameCustomer) {
      nextCustomers = storeRef.current.customers.map((c) => {
        if (!matchesCustomer(c, oldSale.customerName, oldSale.customerPhone)) return c;
        const nextDue = Math.max(0, c.dueAmount + (newSale.dueAmount - oldSale.dueAmount));
        const nextSpent = Math.max(0, c.totalSpent + (newSale.grandTotal - oldSale.grandTotal));
        const updatedEntry: CustomerLedgerEntry = {
          id: uniqueId('cled'),
          date: newSale.date,
          type: 'sale_invoice',
          refNo: newSale.invoiceNo,
          description: `Sale: ${newSale.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}`,
          debit: newSale.grandTotal,
          credit: newSale.paidAmount,
          balance: nextDue,
        };
        const hasEntry = (c.ledger || []).some((l) => l.refNo === newSale.invoiceNo);
        const nextLedger = hasEntry
          ? (c.ledger || []).map((l) => (l.refNo === newSale.invoiceNo ? updatedEntry : l))
          : [...(c.ledger || []), updatedEntry];

        const updated: Customer = {
          ...c,
          name: newSale.customerName || c.name,
          email: newSale.customerEmail || c.email,
          totalSpent: nextSpent,
          dueAmount: nextDue,
          ledger: nextLedger,
        };
        modifiedCustomers.push(updated);
        return updated;
      });
    } else {
      nextCustomers = storeRef.current.customers.map((c) => {
        if (!matchesCustomer(c, oldSale.customerName, oldSale.customerPhone)) return c;
        const reversed: Customer = {
          ...c,
          totalSpent: Math.max(0, c.totalSpent - oldSale.grandTotal),
          totalOrders: Math.max(0, c.totalOrders - 1),
          dueAmount: Math.max(0, c.dueAmount - oldSale.dueAmount),
          ledger: (c.ledger || []).filter((l) => l.refNo !== oldSale.invoiceNo),
        };
        modifiedCustomers.push(reversed);
        return reversed;
      });

      const targetExisting = nextCustomers.find((c) =>
        matchesCustomer(c, newSale.customerName, newSale.customerPhone)
      );

      const newLedgerEntry: CustomerLedgerEntry = {
        id: uniqueId('cled'),
        date: newSale.date,
        type: 'sale_invoice',
        refNo: newSale.invoiceNo,
        description: `Sale: ${newSale.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}`,
        debit: newSale.grandTotal,
        credit: newSale.paidAmount,
        balance: (targetExisting ? targetExisting.dueAmount : 0) + newSale.dueAmount,
      };

      if (targetExisting) {
        nextCustomers = nextCustomers.map((c) => {
          if (c.id !== targetExisting.id) return c;
          const updatedTarget: Customer = {
            ...c,
            totalSpent: c.totalSpent + newSale.grandTotal,
            totalOrders: c.totalOrders + 1,
            dueAmount: c.dueAmount + newSale.dueAmount,
            ledger: [...(c.ledger || []), newLedgerEntry],
          };
          modifiedCustomers.push(updatedTarget);
          return updatedTarget;
        });
      } else {
        const createdCust: Customer = {
          id: uniqueId('cust'),
          name: newSale.customerName,
          phone: newSale.customerPhone,
          email: newSale.customerEmail,
          totalSpent: newSale.grandTotal,
          totalOrders: 1,
          dueAmount: newSale.dueAmount,
          createdAt: newSale.date,
          ledger: [newLedgerEntry],
        };
        modifiedCustomers.push(createdCust);
        nextCustomers = [createdCust, ...nextCustomers];
      }
    }

    storeRef.current = {
      ...storeRef.current,
      sales: nextSales,
      products: nextProducts,
      payments: nextPayments,
      customers: nextCustomers,
    };
    setSales(nextSales);
    setProducts(nextProducts);
    setPayments(nextPayments);
    setCustomers(nextCustomers);

    if (cloudUser) {
      const upserts: Array<{
        subcol: 'sales' | 'products' | 'payments' | 'customers';
        item: Record<string, unknown>;
      }> = [{ subcol: 'sales', item: newSale as unknown as Record<string, unknown> }];
      modifiedProducts.forEach((p) =>
        upserts.push({ subcol: 'products', item: p as unknown as Record<string, unknown> })
      );
      modifiedCustomers.forEach((c) =>
        upserts.push({ subcol: 'customers', item: c as unknown as Record<string, unknown> })
      );
      if (newPaymentRecord) {
        upserts.push({
          subcol: 'payments',
          item: newPaymentRecord as unknown as Record<string, unknown>,
        });
      }
      const deletes = deletedPaymentIds.map((pid) => ({
        subcol: 'payments' as const,
        id: pid,
      }));
      runCloudTask(() => commitCloudChanges(cloudUser.uid, { upserts, deletes }));
    }

    queueGmailBackup(`Sale Updated (${newSale.invoiceNo})`);
    return newSale;
  };

  // Delete Sale Invoice
  const deleteSale = (saleId: string) => {
    const targetSale = storeRef.current.sales.find((s) => s.id === saleId);
    if (!targetSale) return;

    const nextSales = storeRef.current.sales.filter((s) => s.id !== saleId);

    const restoreMap = new Map<string, { quantity: number; serials: string[] }>();
    targetSale.items.forEach((item) => {
      const list: string[] = [];
      if (item.serialNumber?.trim()) list.push(item.serialNumber.trim());
      item.serialNumbers?.forEach((sn) => {
        if (sn?.trim() && !list.includes(sn.trim())) list.push(sn.trim());
      });
      const existing = restoreMap.get(item.productId) || { quantity: 0, serials: [] };
      restoreMap.set(item.productId, {
        quantity: existing.quantity + item.quantity,
        serials: [...existing.serials, ...list],
      });
    });

    const modifiedProducts: Product[] = [];
    const nextProducts = storeRef.current.products.map((p) => {
      const restore = restoreMap.get(p.id);
      if (!restore) return p;
      const serialSet = new Set(p.serialNumbers || []);
      restore.serials.forEach((sn) => serialSet.add(sn));
      const updated: Product = {
        ...p,
        stock: p.stock + restore.quantity,
        serialNumbers: Array.from(serialSet),
        updatedAt: new Date().toISOString(),
      };
      modifiedProducts.push(updated);
      return updated;
    });

    const deletedPaymentIds = storeRef.current.payments
      .filter((p) => p.refInvoiceNo === targetSale.invoiceNo && p.type === 'customer_due_received')
      .map((p) => p.id);
    const nextPayments = storeRef.current.payments.filter(
      (p) => !(p.refInvoiceNo === targetSale.invoiceNo && p.type === 'customer_due_received')
    );

    const modifiedCustomers: Customer[] = [];
    const nextCustomers = storeRef.current.customers.map((c) => {
      const matches =
        (targetSale.customerPhone.trim() !== 'N/A' &&
          targetSale.customerPhone.trim() !== '' &&
          c.phone.trim() === targetSale.customerPhone.trim()) ||
        c.name.toLowerCase() === targetSale.customerName.trim().toLowerCase();

      if (!matches) return c;
      const updated: Customer = {
        ...c,
        totalSpent: Math.max(0, c.totalSpent - targetSale.grandTotal),
        totalOrders: Math.max(0, c.totalOrders - 1),
        dueAmount: Math.max(0, c.dueAmount - targetSale.dueAmount),
        ledger: (c.ledger || []).filter((l) => l.refNo !== targetSale.invoiceNo),
      };
      modifiedCustomers.push(updated);
      return updated;
    });

    storeRef.current = {
      ...storeRef.current,
      sales: nextSales,
      products: nextProducts,
      payments: nextPayments,
      customers: nextCustomers,
    };
    setSales(nextSales);
    setProducts(nextProducts);
    setPayments(nextPayments);
    setCustomers(nextCustomers);

    if (cloudUser) {
      const upserts: Array<{
        subcol: 'products' | 'customers';
        item: Record<string, unknown>;
      }> = [];
      modifiedProducts.forEach((p) =>
        upserts.push({ subcol: 'products', item: p as unknown as Record<string, unknown> })
      );
      modifiedCustomers.forEach((c) =>
        upserts.push({ subcol: 'customers', item: c as unknown as Record<string, unknown> })
      );
      const deletes: Array<{ subcol: 'sales' | 'payments'; id: string }> = [
        { subcol: 'sales', id: saleId },
        ...deletedPaymentIds.map((pid) => ({ subcol: 'payments' as const, id: pid })),
      ];
      runCloudTask(() => commitCloudChanges(cloudUser.uid, { upserts, deletes }));
    }
    queueGmailBackup(`Sale Deleted (${targetSale.invoiceNo})`);
  };

  // Record Customer Due Payment
  const recordCustomerPayment = (
    customerPhone: string,
    customerName: string,
    amount: number,
    paymentMethod: PaymentMethodType,
    note?: string
  ) => {
    const modifiedCustomers: Customer[] = [];
    const nextCustomers = storeRef.current.customers.map((c) => {
      if (
        c.phone.trim() === customerPhone.trim() ||
        c.name.toLowerCase() === customerName.toLowerCase()
      ) {
        const newDue = Math.max(0, c.dueAmount - amount);
        const ledgerEntry: CustomerLedgerEntry = {
          id: uniqueId('cled'),
          date: new Date().toISOString(),
          type: 'payment_received',
          refNo: `PAY-CUST-${Date.now().toString().slice(-4)}`,
          description: note
            ? `Due Paid: ${note}`
            : `Customer balance payment via ${paymentMethod}`,
          debit: 0,
          credit: amount,
          balance: newDue,
        };
        const updated: Customer = {
          ...c,
          dueAmount: newDue,
          ledger: [...(c.ledger || []), ledgerEntry],
        };
        modifiedCustomers.push(updated);
        return updated;
      }
      return c;
    });

    const pRecord: PaymentRecord = {
      id: uniqueId('pay'),
      date: new Date().toISOString(),
      type: 'customer_due_received',
      partyType: 'customer',
      partyName: customerName,
      partyPhone: customerPhone,
      amount,
      paymentMethod,
      note: note || `Due payment received from ${customerName}`,
    };
    const nextPayments = [pRecord, ...storeRef.current.payments];

    storeRef.current = {
      ...storeRef.current,
      customers: nextCustomers,
      payments: nextPayments,
    };
    setCustomers(nextCustomers);
    setPayments(nextPayments);

    if (cloudUser) {
      const upserts: Array<{
        subcol: 'customers' | 'payments';
        item: Record<string, unknown>;
      }> = [{ subcol: 'payments', item: pRecord as unknown as Record<string, unknown> }];
      modifiedCustomers.forEach((c) =>
        upserts.push({ subcol: 'customers', item: c as unknown as Record<string, unknown> })
      );
      runCloudTask(() => commitCloudChanges(cloudUser.uid, { upserts }));
    }
    queueGmailBackup(`Customer Payment (${customerName})`);
  };

  // Operating Expenses Tracker
  const recordExpense = (expenseData: Omit<Expense, 'id' | 'voucherNo'>): Expense => {
    const voucherNo = `VCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newExpense: Expense = {
      ...expenseData,
      id: uniqueId('exp'),
      voucherNo,
      recordedBy: currentUser.name,
    };
    const nextExpenses = [newExpense, ...storeRef.current.expenses];
    storeRef.current = { ...storeRef.current, expenses: nextExpenses };
    setExpenses(nextExpenses);
    if (cloudUser) {
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'expenses', newExpense as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup(`New Expense (${voucherNo})`);
    return newExpense;
  };

  const deleteExpense = (id: string) => {
    const nextExpenses = storeRef.current.expenses.filter((e) => e.id !== id);
    storeRef.current = { ...storeRef.current, expenses: nextExpenses };
    setExpenses(nextExpenses);
    if (cloudUser) {
      runCloudTask(() => deleteSubdocFromCloud(cloudUser.uid, 'expenses', id));
    }
    queueGmailBackup('Expense Removed');
  };

  // Multi-branch Stock Transfers
  const recordStockTransfer = (
    transferData: Omit<StockTransfer, 'id' | 'transferNo'>
  ): StockTransfer => {
    const transferNo = `TRF-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const newTransfer: StockTransfer = {
      ...transferData,
      id: uniqueId('trf'),
      transferNo,
      transferredBy: currentUser.name,
    };
    const nextTransfers = [newTransfer, ...storeRef.current.transfers];
    storeRef.current = { ...storeRef.current, transfers: nextTransfers };
    setTransfers(nextTransfers);
    if (cloudUser) {
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'transfers', newTransfer as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup(`Stock Transfer (${transferNo})`);
    return newTransfer;
  };

  // Sales Returns & Warranty Replacement
  const recordSalesReturn = (
    returnData: Omit<SalesReturn, 'id' | 'returnNo'>
  ): SalesReturn => {
    const returnNo = `RET-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const newReturn: SalesReturn = {
      ...returnData,
      id: uniqueId('ret'),
      returnNo,
      processedBy: currentUser.name,
    };

    const nextReturns = [newReturn, ...storeRef.current.salesReturns];

    const modifiedProductsMap = new Map<string, Product>();
    let nextProducts = [...storeRef.current.products];

    newReturn.items.forEach((retItem) => {
      if (retItem.action === 'Restock to Inventory') {
        nextProducts = nextProducts.map((p) => {
          if (p.id === retItem.productId) {
            const existingSerials = p.serialNumbers || [];
            const updatedSerials =
              retItem.serialNumber && !existingSerials.includes(retItem.serialNumber)
                ? [...existingSerials, retItem.serialNumber]
                : existingSerials;
            const updated: Product = {
              ...p,
              stock: p.stock + retItem.quantity,
              serialNumbers: updatedSerials,
              updatedAt: new Date().toISOString(),
            };
            modifiedProductsMap.set(p.id, updated);
            return updated;
          }
          return p;
        });
      }
    });

    const modifiedCustomers: Customer[] = [];
    const nextCustomers = storeRef.current.customers.map((c) => {
      if (c.phone === newReturn.customerPhone || c.name === newReturn.customerName) {
        const ledgerEntry: CustomerLedgerEntry = {
          id: uniqueId('cled'),
          date: newReturn.date,
          type: 'sale_return_credit',
          refNo: newReturn.returnNo,
          description: `Sales Return against ${newReturn.originalInvoiceNo} (${newReturn.refundMethod})`,
          debit: 0,
          credit: newReturn.totalRefundAmount,
          balance: Math.max(0, c.dueAmount - newReturn.totalRefundAmount),
        };
        const updated: Customer = {
          ...c,
          dueAmount: Math.max(0, c.dueAmount - newReturn.totalRefundAmount),
          ledger: [...(c.ledger || []), ledgerEntry],
        };
        modifiedCustomers.push(updated);
        return updated;
      }
      return c;
    });

    storeRef.current = {
      ...storeRef.current,
      salesReturns: nextReturns,
      products: nextProducts,
      customers: nextCustomers,
    };
    setSalesReturns(nextReturns);
    setProducts(nextProducts);
    setCustomers(nextCustomers);

    if (cloudUser) {
      const upserts: Array<{
        subcol: 'salesReturns' | 'products' | 'customers';
        item: Record<string, unknown>;
      }> = [{ subcol: 'salesReturns', item: newReturn as unknown as Record<string, unknown> }];
      modifiedProductsMap.forEach((p) =>
        upserts.push({ subcol: 'products', item: p as unknown as Record<string, unknown> })
      );
      modifiedCustomers.forEach((c) =>
        upserts.push({ subcol: 'customers', item: c as unknown as Record<string, unknown> })
      );
      runCloudTask(() => commitCloudChanges(cloudUser.uid, { upserts }));
    }

    queueGmailBackup(`Sales Return (${returnNo})`);
    return newReturn;
  };

  // Quotations CRUD
  const addQuotation = (
    quotationData: Omit<Quotation, 'id' | 'quotationNo'> & { quotationNo?: string }
  ): Quotation => {
    const generatedNo = `QTN-${new Date().getFullYear()}-${String(
      Math.floor(100 + Math.random() * 900)
    )}`;
    const newQuotation: Quotation = {
      ...quotationData,
      id: uniqueId('qtn'),
      quotationNo: quotationData.quotationNo?.trim() || generatedNo,
    };
    const nextQuotations = [newQuotation, ...storeRef.current.quotations];
    storeRef.current = { ...storeRef.current, quotations: nextQuotations };
    setQuotations(nextQuotations);
    if (cloudUser) {
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'quotations', newQuotation as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup(`New Quotation (${newQuotation.quotationNo})`);
    return newQuotation;
  };

  const updateQuotation = (id: string, updates: Partial<Quotation>) => {
    let updatedQ: Quotation | undefined;
    const nextQuotations = storeRef.current.quotations.map((q) => {
      if (q.id === id) {
        updatedQ = { ...q, ...updates };
        return updatedQ;
      }
      return q;
    });
    storeRef.current = { ...storeRef.current, quotations: nextQuotations };
    setQuotations(nextQuotations);
    if (cloudUser && updatedQ) {
      const target = updatedQ;
      runCloudTask(() =>
        saveSubdocToCloud(cloudUser.uid, 'quotations', target as unknown as Record<string, unknown>)
      );
    }
    queueGmailBackup('Quotation Updated');
  };

  const deleteQuotation = (id: string) => {
    const nextQuotations = storeRef.current.quotations.filter((q) => q.id !== id);
    storeRef.current = { ...storeRef.current, quotations: nextQuotations };
    setQuotations(nextQuotations);
    if (cloudUser) {
      runCloudTask(() => deleteSubdocFromCloud(cloudUser.uid, 'quotations', id));
    }
    queueGmailBackup('Quotation Removed');
  };

  // Currency & Money Formatter
  const formatMoney = (amount: number): string => {
    const symbol = settings.currencySymbol || '৳';
    const formatted = Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
  };

  // Backup & Restore
  const exportDatabaseJSON = (): string => {
    const s = storeRef.current;
    const backupObj = {
      version: '3.0',
      exportedAt: new Date().toISOString(),
      shopName: s.settings.shopName,
      settings: s.settings,
      branches: s.branches,
      users: s.users,
      categories: s.categories,
      brands: s.brands,
      suppliers: s.suppliers,
      customers: s.customers,
      products: s.products,
      purchases: s.purchases,
      sales: s.sales,
      payments: s.payments,
      expenses: s.expenses,
      transfers: s.transfers,
      salesReturns: s.salesReturns,
      quotations: s.quotations,
    };
    return JSON.stringify(backupObj, null, 2);
  };

  const applyFullSnapshot = (nextSnap: FullStoreSnapshot) => {
    const prevSnap = storeRef.current;
    storeRef.current = nextSnap;

    setSettings(nextSnap.settings);
    setBranches(nextSnap.branches);
    setUsers(nextSnap.users);
    setCurrentUserId(nextSnap.currentUserId);
    setLanguageState(nextSnap.language);
    setCategories(nextSnap.categories);
    setBrands(nextSnap.brands);
    setSuppliers(nextSnap.suppliers);
    setCustomers(nextSnap.customers);
    setProducts(nextSnap.products);
    setPurchases(nextSnap.purchases);
    setSales(nextSnap.sales);
    setPayments(nextSnap.payments);
    setExpenses(nextSnap.expenses);
    setTransfers(nextSnap.transfers);
    setSalesReturns(nextSnap.salesReturns);
    setQuotations(nextSnap.quotations);

    if (cloudUser) {
      const diffRemoved = (prevArr: Array<{ id: string }>, nextArr: Array<{ id: string }>) => {
        const nextSet = new Set(nextArr.map((x) => x.id));
        return prevArr.filter((x) => !nextSet.has(x.id)).map((x) => x.id);
      };

      runCloudTask(() =>
        uploadStoreSnapshotToCloud(cloudUser.uid, cloudUser.email || '', nextSnap, {
          deleteIdsPerCol: {
            suppliers: diffRemoved(prevSnap.suppliers, nextSnap.suppliers),
            customers: diffRemoved(prevSnap.customers, nextSnap.customers),
            products: diffRemoved(prevSnap.products, nextSnap.products),
            purchases: diffRemoved(prevSnap.purchases, nextSnap.purchases),
            sales: diffRemoved(prevSnap.sales, nextSnap.sales),
            payments: diffRemoved(prevSnap.payments, nextSnap.payments),
            expenses: diffRemoved(prevSnap.expenses, nextSnap.expenses),
            transfers: diffRemoved(prevSnap.transfers, nextSnap.transfers),
            salesReturns: diffRemoved(prevSnap.salesReturns, nextSnap.salesReturns),
            quotations: diffRemoved(prevSnap.quotations, nextSnap.quotations),
          },
        })
      );
    }
  };

  const importDatabaseJSON = (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (data.products && Array.isArray(data.products)) {
        const cur = storeRef.current;
        const nextSnap: FullStoreSnapshot = {
          settings: data.settings || cur.settings,
          branches: data.branches || cur.branches,
          users: data.users || cur.users,
          categories: data.categories || cur.categories,
          brands: data.brands || cur.brands,
          currentUserId: cur.currentUserId,
          language: data.settings?.language || cur.language,
          suppliers: data.suppliers || cur.suppliers,
          customers: data.customers || cur.customers,
          products: data.products || cur.products,
          purchases: data.purchases || cur.purchases,
          sales: data.sales || cur.sales,
          payments: data.payments || cur.payments,
          expenses: data.expenses || cur.expenses,
          transfers: data.transfers || cur.transfers,
          salesReturns: data.salesReturns || cur.salesReturns,
          quotations: data.quotations || cur.quotations,
        };
        applyFullSnapshot(nextSnap);
        return true;
      }
    } catch (e) {
      console.error('Import database JSON failed:', e);
    }
    return false;
  };

  const resetToSampleData = () => {
    applyFullSnapshot({
      settings: defaultSettings,
      branches: initialBranches,
      users: initialUsers,
      currentUserId: initialUsers[0].id,
      language: 'en',
      categories: initialCategories,
      brands: initialBrands,
      suppliers: initialSuppliers,
      customers: initialCustomers,
      products: initialProducts,
      purchases: initialPurchases,
      sales: initialSales,
      payments: initialPayments,
      expenses: initialExpenses,
      transfers: initialTransfers,
      salesReturns: initialSalesReturns,
      quotations: initialQuotations,
    });
  };

  const clearAllData = () => {
    const cur = storeRef.current;
    applyFullSnapshot({
      settings: cur.settings,
      branches: cur.branches,
      users: cur.users,
      currentUserId: cur.currentUserId,
      language: cur.language,
      categories: [],
      brands: [],
      suppliers: [],
      customers: [],
      products: [],
      purchases: [],
      sales: [],
      payments: [],
      expenses: [],
      transfers: [],
      salesReturns: [],
      quotations: [],
    });
  };

  const confirmAndSendGmailBackup = async () => {
    const token = getGmailAccessToken();
    if (!token) {
      setGmailAuthorized(false);
      setGmailBackupError('Please sign in with Google to authorize Gmail sending for this session.');
      return;
    }

    const targetEmail = gmailBackupPrefsRef.current.targetEmail.trim();
    if (!isValidBackupEmail(targetEmail)) {
      setGmailBackupError('Please enter a valid Gmail address (e.g. abdulkadir65724@gmail.com).');
      return;
    }

    setGmailBackupSending(true);
    setGmailBackupError(null);
    setGmailBackupSuccessMsg(null);
    try {
      const snap = storeRef.current;
      const jsonStr = exportDatabaseJSON();
      const { sentAt } = await sendStoreBackupViaGmail({
        accessToken: token,
        toEmail: targetEmail,
        snapshot: snap,
        jsonBackupString: jsonStr,
        reason: gmailBackupTriggerReason,
      });

      const summary = `${snap.sales.length} Sales, ${snap.purchases.length} Purchases, ${snap.products.length} Products, ${snap.customers.length} Customers`;
      setGmailBackupPrefs((prev) => ({
        ...prev,
        lastBackupAt: sentAt,
        lastBackupSummary: summary,
        lastBackupTargetEmail: targetEmail,
      }));
      setPendingGmailBackup(null);
      setIsGmailBackupModalOpen(false);
      setGmailBackupSuccessMsg(`Backup sent to ${targetEmail} (${summary})`);
      setTimeout(() => setGmailBackupSuccessMsg(null), 7000);
    } catch (err) {
      if (err instanceof GmailAuthExpiredError) {
        clearGmailAccessToken();
        setGmailAuthorized(false);
      }
      setGmailBackupError(err instanceof Error ? err.message : String(err));
    } finally {
      setGmailBackupSending(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        settings,
        updateSettings,
        language,
        setLanguage,
        authReady,
        cloudUser,
        cloudStatus,
        cloudError,
        clearCloudError,
        loginWithGoogle,
        logoutFromCloud,
        syncCurrentBrowserToCloud,
        pendingLocalRecovery,
        mergeLocalRecoveryToCloud,
        replaceCloudWithLocalRecovery,
        dismissLocalRecovery,
        vaultRecoveryInfo,
        restoreFromVault,
        gmailBackupPrefs,
        updateGmailBackupPrefs,
        gmailAuthorized,
        pendingGmailBackup,
        dismissPendingGmailBackup,
        isGmailBackupModalOpen,
        gmailBackupTriggerReason,
        openGmailBackupConfirm,
        closeGmailBackupConfirm,
        gmailBackupSending,
        gmailBackupError,
        gmailBackupSuccessMsg,
        clearGmailBackupStatus,
        authorizeGmailForBackup,
        confirmAndSendGmailBackup,
        users,
        currentUser,
        switchUser,
        addUser,
        updateUser,
        deleteUser,
        isAdmin,
        branches,
        activeBranch,
        setActiveBranchId,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        brands,
        addBrand,
        updateBrand,
        deleteBrand,
        suppliers,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        recordSupplierPayment,
        customers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        purchases,
        recordPurchase,
        sales,
        recordSale,
        updateSale,
        deleteSale,
        payments,
        recordCustomerPayment,
        expenses,
        recordExpense,
        deleteExpense,
        transfers,
        recordStockTransfer,
        salesReturns,
        recordSalesReturn,
        quotations,
        addQuotation,
        updateQuotation,
        deleteQuotation,
        lastSimulatedSMS,
        clearSimulatedSMS,
        resetToSampleData,
        clearAllData,
        exportDatabaseJSON,
        importDatabaseJSON,
        formatMoney,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
