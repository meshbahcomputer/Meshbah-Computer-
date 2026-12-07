import {
  collection,
  deleteDoc,
  doc,
  FieldValue,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import { defaultSettings } from '../data/initialData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Branch,
  Brand,
  Category,
  Customer,
  Expense,
  PaymentRecord,
  Product,
  Purchase,
  Quotation,
  SalesReturn,
  ShopSettings,
  StockTransfer,
  Supplier,
  UserAccount,
  SaleTransaction,
} from '../types';

export interface CloudWorkspaceDoc {
  ownerUid: string;
  ownerEmail: string;
  settings: ShopSettings;
  branches: Branch[];
  users: UserAccount[];
  categories: Category[];
  brands: Brand[];
  currentUserId: string;
  language: 'en' | 'bn';
  cloudCreatedAt: Timestamp | FieldValue;
  cloudUpdatedAt: Timestamp | FieldValue;
}

export interface FullStoreSnapshot {
  settings: ShopSettings;
  branches: Branch[];
  users: UserAccount[];
  categories: Category[];
  brands: Brand[];
  currentUserId: string;
  language: 'en' | 'bn';
  suppliers: Supplier[];
  customers: Customer[];
  products: Product[];
  purchases: Purchase[];
  sales: SaleTransaction[];
  payments: PaymentRecord[];
  expenses: Expense[];
  transfers: StockTransfer[];
  salesReturns: SalesReturn[];
  quotations: Quotation[];
}

export type SubcollectionName =
  | 'suppliers'
  | 'customers'
  | 'products'
  | 'purchases'
  | 'sales'
  | 'payments'
  | 'expenses'
  | 'transfers'
  | 'salesReturns'
  | 'quotations';

const createdAtCache = new Map<string, Timestamp>();

export function recordCloudCreatedAt(path: string, ts: unknown): void {
  if (ts instanceof Timestamp) {
    createdAtCache.set(path, ts);
  }
}

export function clearCloudCreatedAtCache(): void {
  createdAtCache.clear();
}

export function sanitizeDocId(rawId: string | undefined, fallbackPrefix: string): string {
  const cleaned = (rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, 128);
  if (cleaned.length >= 1) return cleaned;
  return `${fallbackPrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function str(val: unknown, fallback = '', maxLen = 200): string {
  const s = typeof val === 'string' ? val : val == null ? fallback : String(val);
  return s.slice(0, maxLen);
}

function optStr(val: unknown, maxLen = 200): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

function num(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Timestamp)) {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    Object.keys(obj).forEach((k) => {
      if (obj[k] !== undefined) {
        out[k] = stripUndefined(obj[k]);
      }
    });
    return out as T;
  }
  return value;
}

function getTimestampsForPath(path: string): {
  cloudCreatedAt: Timestamp | FieldValue;
  cloudUpdatedAt: FieldValue;
} {
  const existingTs = createdAtCache.get(path);
  return {
    cloudCreatedAt: existingTs ?? serverTimestamp(),
    cloudUpdatedAt: serverTimestamp(),
  };
}

export function buildWorkspacePayload(
  uid: string,
  ownerEmail: string,
  data: {
    settings: ShopSettings;
    branches: Branch[];
    users: UserAccount[];
    categories: Category[];
    brands: Brand[];
    currentUserId: string;
    language: 'en' | 'bn';
  }
): CloudWorkspaceDoc {
  const path = `shops/${uid}`;
  const mergedSettings: ShopSettings = {
    shopName: str(data.settings.shopName || defaultSettings.shopName, defaultSettings.shopName, 200),
    tagline: str(data.settings.tagline ?? defaultSettings.tagline, '', 300),
    phone: str(data.settings.phone ?? defaultSettings.phone, '', 60),
    email: str(data.settings.email ?? defaultSettings.email, '', 200),
    address: str(data.settings.address ?? defaultSettings.address, '', 400),
    currencySymbol: str(data.settings.currencySymbol || defaultSettings.currencySymbol, '৳', 16),
    taxRatePercent: num(data.settings.taxRatePercent, 0),
    receiptFooter: str(data.settings.receiptFooter ?? defaultSettings.receiptFooter, '', 1500),
    lowStockThreshold: num(data.settings.lowStockThreshold, 3),
    defaultReceiptFormat: data.settings.defaultReceiptFormat === 'thermal' ? 'thermal' : 'a4',
    smsSimulationEnabled: Boolean(data.settings.smsSimulationEnabled),
    activeBranchId: str(data.settings.activeBranchId || 'brn-1', 'brn-1', 128),
    language: data.language === 'bn' ? 'bn' : 'en',
  };

  return stripUndefined({
    ownerUid: uid,
    ownerEmail: str(ownerEmail, '', 200),
    settings: mergedSettings,
    branches: (data.branches || []).slice(0, 50),
    users: (data.users || []).slice(0, 100),
    categories: (data.categories || []).slice(0, 200),
    brands: (data.brands || []).slice(0, 200),
    currentUserId: sanitizeDocId(data.currentUserId, 'usr-admin'),
    language: data.language === 'bn' ? 'bn' : 'en',
    ...getTimestampsForPath(path),
  });
}

export function buildSubdocPayload(
  uid: string,
  subcol: SubcollectionName,
  raw: Record<string, unknown>
): Record<string, unknown> {
  const id = sanitizeDocId(raw.id as string | undefined, subcol.slice(0, 4));
  const path = `shops/${uid}/${subcol}/${id}`;
  const ts = getTimestampsForPath(path);

  switch (subcol) {
    case 'suppliers': {
      const s = raw as unknown as Supplier;
      return stripUndefined({
        id,
        ownerUid: uid,
        name: str(s.name, 'Supplier', 200) || 'Supplier',
        phone: str(s.phone, '', 60),
        email: optStr(s.email, 200),
        address: str(s.address, '', 400),
        totalPurchased: num(s.totalPurchased, 0),
        totalPaid: num(s.totalPaid, 0),
        dueAmount: num(s.dueAmount, 0),
        notes: optStr(s.notes, 1000),
        createdAt: str(s.createdAt, new Date().toISOString(), 64),
        ledger: Array.isArray(s.ledger) ? s.ledger.slice(-500) : undefined,
        ...ts,
      });
    }
    case 'customers': {
      const c = raw as unknown as Customer;
      return stripUndefined({
        id,
        ownerUid: uid,
        name: str(c.name, 'Walk-in Customer', 200) || 'Walk-in Customer',
        phone: str(c.phone, 'N/A', 60),
        email: optStr(c.email, 200),
        address: optStr(c.address, 400),
        totalSpent: num(c.totalSpent, 0),
        totalOrders: num(c.totalOrders, 0),
        dueAmount: num(c.dueAmount, 0),
        notes: optStr(c.notes, 1000),
        createdAt: str(c.createdAt, new Date().toISOString(), 64),
        ledger: Array.isArray(c.ledger) ? c.ledger.slice(-500) : undefined,
        ...ts,
      });
    }
    case 'products': {
      const p = raw as unknown as Product;
      return stripUndefined({
        id,
        ownerUid: uid,
        name: str(p.name, 'Product', 300) || 'Product',
        model: optStr(p.model, 200),
        sku: str(p.sku, id, 100),
        barcode: str(p.barcode, p.sku || id, 100),
        brandId: str(p.brandId, '', 128),
        brandName: str(p.brandName, '', 150),
        categoryId: str(p.categoryId, '', 128),
        categoryName: str(p.categoryName, '', 150),
        buyingPrice: num(p.buyingPrice, 0),
        sellingPrice: num(p.sellingPrice, 0),
        stock: num(p.stock, 0),
        minStockAlert: num(p.minStockAlert, 1),
        warrantyPeriod: str(p.warrantyPeriod, 'None', 100),
        supplierId: str(p.supplierId, '', 128),
        supplierName: str(p.supplierName, '', 200),
        description: optStr(p.description, 1500),
        serialNumbers: Array.isArray(p.serialNumbers)
          ? p.serialNumbers.map((sn) => String(sn).slice(0, 120)).slice(0, 500)
          : undefined,
        branchStock: p.branchStock && typeof p.branchStock === 'object' ? p.branchStock : undefined,
        createdAt: str(p.createdAt, new Date().toISOString(), 64),
        updatedAt: str(p.updatedAt, new Date().toISOString(), 64),
        ...ts,
      });
    }
    case 'purchases': {
      const p = raw as unknown as Purchase;
      return stripUndefined({
        id,
        ownerUid: uid,
        invoiceNo: str(p.invoiceNo, id, 100),
        supplierId: str(p.supplierId, '', 128),
        supplierName: str(p.supplierName, '', 200),
        date: str(p.date, new Date().toISOString(), 64),
        items: Array.isArray(p.items) ? p.items.slice(0, 200) : [],
        discountAmount: p.discountAmount !== undefined ? num(p.discountAmount, 0) : undefined,
        totalAmount: num(p.totalAmount, 0),
        paidAmount: num(p.paidAmount, 0),
        dueAmount: num(p.dueAmount, 0),
        paymentMethod: str(p.paymentMethod, 'Cash', 50),
        status: ['Received', 'Pending', 'Partial'].includes(p.status) ? p.status : 'Received',
        branchId: optStr(p.branchId, 128),
        notes: optStr(p.notes, 1000),
        ...ts,
      });
    }
    case 'sales': {
      const s = raw as unknown as SaleTransaction;
      return stripUndefined({
        id,
        ownerUid: uid,
        invoiceNo: str(s.invoiceNo, id, 100),
        customerName: str(s.customerName, 'Walk-in Customer', 200),
        customerPhone: str(s.customerPhone, 'N/A', 60),
        customerEmail: optStr(s.customerEmail, 200),
        date: str(s.date, new Date().toISOString(), 64),
        items: Array.isArray(s.items) ? s.items.slice(0, 200) : [],
        subtotal: num(s.subtotal, 0),
        discountAmount: num(s.discountAmount, 0),
        discountPercent: num(s.discountPercent, 0),
        taxAmount: num(s.taxAmount, 0),
        grandTotal: num(s.grandTotal, 0),
        paidAmount: num(s.paidAmount, 0),
        dueAmount: num(s.dueAmount, 0),
        paymentMethod: str(s.paymentMethod, 'Cash', 50),
        status: ['Paid', 'Partial', 'Refunded'].includes(s.status) ? s.status : 'Paid',
        cashierNote: optStr(s.cashierNote, 1000),
        branchId: optStr(s.branchId, 128),
        soldBy: optStr(s.soldBy, 200),
        emiPlanId: optStr(s.emiPlanId, 128),
        ...ts,
      });
    }
    case 'payments': {
      const pay = raw as unknown as PaymentRecord;
      return stripUndefined({
        id,
        ownerUid: uid,
        date: str(pay.date, new Date().toISOString(), 64),
        type:
          pay.type === 'supplier_due_paid' ? 'supplier_due_paid' : 'customer_due_received',
        refInvoiceNo: optStr(pay.refInvoiceNo, 100),
        partyType: pay.partyType === 'supplier' ? 'supplier' : 'customer',
        partyName: str(pay.partyName, '', 200),
        partyPhone: optStr(pay.partyPhone, 60),
        partyId: optStr(pay.partyId, 128),
        amount: num(pay.amount, 0),
        paymentMethod: str(pay.paymentMethod, 'Cash', 50),
        trxId: optStr(pay.trxId, 100),
        note: optStr(pay.note, 1000),
        ...ts,
      });
    }
    case 'expenses': {
      const exp = raw as unknown as Expense;
      return stripUndefined({
        id,
        ownerUid: uid,
        voucherNo: str(exp.voucherNo, id, 100),
        date: str(exp.date, new Date().toISOString(), 64),
        category: str(exp.category, 'Other', 100),
        title: str(exp.title, 'Expense', 250),
        amount: num(exp.amount, 0),
        paymentMethod: str(exp.paymentMethod, 'Cash', 50),
        payeeName: optStr(exp.payeeName, 200),
        note: optStr(exp.note, 1000),
        recordedBy: str(exp.recordedBy, 'Admin', 200),
        ...ts,
      });
    }
    case 'transfers': {
      const trf = raw as unknown as StockTransfer;
      return stripUndefined({
        id,
        ownerUid: uid,
        transferNo: str(trf.transferNo, id, 100),
        fromBranch: str(trf.fromBranch, '', 128),
        fromBranchName: str(trf.fromBranchName, '', 200),
        toBranch: str(trf.toBranch, '', 128),
        toBranchName: str(trf.toBranchName, '', 200),
        date: str(trf.date, new Date().toISOString(), 64),
        items: Array.isArray(trf.items) ? trf.items.slice(0, 200) : [],
        status: ['Completed', 'In Transit', 'Cancelled'].includes(trf.status)
          ? trf.status
          : 'Completed',
        note: optStr(trf.note, 1000),
        transferredBy: str(trf.transferredBy, 'Admin', 200),
        ...ts,
      });
    }
    case 'salesReturns': {
      const ret = raw as unknown as SalesReturn;
      return stripUndefined({
        id,
        ownerUid: uid,
        returnNo: str(ret.returnNo, id, 100),
        originalInvoiceNo: str(ret.originalInvoiceNo, '', 100),
        saleId: optStr(ret.saleId, 128),
        date: str(ret.date, new Date().toISOString(), 64),
        customerName: str(ret.customerName, '', 200),
        customerPhone: str(ret.customerPhone, 'N/A', 60),
        items: Array.isArray(ret.items) ? ret.items.slice(0, 200) : [],
        totalRefundAmount: num(ret.totalRefundAmount, 0),
        refundMethod: str(ret.refundMethod, 'Cash', 50),
        notes: optStr(ret.notes, 1000),
        processedBy: str(ret.processedBy, 'Admin', 200),
        ...ts,
      });
    }
    case 'quotations': {
      const q = raw as unknown as Quotation;
      const validCategories = ['CCTV Camera', 'Computer', 'Networking & IT', 'Custom'];
      const validStatuses = ['Draft', 'Sent', 'Approved', 'Converted', 'Expired'];
      return stripUndefined({
        id,
        ownerUid: uid,
        quotationNo: str(q.quotationNo, id, 100),
        category: validCategories.includes(q.category) ? q.category : 'Custom',
        title: str(q.title, 'Quotation', 300),
        date: str(q.date, new Date().toISOString(), 64),
        validUntil: str(q.validUntil, new Date().toISOString(), 64),
        customerName: str(q.customerName, 'Customer', 200),
        customerPhone: str(q.customerPhone, 'N/A', 60),
        customerAddress: optStr(q.customerAddress, 400),
        attentionTo: optStr(q.attentionTo, 200),
        items: Array.isArray(q.items) ? q.items.slice(0, 200) : [],
        subtotal: num(q.subtotal, 0),
        discountAmount: num(q.discountAmount, 0),
        installationCharge: num(q.installationCharge, 0),
        grandTotal: num(q.grandTotal, 0),
        status: validStatuses.includes(q.status) ? q.status : 'Draft',
        notes: optStr(q.notes, 1500),
        termsAndConditions: optStr(q.termsAndConditions, 3000),
        preparedBy: optStr(q.preparedBy, 200),
        convertedInvoiceNo: optStr(q.convertedInvoiceNo, 100),
        ...ts,
      });
    }
  }
}

export async function saveWorkspaceToCloud(
  uid: string,
  ownerEmail: string,
  data: {
    settings: ShopSettings;
    branches: Branch[];
    users: UserAccount[];
    categories: Category[];
    brands: Brand[];
    currentUserId: string;
    language: 'en' | 'bn';
  }
): Promise<void> {
  const path = `shops/${uid}`;
  try {
    if (!createdAtCache.has(path)) {
      const existingSnap = await getDoc(doc(db, 'shops', uid));
      if (existingSnap.exists()) {
        recordCloudCreatedAt(path, existingSnap.data()?.cloudCreatedAt);
      }
    }
    const payload = buildWorkspacePayload(uid, ownerEmail, data);
    await setDoc(doc(db, 'shops', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSubdocToCloud(
  uid: string,
  subcol: SubcollectionName,
  item: Record<string, unknown>
): Promise<void> {
  const id = sanitizeDocId(item.id as string | undefined, subcol.slice(0, 4));
  const path = `shops/${uid}/${subcol}/${id}`;
  try {
    if (!createdAtCache.has(path)) {
      const existingSnap = await getDoc(doc(db, 'shops', uid, subcol, id));
      if (existingSnap.exists()) {
        recordCloudCreatedAt(path, existingSnap.data()?.cloudCreatedAt);
      }
    }
    const payload = buildSubdocPayload(uid, subcol, { ...item, id });
    await setDoc(doc(db, 'shops', uid, subcol, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSubdocFromCloud(
  uid: string,
  subcol: SubcollectionName,
  rawId: string
): Promise<void> {
  const id = sanitizeDocId(rawId, subcol.slice(0, 4));
  const path = `shops/${uid}/${subcol}/${id}`;
  try {
    await deleteDoc(doc(db, 'shops', uid, subcol, id));
    createdAtCache.delete(path);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function commitCloudChanges(
  uid: string,
  changes: {
    upserts?: Array<{ subcol: SubcollectionName; item: Record<string, unknown> }>;
    deletes?: Array<{ subcol: SubcollectionName; id: string }>;
  }
): Promise<void> {
  const ops: Array<
    | { type: 'set'; subcol: SubcollectionName; id: string; payload: Record<string, unknown> }
    | { type: 'delete'; subcol: SubcollectionName; id: string }
  > = [];

  for (const { subcol, item } of changes.upserts || []) {
    const id = sanitizeDocId(item.id as string | undefined, subcol.slice(0, 4));
    const path = `shops/${uid}/${subcol}/${id}`;
    if (!createdAtCache.has(path)) {
      try {
        const snap = await getDoc(doc(db, 'shops', uid, subcol, id));
        if (snap.exists()) {
          recordCloudCreatedAt(path, snap.data()?.cloudCreatedAt);
        }
      } catch {
        // Ignore prefetch error; main batch handles auth errors
      }
    }
    ops.push({
      type: 'set',
      subcol,
      id,
      payload: buildSubdocPayload(uid, subcol, { ...item, id }),
    });
  }

  (changes.deletes || []).forEach(({ subcol, id: rawId }) => {
    const id = sanitizeDocId(rawId, subcol.slice(0, 4));
    ops.push({ type: 'delete', subcol, id });
  });

  if (ops.length === 0) return;

  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((op) => {
      const ref = doc(db, 'shops', uid, op.subcol, op.id);
      if (op.type === 'set') {
        batch.set(ref, op.payload);
      } else {
        batch.delete(ref);
        createdAtCache.delete(`shops/${uid}/${op.subcol}/${op.id}`);
      }
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shops/${uid}/batch`);
    }
  }
}

export async function uploadStoreSnapshotToCloud(
  uid: string,
  ownerEmail: string,
  snapshot: FullStoreSnapshot,
  options?: {
    deleteIdsPerCol?: Partial<Record<SubcollectionName, string[]>>;
    replaceAllExisting?: boolean;
  }
): Promise<void> {
  // 1. Always write parent /shops/{uid} FIRST so hasShopParent(uid) succeeds for all subcollections
  await saveWorkspaceToCloud(uid, ownerEmail, {
    settings: snapshot.settings,
    branches: snapshot.branches,
    users: snapshot.users,
    categories: snapshot.categories,
    brands: snapshot.brands,
    currentUserId: snapshot.currentUserId,
    language: snapshot.language,
  });

  const cols: Array<{ name: SubcollectionName; items: unknown[] }> = [
    { name: 'suppliers', items: snapshot.suppliers },
    { name: 'customers', items: snapshot.customers },
    { name: 'products', items: snapshot.products },
    { name: 'purchases', items: snapshot.purchases },
    { name: 'sales', items: snapshot.sales },
    { name: 'payments', items: snapshot.payments },
    { name: 'expenses', items: snapshot.expenses },
    { name: 'transfers', items: snapshot.transfers },
    { name: 'salesReturns', items: snapshot.salesReturns },
    { name: 'quotations', items: snapshot.quotations },
  ];

  // 2. Prefetch existing subcollection docs so cloudCreatedAt is preserved accurately on updates
  const existingCloudIdsPerCol = new Map<SubcollectionName, string[]>();
  await Promise.all(
    cols.map(async ({ name }) => {
      const colPath = `shops/${uid}/${name}`;
      try {
        const snap = await getDocs(
          query(collection(db, 'shops', uid, name), where('ownerUid', '==', uid))
        );
        const ids: string[] = [];
        snap.docs.forEach((d) => {
          ids.push(d.id);
          recordCloudCreatedAt(`${colPath}/${d.id}`, d.data()?.cloudCreatedAt);
        });
        existingCloudIdsPerCol.set(name, ids);
      } catch {
        existingCloudIdsPerCol.set(name, []);
      }
    })
  );

  // 3. Collect all subcollection upserts + deletes into chunked batches (max 400 ops each)
  const ops: Array<{
    type: 'set' | 'delete';
    subcol: SubcollectionName;
    id: string;
    payload?: Record<string, unknown>;
  }> = [];

  cols.forEach(({ name, items }) => {
    const incomingIdSet = new Set<string>();
    items.forEach((raw) => {
      const rec = raw as Record<string, unknown>;
      const id = sanitizeDocId(rec.id as string | undefined, name.slice(0, 4));
      incomingIdSet.add(id);
      ops.push({
        type: 'set',
        subcol: name,
        id,
        payload: buildSubdocPayload(uid, name, { ...rec, id }),
      });
    });

    if (options?.replaceAllExisting) {
      const existingIds = existingCloudIdsPerCol.get(name) || [];
      existingIds.forEach((eid) => {
        if (!incomingIdSet.has(eid)) {
          ops.push({ type: 'delete', subcol: name, id: eid });
        }
      });
    } else {
      const delIds = options?.deleteIdsPerCol?.[name] || [];
      delIds.forEach((delId) => {
        const id = sanitizeDocId(delId, name.slice(0, 4));
        ops.push({ type: 'delete', subcol: name, id });
      });
    }
  });

  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((op) => {
      const ref = doc(db, 'shops', uid, op.subcol, op.id);
      if (op.type === 'set' && op.payload) {
        batch.set(ref, op.payload);
      } else if (op.type === 'delete') {
        batch.delete(ref);
        createdAtCache.delete(`shops/${uid}/${op.subcol}/${op.id}`);
      }
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shops/${uid}/batch`);
    }
  }
}

export function subscribeToShopWorkspace(
  uid: string,
  callbacks: {
    onWorkspace: (docData: CloudWorkspaceDoc | null) => void;
    onCollection: <T>(subcol: SubcollectionName, items: T[]) => void;
    onError: (err: Error) => void;
  }
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const handleErr = (err: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // Root workspace document
  unsubs.push(
    onSnapshot(
      doc(db, 'shops', uid),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onWorkspace(null);
          return;
        }
        const data = snap.data() as CloudWorkspaceDoc;
        recordCloudCreatedAt(`shops/${uid}`, data.cloudCreatedAt);
        callbacks.onWorkspace(data);
      },
      (error) => handleErr(error, OperationType.GET, `shops/${uid}`)
    )
  );

  // All 10 subcollections
  const subcollections: SubcollectionName[] = [
    'suppliers',
    'customers',
    'products',
    'purchases',
    'sales',
    'payments',
    'expenses',
    'transfers',
    'salesReturns',
    'quotations',
  ];

  subcollections.forEach((subcol) => {
    const colPath = `shops/${uid}/${subcol}`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'shops', uid, subcol), where('ownerUid', '==', uid)),
        (snapshot) => {
          const items: Record<string, unknown>[] = [];
          snapshot.docs.forEach((d) => {
            const raw = d.data();
            recordCloudCreatedAt(`${colPath}/${d.id}`, raw.cloudCreatedAt);
            const { ownerUid: _u, cloudCreatedAt: _c, cloudUpdatedAt: _m, ...cleanItem } = raw;
            items.push(cleanItem);
          });
          callbacks.onCollection(subcol, items);
        },
        (error) => handleErr(error, OperationType.LIST, colPath)
      )
    );
  });

  return () => {
    unsubs.forEach((u) => u());
  };
}
