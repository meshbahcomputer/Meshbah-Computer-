/**
 * RetailPulse POS, Inventory & Accounts Management Types
 */

export type Role = 'admin' | 'cashier';

export interface UserAccount {
  id: string;
  name: string;
  role: Role;
  email?: string;
  phone?: string;
  pin: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  location: string;
  phone: string;
  isMain?: boolean;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  currencySymbol: string; // e.g. "৳" or "$"
  taxRatePercent: number;
  receiptFooter: string;
  lowStockThreshold: number;
  defaultReceiptFormat: 'thermal' | 'a4';
  smsSimulationEnabled: boolean;
  activeBranchId: string;
  language: 'en' | 'bn';
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  itemCount?: number;
}

export interface Brand {
  id: string;
  name: string;
  country?: string;
}

export interface SupplierLedgerEntry {
  id: string;
  date: string;
  type: 'purchase_invoice' | 'payment_made' | 'return_debit' | 'opening_balance';
  refNo: string;
  description: string;
  debit: number; // payment made or return reduces due
  credit: number; // purchase increases due
  balance: number;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  totalPurchased: number;
  totalPaid: number;
  dueAmount: number;
  notes?: string;
  createdAt: string;
  ledger?: SupplierLedgerEntry[];
}

export interface CustomerLedgerEntry {
  id: string;
  date: string;
  type: 'sale_invoice' | 'payment_received' | 'sale_return_credit' | 'opening_balance';
  refNo: string;
  description: string;
  debit: number; // sale increases customer due
  credit: number; // payment received or return reduces due
  balance: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  totalSpent: number;
  totalOrders: number;
  dueAmount: number;
  notes?: string;
  createdAt: string;
  ledger?: CustomerLedgerEntry[];
}

export interface Product {
  id: string;
  name: string;
  model?: string;
  sku: string;
  barcode: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  buyingPrice: number;
  sellingPrice: number;
  stock: number;
  minStockAlert: number;
  warrantyPeriod: string; // e.g. "None", "3 Months", "6 Months", "1 Year", "2 Years", "Lifetime"
  supplierId: string;
  supplierName: string;
  description?: string;
  serialNumbers?: string[]; // Available serial / IMEI numbers in stock
  branchStock?: Record<string, number>; // stock per branch
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  sellingPrice?: number;
  subtotal: number;
  note?: string;
  serialNumbers?: string[]; // Serials added during purchase
}

export type PaymentMethodType = 
  | 'Cash'
  | 'bKash'
  | 'Nagad'
  | 'Card'
  | 'Bank Transfer'
  | 'Credit'
  | 'EMI';

export interface Purchase {
  id: string;
  invoiceNo: string;
  supplierId: string;
  supplierName: string;
  date: string; // ISO string
  items: PurchaseItem[];
  discountAmount?: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Bank Transfer' | 'Card' | 'Credit';
  status: 'Received' | 'Pending' | 'Partial';
  branchId?: string;
  notes?: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  brandName: string;
  categoryName: string;
  supplierId: string;
  supplierName: string;
  quantity: number;
  unitPrice: number;
  unitCost: number; // Buying price at time of sale for exact profit computation
  subtotal: number;
  warrantyPeriod: string;
  serialNumbers?: string[]; // Serials assigned to this sold item
  serialNumber?: string; // Primary serial / IMEI if single unit
}

export interface SaleTransaction {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  date: string; // ISO string
  items: SaleItem[];
  subtotal: number;
  discountAmount: number;
  discountPercent: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethodType;
  status: 'Paid' | 'Partial' | 'Refunded';
  cashierNote?: string;
  branchId?: string;
  soldBy?: string;
  emiPlanId?: string;
}

export interface PaymentRecord {
  id: string;
  date: string;
  type: 'customer_due_received' | 'supplier_due_paid';
  refInvoiceNo?: string;
  partyType: 'customer' | 'supplier';
  partyName: string;
  partyPhone?: string;
  partyId?: string;
  amount: number;
  paymentMethod: PaymentMethodType;
  trxId?: string;
  note?: string;
}

export interface Expense {
  id: string;
  voucherNo: string;
  date: string;
  category: 
    | 'Shop Rent'
    | 'Electricity Bill'
    | 'Staff Salary'
    | 'Internet & Phone'
    | 'Tea & Entertainment'
    | 'Shop Maintenance'
    | 'Hardware & Tools'
    | 'Marketing'
    | 'Courier & Transport'
    | 'Other';
  title: string;
  amount: number;
  paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Bank' | 'Card';
  payeeName?: string;
  note?: string;
  recordedBy: string;
}

export interface StockTransferItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  serialNumbers?: string[];
}

export interface StockTransfer {
  id: string;
  transferNo: string;
  fromBranch: string;
  fromBranchName: string;
  toBranch: string;
  toBranchName: string;
  date: string;
  items: StockTransferItem[];
  status: 'Completed' | 'In Transit' | 'Cancelled';
  note?: string;
  transferredBy: string;
}

export interface SalesReturnItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  serialNumber?: string;
  reason: 
    | 'Defective / Hardware Issue'
    | 'Customer Return / Change of Mind'
    | 'Wrong Model Delivered'
    | 'Physical Damage';
  action: 
    | 'Restock to Inventory'
    | 'Faulty (Vendor Warranty Claim / RTV)'
    | 'Scrapped / Write-off';
}

export interface SalesReturn {
  id: string;
  returnNo: string;
  originalInvoiceNo: string;
  saleId?: string;
  date: string;
  customerName: string;
  customerPhone: string;
  items: SalesReturnItem[];
  totalRefundAmount: number;
  refundMethod: 'Cash' | 'bKash' | 'Nagad' | 'Store Credit' | 'Adjustment';
  notes?: string;
  processedBy: string;
}

export type QuotationCategory =
  | 'CCTV Camera'
  | 'Computer'
  | 'Networking & IT'
  | 'Custom';

export interface QuotationItem {
  id: string;
  productId?: string;
  itemName: string;
  specification?: string;
  brandName?: string;
  warrantyPeriod: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Quotation {
  id: string;
  quotationNo: string;
  category: QuotationCategory;
  title: string;
  date: string;
  validUntil: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  attentionTo?: string;
  items: QuotationItem[];
  subtotal: number;
  discountAmount: number;
  installationCharge: number;
  grandTotal: number;
  status: 'Draft' | 'Sent' | 'Approved' | 'Converted' | 'Expired';
  notes?: string;
  termsAndConditions?: string;
  preparedBy?: string;
  convertedInvoiceNo?: string;
}

export type TabType = 
  | 'dashboard'
  | 'pos'
  | 'sell_list'
  | 'customer_list'
  | 'supplier_list'
  | 'purchases'
  | 'products'
  | 'expenses'
  | 'transfers'
  | 'returns'
  | 'quotation'
  | 'reports'
  | 'payments'
  | 'warranty'
  | 'settings';
