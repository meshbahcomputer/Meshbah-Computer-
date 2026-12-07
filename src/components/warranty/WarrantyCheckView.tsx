import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  MapPin,
  Phone,
  Printer,
  QrCode,
  Receipt,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Purchase, PurchaseItem, SaleItem, SaleTransaction, Supplier } from '../../types';
import { ReceiptModal } from '../pos/ReceiptModal';

interface WarrantyMatch {
  sale: SaleTransaction;
  invoiceNo: string;
  saleDate: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  item: SaleItem;
  productModel?: string;
  supplier: Supplier | null;
  supplierName: string;
  matchedPurchase: Purchase | null;
  matchedPurchaseItem: PurchaseItem | null;
  warrantyPeriod: string;
  expiryDate: Date | null;
  isExpired: boolean;
  daysRemaining: number;
  daysElapsed: number;
  totalDays: number;
  percentElapsed: number;
}

export const WarrantyCheckView: React.FC = () => {
  const { sales, purchases, suppliers, products, customers, settings, formatMoney } = useApp();

  const [lookupQuery, setLookupQuery] = useState('');
  const [printingCert, setPrintingCert] = useState<WarrantyMatch | null>(null);
  const [viewingInvoiceSale, setViewingInvoiceSale] = useState<SaleTransaction | null>(null);

  // Helper to calculate warranty expiration from sale date and warranty string
  const calculateWarranty = (saleDateStr: string, warrantyStr: string) => {
    const saleDate = new Date(saleDateStr);
    const now = new Date();
    const lower = (warrantyStr || '').toLowerCase().trim();

    if (!lower || lower === 'none' || lower === 'no warranty') {
      return {
        expiryDate: null,
        isExpired: true,
        daysRemaining: 0,
        daysElapsed: 0,
        totalDays: 0,
        percentElapsed: 100,
      };
    }

    const expiryDate = new Date(saleDate);

    if (lower.includes('lifetime')) {
      expiryDate.setFullYear(expiryDate.getFullYear() + 100);
    } else if (lower.includes('day')) {
      const numMatch = lower.match(/\d+/);
      const days = numMatch ? parseInt(numMatch[0], 10) : 7;
      expiryDate.setDate(expiryDate.getDate() + days);
    } else if (lower.includes('week')) {
      const numMatch = lower.match(/\d+/);
      const weeks = numMatch ? parseInt(numMatch[0], 10) : 1;
      expiryDate.setDate(expiryDate.getDate() + weeks * 7);
    } else if (lower.includes('year')) {
      const numMatch = lower.match(/\d+/);
      const years = numMatch ? parseInt(numMatch[0], 10) : 1;
      expiryDate.setFullYear(expiryDate.getFullYear() + years);
    } else {
      const numMatch = lower.match(/\d+/);
      const months = numMatch ? parseInt(numMatch[0], 10) : 12;
      expiryDate.setMonth(expiryDate.getMonth() + months);
    }

    const msPerDay = 1000 * 60 * 60 * 24;
    const totalDays = Math.max(1, Math.round((expiryDate.getTime() - saleDate.getTime()) / msPerDay));
    const daysElapsed = Math.max(0, Math.round((now.getTime() - saleDate.getTime()) / msPerDay));
    const daysRemaining = Math.max(0, Math.round((expiryDate.getTime() - now.getTime()) / msPerDay));
    const isExpired = now.getTime() > expiryDate.getTime();
    const percentElapsed = Math.min(100, Math.max(0, (daysElapsed / totalDays) * 100));

    return {
      expiryDate,
      isExpired,
      daysRemaining,
      daysElapsed,
      totalDays,
      percentElapsed,
    };
  };

  // Find all warranty matches across sales transactions with full Sell & Supplier traceability
  const searchResults: WarrantyMatch[] = useMemo(() => {
    const q = lookupQuery.toLowerCase().trim();
    if (!q) return [];

    const matches: WarrantyMatch[] = [];

    sales.forEach((sale) => {
      const matchInvoice = sale.invoiceNo.toLowerCase().includes(q);
      const matchPhone = sale.customerPhone.toLowerCase().includes(q);
      const matchCustomer = sale.customerName.toLowerCase().includes(q);

      const matchedCustomer = customers.find(
        (c) =>
          (sale.customerPhone && c.phone.trim() === sale.customerPhone.trim()) ||
          c.name.toLowerCase() === sale.customerName.trim().toLowerCase()
      );

      sale.items.forEach((item) => {
        const matchedProduct = products.find(
          (p) => p.id === item.productId || p.sku.toLowerCase() === item.sku.toLowerCase()
        );

        // Resolve matching purchase (prioritize matching serial, then latest purchase on/before sale date, then any purchase of this product)
        const itemSerials: string[] = [];
        if (item.serialNumber?.trim()) itemSerials.push(item.serialNumber.trim().toLowerCase());
        item.serialNumbers?.forEach((sn) => {
          if (sn?.trim()) itemSerials.push(sn.trim().toLowerCase());
        });

        const candidatePurchases = purchases
          .map((p) => {
            const pItem = p.items.find(
              (pi) => pi.productId === item.productId || pi.sku.toLowerCase() === item.sku.toLowerCase()
            );
            return pItem ? { purchase: p, purchaseItem: pItem } : null;
          })
          .filter((entry): entry is { purchase: Purchase; purchaseItem: PurchaseItem } => entry !== null);

        const saleTime = new Date(sale.date).getTime();
        const exactSerialPurchase =
          itemSerials.length > 0
            ? candidatePurchases.find(({ purchaseItem }) =>
                (purchaseItem.serialNumbers || []).some((sn) =>
                  itemSerials.includes(sn.trim().toLowerCase())
                )
              )
            : undefined;

        const beforeSalePurchase = candidatePurchases
          .filter(({ purchase }) => new Date(purchase.date).getTime() <= saleTime)
          .sort((a, b) => new Date(b.purchase.date).getTime() - new Date(a.purchase.date).getTime())[0];

        const resolvedPurchaseEntry =
          exactSerialPurchase || beforeSalePurchase || candidatePurchases[0] || null;

        const resolvedSupplierId =
          item.supplierId ||
          resolvedPurchaseEntry?.purchase.supplierId ||
          matchedProduct?.supplierId ||
          '';
        const resolvedSupplierNameRaw =
          item.supplierName ||
          resolvedPurchaseEntry?.purchase.supplierName ||
          matchedProduct?.supplierName ||
          '';

        const matchedSupplier =
          suppliers.find(
            (s) =>
              (resolvedSupplierId && s.id === resolvedSupplierId) ||
              (resolvedSupplierNameRaw &&
                s.name.toLowerCase() === resolvedSupplierNameRaw.trim().toLowerCase())
          ) || null;

        const finalSupplierName =
          matchedSupplier?.name || resolvedSupplierNameRaw || 'Not Linked / Direct Stock';

        const matchSku = item.sku.toLowerCase().includes(q);
        const matchBarcode = item.barcode ? item.barcode.toLowerCase().includes(q) : false;
        const matchName = item.productName.toLowerCase().includes(q);
        const matchModel = matchedProduct?.model
          ? matchedProduct.model.toLowerCase().includes(q)
          : false;
        const matchSupplier =
          finalSupplierName.toLowerCase().includes(q) ||
          (matchedSupplier?.phone ? matchedSupplier.phone.toLowerCase().includes(q) : false);
        const matchSerial =
          (item.serialNumber && item.serialNumber.toLowerCase().includes(q)) ||
          (item.serialNumbers && item.serialNumbers.some((s) => s.toLowerCase().includes(q)));

        if (
          matchInvoice ||
          matchPhone ||
          matchCustomer ||
          matchSku ||
          matchBarcode ||
          matchName ||
          matchModel ||
          matchSupplier ||
          matchSerial
        ) {
          const wInfo = calculateWarranty(sale.date, item.warrantyPeriod);
          matches.push({
            sale,
            invoiceNo: sale.invoiceNo,
            saleDate: sale.date,
            customerName: sale.customerName,
            customerPhone: sale.customerPhone,
            customerAddress: matchedCustomer?.address || sale.customerEmail,
            item,
            productModel: matchedProduct?.model,
            supplier: matchedSupplier,
            supplierName: finalSupplierName,
            matchedPurchase: resolvedPurchaseEntry?.purchase || null,
            matchedPurchaseItem: resolvedPurchaseEntry?.purchaseItem || null,
            warrantyPeriod: item.warrantyPeriod,
            ...wInfo,
          });
        }
      });
    });

    return matches;
  }, [sales, purchases, suppliers, products, customers, lookupQuery]);

  // Suggested quick searches from actual data
  const sampleSuggestions = useMemo(() => {
    if (sales.length === 0) return [];
    const firstSale = sales[0];
    const secondSale = sales[1] || sales[0];
    const firstSerial =
      firstSale.items[0]?.serialNumber || firstSale.items[0]?.serialNumbers?.[0];
    return [
      { label: `Invoice: ${firstSale.invoiceNo}`, query: firstSale.invoiceNo },
      firstSerial
        ? { label: `Serial: ${firstSerial}`, query: firstSerial }
        : { label: `SKU: ${firstSale.items[0]?.sku}`, query: firstSale.items[0]?.sku },
      { label: `Customer: ${secondSale.customerName}`, query: secondSale.customerName },
    ].filter((s) => Boolean(s.query));
  }, [sales]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-indigo-600 mb-1">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Warranty Authentication Portal
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Instant Product Warranty &amp; Traceability Lookup
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter an Invoice Number, Serial/IMEI, Product Name, Model, SKU, Customer Phone, or Supplier Name to view complete sell details, supplier information, and warranty status.
          </p>

          {/* Search Input Box */}
          <div className="mt-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Invoice No, Serial/IMEI, Product, Model, Customer Phone, or Supplier..."
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              className="w-full pl-10 pr-24 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            {lookupQuery && (
              <button
                onClick={() => setLookupQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 px-2 py-1 bg-slate-200 rounded"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Suggestions */}
          {sampleSuggestions.length > 0 && !lookupQuery && (
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
              <span className="text-slate-400">Try sample query:</span>
              {sampleSuggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => setLookupQuery(s.query)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-mono text-[11px] transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Results Section */}
      {lookupQuery && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Found <strong className="text-slate-800">{searchResults.length}</strong> registered warranty item(s) matching "{lookupQuery}"
            </span>
          </div>

          {searchResults.length === 0 ? (
            <div className="bg-white p-12 rounded-xl border border-slate-200 text-center space-y-2">
              <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-900">No Registered Warranty Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No active or historical sales match "{lookupQuery}". Please check the invoice number, serial, or product name and try again.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {searchResults.map((match, idx) => {
                const {
                  sale,
                  invoiceNo,
                  saleDate,
                  customerName,
                  customerPhone,
                  customerAddress,
                  item,
                  productModel,
                  supplier,
                  supplierName,
                  matchedPurchase,
                  matchedPurchaseItem,
                  warrantyPeriod,
                  expiryDate,
                  isExpired,
                  daysRemaining,
                  daysElapsed,
                  percentElapsed,
                } = match;

                const lowerWar = (warrantyPeriod || '').toLowerCase();
                const hasNoWarranty =
                  !lowerWar || lowerWar === 'none' || lowerWar === 'no warranty';
                const serialLabel =
                  item.serialNumber ||
                  (item.serialNumbers && item.serialNumbers.length > 0
                    ? item.serialNumbers.join(', ')
                    : '');
                const resolvedBuyCost = matchedPurchaseItem?.unitCost ?? item.unitCost;

                return (
                  <div
                    key={idx}
                    className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
                  >
                    <div>
                      {/* Top Status Badge & Invoice No */}
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                          <div className="text-[11px] text-slate-400 uppercase font-mono">
                            Invoice Ref
                          </div>
                          <div className="font-bold font-mono text-sm text-indigo-700">
                            {invoiceNo}
                          </div>
                        </div>

                        <div>
                          {hasNoWarranty ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>No Warranty</span>
                            </span>
                          ) : isExpired ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Warranty Expired</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Active Warranty ({daysRemaining} days left)</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Product Details */}
                      <div className="mt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-bold text-slate-900">{item.productName}</h2>
                          {productModel && (
                            <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-semibold text-slate-700">
                              Model: {productModel}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">
                          SKU: {item.sku}
                          {item.brandName ? ` · Brand: ${item.brandName}` : ''}
                          {item.barcode ? ` · Barcode: ${item.barcode}` : ''}
                        </div>
                        {serialLabel && (
                          <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 text-[11px] font-mono font-semibold">
                            <span>S/N (IMEI):</span>
                            <span>{serialLabel}</span>
                          </div>
                        )}
                      </div>

                      {/* SELL DETAILS CARD */}
                      <div className="mt-4 p-3.5 bg-indigo-50/50 border border-indigo-200/80 rounded-xl space-y-2.5 text-xs">
                        <div className="flex items-center justify-between pb-1.5 border-b border-indigo-200/60">
                          <span className="font-bold text-indigo-900 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                            <Receipt className="w-3.5 h-3.5 text-indigo-600" />
                            Sell Details (Customer &amp; Invoice)
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sale.dueAmount > 0.01
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {sale.status} · {sale.paymentMethod}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                          <div>
                            <span className="text-slate-500 block text-[10px]">Customer Name</span>
                            <span className="font-bold text-slate-900 flex items-center gap-1">
                              <User className="w-3 h-3 text-indigo-600 shrink-0" />
                              <span className="truncate">{customerName}</span>
                            </span>
                            <span className="text-[11px] text-slate-600 font-mono block">
                              {customerPhone}
                            </span>
                            {customerAddress && (
                              <span className="text-[10px] text-slate-500 block truncate">
                                {customerAddress}
                              </span>
                            )}
                          </div>

                          <div>
                            <span className="text-slate-500 block text-[10px]">Sale Date &amp; Time</span>
                            <span className="font-semibold text-slate-900 block">
                              {new Date(saleDate).toLocaleDateString()}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono block">
                              {new Date(saleDate).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {sale.soldBy && (
                              <span className="text-[10px] text-slate-600 block truncate">
                                Sold By: <strong>{sale.soldBy}</strong>
                              </span>
                            )}
                          </div>

                          <div>
                            <span className="text-slate-500 block text-[10px]">Item Sell Price × Qty</span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {formatMoney(item.unitPrice)} × {item.quantity} ={' '}
                              {formatMoney(item.subtotal)}
                            </span>
                          </div>

                          <div>
                            <span className="text-slate-500 block text-[10px]">
                              Invoice Total / Paid / Due
                            </span>
                            <span className="font-semibold text-slate-800 tabular-nums">
                              {formatMoney(sale.grandTotal)} /{' '}
                              <span className="text-emerald-700">{formatMoney(sale.paidAmount)}</span>
                              {sale.dueAmount > 0.01 && (
                                <>
                                  {' '}
                                  /{' '}
                                  <span className="text-rose-600 font-bold">
                                    Due {formatMoney(sale.dueAmount)}
                                  </span>
                                </>
                              )}
                            </span>
                          </div>
                        </div>

                        {sale.cashierNote && (
                          <div className="pt-1.5 border-t border-indigo-200/50 text-[11px] text-slate-600">
                            <span className="font-semibold">Sale Note:</span> {sale.cashierNote}
                          </div>
                        )}
                      </div>

                      {/* SUPPLIER DETAILS CARD */}
                      <div className="mt-3 p-3.5 bg-amber-50/50 border border-amber-200/80 rounded-xl space-y-2.5 text-xs">
                        <div className="flex items-center justify-between pb-1.5 border-b border-amber-200/60">
                          <span className="font-bold text-amber-950 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5 text-amber-700" />
                            Supplier &amp; Purchase Details
                          </span>
                          <span className="text-[10px] font-semibold text-slate-600">
                            Warranty: <strong className="text-slate-900">{warrantyPeriod || 'None'}</strong>
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                          <div>
                            <span className="text-slate-500 block text-[10px]">Supplier Name</span>
                            <span className="font-bold text-slate-900 block">
                              {supplierName}
                            </span>
                            {supplier?.phone && (
                              <span className="text-[11px] text-slate-700 font-mono flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3 text-amber-700 shrink-0" />
                                {supplier.phone}
                              </span>
                            )}
                          </div>

                          <div>
                            <span className="text-slate-500 block text-[10px]">Supplier Address</span>
                            <span className="text-slate-800 flex items-start gap-1">
                              <MapPin className="w-3 h-3 text-amber-700 shrink-0 mt-0.5" />
                              <span>{supplier?.address || 'Not recorded'}</span>
                            </span>
                            {supplier?.email && (
                              <span className="text-[10px] text-slate-500 block mt-0.5">
                                {supplier.email}
                              </span>
                            )}
                          </div>

                          <div>
                            <span className="text-slate-500 block text-[10px]">
                              Purchase Invoice &amp; Date
                            </span>
                            {matchedPurchase ? (
                              <span className="font-semibold text-slate-900 font-mono block">
                                {matchedPurchase.invoiceNo} ·{' '}
                                <span className="font-sans font-normal text-slate-600">
                                  {new Date(matchedPurchase.date).toLocaleDateString()}
                                </span>
                              </span>
                            ) : (
                              <span className="text-slate-500">Initial / Direct Stock</span>
                            )}
                          </div>

                          <div>
                            <span className="text-slate-500 block text-[10px]">
                              Purchase Cost (Unit)
                            </span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {formatMoney(resolvedBuyCost)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Warranty Progress Visual Bar */}
                      {!hasNoWarranty && expiryDate && (
                        <div className="mt-4 space-y-1.5 text-xs">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-500">
                              Sold: {new Date(saleDate).toLocaleDateString()}
                            </span>
                            <span
                              className={
                                isExpired ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'
                              }
                            >
                              {isExpired ? 'Expired: ' : 'Valid until: '}
                              {expiryDate.toLocaleDateString()}
                            </span>
                          </div>

                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${percentElapsed}%` }}
                              className={`h-full rounded-full transition-all ${
                                isExpired ? 'bg-rose-500' : 'bg-emerald-500'
                              }`}
                            />
                          </div>

                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>{daysElapsed} days elapsed</span>
                            <span>
                              {isExpired ? 'Expired' : `${daysRemaining} days remaining`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500">
                        Quantity covered:{' '}
                        <strong className="text-slate-800">{item.quantity} unit(s)</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewingInvoiceSale(sale)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Invoice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrintingCert(match)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Claim Slip</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Default State when no query is typed */}
      {!lookupQuery && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-xs text-slate-900">Serial &amp; SKU Tracking</h3>
            <p className="text-xs text-slate-500">
              Instantly resolve product origins, sell invoices, and supplier shipment dates.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-xs text-slate-900">Validity Verification</h3>
            <p className="text-xs text-slate-500">
              Automatic date math calculates exact days remaining or date of warranty expiration.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-xs text-slate-900">Vendor Source Traceability</h3>
            <p className="text-xs text-slate-500">
              View complete supplier name, phone, address, and purchase invoice for return-to-vendor (RTV) claims.
            </p>
          </div>
        </div>
      )}

      {/* PRINTABLE WARRANTY CERTIFICATE MODAL */}
      {printingCert && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="no-print p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Warranty Claim Certificate</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg text-xs flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setPrintingCert(null)}
                  className="px-2.5 py-1 text-slate-400 hover:text-slate-600"
                >
                  Close
                </button>
              </div>
            </div>

            <div id="printable-receipt" className="p-6 font-mono text-xs text-slate-900 bg-white space-y-4">
              <div className="text-center pb-3 border-b border-slate-300">
                <h1 className="text-base font-bold uppercase">{settings.shopName}</h1>
                <p className="text-[11px] text-slate-600">OFFICIAL WARRANTY CLAIM / SERVICE SLIP</p>
                <p className="text-[10px] text-slate-500">
                  {settings.phone} · {settings.email}
                </p>
              </div>

              {/* Sell Details in Print Slip */}
              <div className="space-y-1 text-[11px] py-2 border-b border-slate-200">
                <div className="font-bold text-slate-900 uppercase text-[10px] mb-1">
                  Sell Details
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ORIGINAL INVOICE:</span>
                  <span className="font-bold">{printingCert.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SELL DATE:</span>
                  <span>{new Date(printingCert.saleDate).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">CUSTOMER:</span>
                  <span className="font-semibold">{printingCert.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">CUSTOMER CONTACT:</span>
                  <span>{printingCert.customerPhone}</span>
                </div>
                {printingCert.customerAddress && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">ADDRESS:</span>
                    <span>{printingCert.customerAddress}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">SELL PRICE × QTY:</span>
                  <span>
                    {formatMoney(printingCert.item.unitPrice)} × {printingCert.item.quantity} ={' '}
                    {formatMoney(printingCert.item.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PAYMENT:</span>
                  <span>
                    {printingCert.sale.paymentMethod} ({printingCert.sale.status})
                  </span>
                </div>
                {printingCert.sale.soldBy && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">SOLD BY:</span>
                    <span>{printingCert.sale.soldBy}</span>
                  </div>
                )}
              </div>

              {/* Supplier Details in Print Slip */}
              <div className="space-y-1 text-[11px] py-2 border-b border-slate-200">
                <div className="font-bold text-slate-900 uppercase text-[10px] mb-1">
                  Supplier Details
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SUPPLIER NAME:</span>
                  <span className="font-semibold">{printingCert.supplierName}</span>
                </div>
                {printingCert.supplier?.phone && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">SUPPLIER PHONE:</span>
                    <span>{printingCert.supplier.phone}</span>
                  </div>
                )}
                {printingCert.supplier?.address && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">SUPPLIER ADDRESS:</span>
                    <span>{printingCert.supplier.address}</span>
                  </div>
                )}
                {printingCert.matchedPurchase && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">PURCHASE INV / DATE:</span>
                    <span>
                      {printingCert.matchedPurchase.invoiceNo} (
                      {new Date(printingCert.matchedPurchase.date).toLocaleDateString()})
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1 text-[11px]">
                <div className="font-bold">
                  {printingCert.item.productName}
                  {printingCert.productModel ? ` (${printingCert.productModel})` : ''}
                </div>
                <div className="text-slate-500">SKU: {printingCert.item.sku}</div>
                {(printingCert.item.serialNumber ||
                  (printingCert.item.serialNumbers &&
                    printingCert.item.serialNumbers.length > 0)) && (
                  <div className="font-mono text-indigo-800 font-semibold">
                    SERIAL / IMEI:{' '}
                    {printingCert.item.serialNumber ||
                      printingCert.item.serialNumbers?.join(', ')}
                  </div>
                )}
                <div className="text-slate-500">Warranty Term: {printingCert.warrantyPeriod}</div>
                <div className="font-bold mt-1">
                  Status:{' '}
                  <span className={printingCert.isExpired ? 'text-rose-600' : 'text-emerald-700'}>
                    {printingCert.isExpired
                      ? 'EXPIRED'
                      : `ACTIVE (${printingCert.daysRemaining} days left)`}
                  </span>
                </div>
              </div>

              <div className="pt-4 text-center text-[10px] text-slate-500 border-t border-slate-200">
                <p>
                  Present this certificate along with the defective device for warranty RMA verification.
                </p>
                <p className="mt-1 font-bold text-slate-800">
                  Auth Code: {printingCert.invoiceNo}-RMA
                </p>
              </div>
            </div>

            <div className="no-print p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setPrintingCert(null)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Original Sale Invoice Modal */}
      {viewingInvoiceSale && (
        <ReceiptModal
          sale={viewingInvoiceSale}
          onClose={() => setViewingInvoiceSale(null)}
        />
      )}
    </div>
  );
};
