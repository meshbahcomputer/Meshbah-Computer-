import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SalesReturn, SalesReturnItem } from '../../types';

export const SalesReturnsView: React.FC = () => {
  const { salesReturns, recordSalesReturn, sales, products, formatMoney } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingReturn, setViewingReturn] = useState<SalesReturn | null>(null);

  // Form State
  const [invoiceLookup, setInvoiceLookup] = useState('');
  const [matchedSale, setMatchedSale] = useState<any | null>(null);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [returnQuantity, setReturnQuantity] = useState(1);
  const [returnPrice, setReturnPrice] = useState<number>(0);
  const [returnSerial, setReturnSerial] = useState('');
  const [returnReason, setReturnReason] = useState<SalesReturnItem['reason']>('Defective / Hardware Issue');
  const [returnAction, setReturnAction] = useState<SalesReturnItem['action']>('Restock to Inventory');
  const [refundMethod, setRefundMethod] = useState<SalesReturn['refundMethod']>('Cash');
  const [returnNotes, setReturnNotes] = useState('');
  const [formError, setFormError] = useState('');

  const filteredReturns = useMemo(() => {
    return salesReturns.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      return (
        !q ||
        r.returnNo.toLowerCase().includes(q) ||
        r.originalInvoiceNo.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.items.some((i) => i.productName.toLowerCase().includes(q) || (i.serialNumber && i.serialNumber.toLowerCase().includes(q)))
      );
    });
  }, [salesReturns, searchQuery]);

  const handleLookupInvoice = () => {
    if (!invoiceLookup.trim()) return;
    const sale = sales.find((s) => s.invoiceNo.toLowerCase() === invoiceLookup.trim().toLowerCase());
    if (sale) {
      setMatchedSale(sale);
      if (sale.items[0]) {
        setSelectedProductId(sale.items[0].productId);
        setReturnPrice(sale.items[0].unitPrice);
        setReturnSerial(sale.items[0].serialNumber || '');
      }
      setFormError('');
    } else {
      setFormError(`No sale invoice found matching "${invoiceLookup}"`);
    }
  };

  const handleOpenNewReturn = () => {
    setInvoiceLookup('');
    setMatchedSale(null);
    setSelectedProductId('');
    setReturnQuantity(1);
    setReturnPrice(0);
    setReturnSerial('');
    setReturnReason('Defective / Hardware Issue');
    setReturnAction('Restock to Inventory');
    setRefundMethod('Cash');
    setReturnNotes('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedSale) {
      setFormError('Please enter a valid Sale Invoice number first');
      return;
    }
    const item = matchedSale.items.find((i: any) => i.productId === selectedProductId);
    if (!item) {
      setFormError('Please select a product from the invoice');
      return;
    }

    const totalRefund = returnPrice * returnQuantity;

    const returnItem: SalesReturnItem = {
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      quantity: returnQuantity,
      unitPrice: returnPrice,
      subtotal: totalRefund,
      serialNumber: returnSerial.trim() || undefined,
      reason: returnReason,
      action: returnAction,
    };

    recordSalesReturn({
      originalInvoiceNo: matchedSale.invoiceNo,
      saleId: matchedSale.id,
      date: new Date().toISOString(),
      customerName: matchedSale.customerName,
      customerPhone: matchedSale.customerPhone,
      items: [returnItem],
      totalRefundAmount: totalRefund,
      refundMethod,
      notes: returnNotes.trim() || undefined,
      processedBy: 'Store Associate',
    });

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-600 font-bold text-xs uppercase tracking-wider mb-1">
            <Undo2 className="w-4 h-4" />
            <span>After-Sales Support &amp; RTV Claims</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Sales Returns &amp; Warranty Claim Adjustments
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Process customer item returns, warranty hardware replacements, restock valid units, or forward defective items to vendor.
          </p>
        </div>

        <button
          onClick={handleOpenNewReturn}
          className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0"
        >
          <Undo2 className="w-4 h-4" />
          <span>Process Return / RMA</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search returns by Return #, original invoice, customer or serial number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-rose-500"
          />
        </div>
      </div>

      {/* Returns Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Return No / Date</th>
                <th className="py-3 px-4 font-semibold">Original Invoice</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Returned Item</th>
                <th className="py-3 px-4 font-semibold">Action Taken</th>
                <th className="py-3 px-4 font-semibold text-right">Refund Value</th>
                <th className="py-3 px-4 font-semibold text-center">Credit Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReturns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No sales return records found.
                  </td>
                </tr>
              ) : (
                filteredReturns.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{ret.returnNo}</div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(ret.date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-indigo-700">
                      {ret.originalInvoiceNo}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{ret.customerName}</div>
                      <div className="text-[11px] text-slate-500">{ret.customerPhone}</div>
                    </td>
                    <td className="py-3 px-4">
                      {ret.items.map((it, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <div className="font-semibold text-slate-800">
                            {it.productName} (x{it.quantity})
                          </div>
                          {it.serialNumber && (
                            <div className="font-mono text-[10px] text-indigo-700">
                              S/N: {it.serialNumber}
                            </div>
                          )}
                          <div className="text-[10px] text-slate-500 italic">
                            Reason: {it.reason}
                          </div>
                        </div>
                      ))}
                    </td>
                    <td className="py-3 px-4">
                      {ret.items[0]?.action === 'Restock to Inventory' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Restocked to Stock</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          <ShieldAlert className="w-3 h-3 text-amber-600" />
                          <span>Faulty / Vendor RMA</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-rose-700 tabular-nums">
                      {formatMoney(ret.totalRefundAmount)}
                      <div className="text-[10px] text-slate-400 font-normal">via {ret.refundMethod}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setViewingReturn(ret)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Credit Note</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Record Return */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Undo2 className="w-4 h-4 text-rose-600" />
                <span>Process Item Return &amp; Warranty Claim</span>
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReturn} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Invoice Lookup */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Original Invoice Number *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. INV-2026-8001"
                    value={invoiceLookup}
                    onChange={(e) => setInvoiceLookup(e.target.value)}
                    className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={handleLookupInvoice}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold"
                  >
                    Lookup
                  </button>
                </div>
              </div>

              {matchedSale && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg space-y-2">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-indigo-900">Customer: {matchedSale.customerName}</span>
                    <span className="text-indigo-700">{matchedSale.customerPhone}</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Item to Return:</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        const it = matchedSale.items.find((i: any) => i.productId === e.target.value);
                        if (it) {
                          setReturnPrice(it.unitPrice);
                          setReturnSerial(it.serialNumber || '');
                        }
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                    >
                      {matchedSale.items.map((it: any) => (
                        <option key={it.productId} value={it.productId}>
                          {it.productName} ({formatMoney(it.unitPrice)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Return Reason *</label>
                  <select
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Defective / Hardware Issue">Defective / Hardware Issue</option>
                    <option value="Customer Return / Change of Mind">Customer Return / Change of Mind</option>
                    <option value="Wrong Model Delivered">Wrong Model Delivered</option>
                    <option value="Physical Damage">Physical Damage</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock Action *</label>
                  <select
                    value={returnAction}
                    onChange={(e) => setReturnAction(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                  >
                    <option value="Restock to Inventory">Restock to Inventory (+1 Stock)</option>
                    <option value="Faulty (Vendor Warranty Claim / RTV)">Faulty (Vendor RMA / RTV)</option>
                    <option value="Scrapped / Write-off">Scrapped / Write-off</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Refund Method *</label>
                  <select
                    value={refundMethod}
                    onChange={(e) => setRefundMethod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Cash">Cash Return</option>
                    <option value="bKash">bKash Refund</option>
                    <option value="Nagad">Nagad Refund</option>
                    <option value="Store Credit">Store Credit Voucher</option>
                    <option value="Adjustment">Due Adjustment</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Serial / IMEI Code</label>
                  <input
                    type="text"
                    placeholder="e.g. IMEI-358921109..."
                    value={returnSerial}
                    onChange={(e) => setReturnSerial(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Return Notes / Technician Report</label>
                <input
                  type="text"
                  placeholder="e.g. Left earpiece no sound, battery health issue..."
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-xs"
                >
                  Confirm Return &amp; Issue Refund
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW RETURN CREDIT SLIP MODAL */}
      {viewingReturn && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="no-print p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Sales Return Credit Voucher</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg text-xs flex items-center gap-1 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button onClick={() => setViewingReturn(null)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div id="printable-receipt" className="p-6 font-mono text-xs text-slate-900 bg-white space-y-4">
              <div className="text-center pb-3 border-b border-slate-300">
                <h1 className="text-base font-bold uppercase">OFFICIAL SALES RETURN VOUCHER</h1>
                <p className="text-[11px] text-slate-500">Credit Note &amp; Customer Refund Slip</p>
              </div>

              <div className="space-y-1.5 text-[11px] py-2 border-b border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-500">RETURN NO:</span>
                  <span className="font-bold text-rose-700">{viewingReturn.returnNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ORIGINAL SALE INVOICE:</span>
                  <span className="font-bold">{viewingReturn.originalInvoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">CUSTOMER NAME:</span>
                  <span className="font-semibold">{viewingReturn.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PHONE:</span>
                  <span>{viewingReturn.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">REFUND METHOD:</span>
                  <span className="font-semibold">{viewingReturn.refundMethod}</span>
                </div>
              </div>

              <div>
                <h3 className="font-bold mb-2">RETURNED ITEMS:</h3>
                <div className="border border-slate-200 rounded overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-1.5 px-2">Item Description</th>
                        <th className="py-1.5 px-2 text-center">Qty</th>
                        <th className="py-1.5 px-2 text-right">Refund Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingReturn.items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5 px-2">
                            <div className="font-semibold">{it.productName}</div>
                            {it.serialNumber && (
                              <div className="text-[9px] text-indigo-700 font-mono">
                                S/N: {it.serialNumber}
                              </div>
                            )}
                            <div className="text-[10px] text-slate-400">Action: {it.action}</div>
                          </td>
                          <td className="py-1.5 px-2 text-center font-bold">{it.quantity}</td>
                          <td className="py-1.5 px-2 text-right font-bold text-rose-700 tabular-nums">
                            {formatMoney(it.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>TOTAL REFUNDED / ADJUSTED:</span>
                <span className="text-rose-700 tabular-nums">{formatMoney(viewingReturn.totalRefundAmount)}</span>
              </div>

              {viewingReturn.notes && (
                <div className="p-2 bg-slate-50 rounded text-[11px]">
                  <strong>Remarks: </strong>
                  {viewingReturn.notes}
                </div>
              )}

              <div className="pt-8 grid grid-cols-2 text-center text-[10px] text-slate-500">
                <div className="border-t border-slate-300 pt-1">
                  Customer Signature
                </div>
                <div className="border-t border-slate-300 pt-1">
                  Store Manager Authorization
                </div>
              </div>
            </div>

            <div className="no-print p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setViewingReturn(null)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
