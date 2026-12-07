import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  MessageSquare,
  Printer,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SaleTransaction } from '../../types';

import { A4CashMemo } from '../invoices/A4CashMemo';

interface ReceiptModalProps {
  sale: SaleTransaction;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  const { settings, formatMoney, activeBranch } = useApp();
  const [printFormat, setPrintFormat] = useState<'thermal' | 'a4'>(settings.defaultReceiptFormat || 'thermal');
  const [showSMSDrawer, setShowSMSDrawer] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const smsText = `Dear ${sale.customerName}, thanks for shopping at ${settings.shopName}! Invoice #${sale.invoiceNo}. Total: ${formatMoney(sale.grandTotal)}, Paid: ${formatMoney(sale.paidAmount)}${sale.dueAmount > 0 ? `, Due: ${formatMoney(sale.dueAmount)}` : ''}. Warranty active. Helpline: ${settings.phone}`;

  return createPortal(
    <div
      className={`a4-print-root ${
        printFormat === 'a4' ? 'print-a4-mode' : ''
      } fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs print:backdrop-blur-none flex items-center justify-center p-2 sm:p-4 print:static print:inset-auto print:p-0 print:bg-white print:block print:overflow-visible`}
    >
      <div
        className={`bg-white rounded-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] transition-all print:block print:w-full print:max-w-none print:max-h-none print:overflow-visible print:shadow-none print:border-none print:rounded-none ${
          printFormat === 'a4' ? 'max-w-5xl' : 'max-w-md'
        }`}
      >
        {/* Modal Top Control Bar (Hidden during browser print) */}
        <div className="no-print p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <div>
              <span className="text-sm font-bold text-slate-800 block">Sale Invoice &amp; Customer Receipt</span>
              <span className="text-[11px] text-slate-500 font-mono">{sale.invoiceNo}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Format Switcher */}
            <div className="flex bg-slate-200 p-0.5 rounded-lg text-xs font-semibold">
              <button
                onClick={() => setPrintFormat('thermal')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                  printFormat === 'thermal' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Thermal (80mm)</span>
              </button>
              <button
                onClick={() => setPrintFormat('a4')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                  printFormat === 'a4' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>A4 Standard</span>
              </button>
            </div>

            {/* Simulated SMS button */}
            <button
              onClick={() => setShowSMSDrawer(!showSMSDrawer)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors"
              title="Preview Automated SMS notification"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Customer SMS</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print {printFormat === 'thermal' ? 'Slip' : 'A4 Invoice'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Simulated SMS Preview Banner (Toggleable) */}
        {showSMSDrawer && (
          <div className="no-print p-3 bg-emerald-50 border-b border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-950">
            <Smartphone className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-bold text-emerald-900 flex items-center justify-between">
                <span>Automated SMS Dispatch (To: {sale.customerPhone})</span>
                <span className="text-[10px] text-emerald-700 font-normal">Sent via RetailPulse SMS Gateway</span>
              </div>
              <p className="mt-1 font-mono text-[11px] bg-white/80 p-2 rounded border border-emerald-200 text-slate-800">
                "{smsText}"
              </p>
            </div>
            <button onClick={() => setShowSMSDrawer(false)} className="text-emerald-700 hover:text-emerald-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Printable Container */}
        <div
          id="printable-receipt"
          className={`p-4 sm:p-6 overflow-y-auto flex-1 ${
            printFormat === 'a4' ? 'bg-slate-100' : 'bg-white'
          }`}
        >
          {printFormat === 'thermal' ? (
            /* THERMAL POS SLIP (80mm) */
            <div className="font-mono text-xs text-slate-900 max-w-sm mx-auto space-y-3 print:p-[6mm]">
              {/* Header */}
              <div className="text-center pb-3 border-b border-dashed border-slate-300">
                <h1 className="text-base font-bold uppercase tracking-wider">{settings.shopName || 'Retail Store'}</h1>
                {settings.tagline ? <p className="text-[10px] text-slate-600 mt-0.5">{settings.tagline}</p> : null}
                <p className="text-[10px] text-slate-600 mt-0.5">{settings.address}</p>
                <p className="text-[10px] text-slate-600">Tel: {settings.phone} · {settings.email}</p>
                <div className="text-[9px] text-slate-400 mt-1 uppercase">Outlet: {activeBranch.name}</div>
              </div>

              {/* Meta */}
              <div className="py-2 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">INVOICE NO:</span>
                  <span className="font-bold">{sale.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">DATE:</span>
                  <span>{new Date(sale.date).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">CUSTOMER:</span>
                  <span className="font-semibold">{sale.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PHONE:</span>
                  <span>{sale.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PAY VIA:</span>
                  <span className="font-bold uppercase text-indigo-700">{sale.paymentMethod}</span>
                </div>
                {sale.soldBy && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">CASHIER:</span>
                    <span>{sale.soldBy}</span>
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div className="py-2 border-b border-dashed border-slate-300">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-1">ITEM / S/N / WARRANTY</th>
                      <th className="pb-1 text-center">QTY</th>
                      <th className="pb-1 text-right">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sale.items.map((item, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="py-1.5 pr-1">
                          <div className="font-semibold text-slate-900">{item.productName}</div>
                          {(item.serialNumber || (item.serialNumbers && item.serialNumbers.length > 0)) && (
                            <div className="text-[10px] font-mono text-indigo-800 font-semibold mt-0.5">
                              S/N: {item.serialNumber || item.serialNumbers?.join(', ')}
                            </div>
                          )}
                          <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <ShieldCheck className="w-2.5 h-2.5 text-emerald-600 inline" />
                            <span>War: {item.warrantyPeriod || 'None'}</span>
                            <span>·</span>
                            <span>SKU: {item.sku}</span>
                          </div>
                        </td>
                        <td className="py-1.5 text-center font-bold tabular-nums">
                          {item.quantity}
                        </td>
                        <td className="py-1.5 text-right font-bold tabular-nums">
                          {formatMoney(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="py-2 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal:</span>
                  <span className="tabular-nums">{formatMoney(sale.subtotal)}</span>
                </div>
                {sale.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount:</span>
                    <span className="tabular-nums">-{formatMoney(sale.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>VAT / Tax ({settings.taxRatePercent}%):</span>
                  <span className="tabular-nums">{formatMoney(sale.taxAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>GRAND TOTAL:</span>
                  <span className="tabular-nums">{formatMoney(sale.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-700 pt-1">
                  <span>Paid ({sale.paymentMethod}):</span>
                  <span className="font-bold tabular-nums">{formatMoney(sale.paidAmount)}</span>
                </div>
                {sale.dueAmount > 0 ? (
                  <div className="flex justify-between text-rose-600 font-bold">
                    <span>REMAINING DUE:</span>
                    <span className="tabular-nums">{formatMoney(sale.dueAmount)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Status:</span>
                    <span>Paid in Full</span>
                  </div>
                )}
              </div>

              {/* Warranty QR Validation */}
              <div className="py-3 border-b border-dashed border-slate-300 text-center space-y-1">
                <div className="text-[10px] text-slate-500 uppercase tracking-widest">
                  OFFICIAL WARRANTY AUTHENTICATION
                </div>
                <div className="text-xs font-bold font-mono tracking-wider text-slate-900 bg-slate-100 py-1 px-3 rounded inline-block">
                  {sale.invoiceNo}
                </div>
                <div className="text-[10px] text-slate-700 text-left bg-slate-50 p-2 rounded border border-slate-200 mt-2 font-sans leading-relaxed">
                  <div className="font-bold text-slate-900 mb-0.5">ওয়ারেন্টির শর্তসমূহ :</div>
                  <p>
                    পুড়ে গেলে, ভেঙে গেলে, পাওয়ার না থাকলে, পানি ঢুকে নষ্ট হলে, স্টিকার ছিড়ে ফেললে, এলইডি প্যানেলে কার্বন জমলে, শারীরিক ক্ষতির কারণে নষ্ট হলে ওয়ারেন্টি প্রযোজ্য হবে না। ওয়ারেন্টি ডেলিভারি সময় ১৫ - ৩০ দিন। কুরিয়ার খরচ কাস্টমার বহন করবে। ওয়ারেন্টি ছাড়া প্রোডাক্ট নিজ দায়িত্বে চেক করে নিবেন। প্রোডাক্ট পরিবর্তন এবং ফেরত নেওয়া হয় না।
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-2 text-center text-[10px] text-slate-500">
                <p>{settings.receiptFooter}</p>
                <p className="mt-1 text-[9px] text-slate-400">Generated on {new Date().toLocaleDateString()}</p>
              </div>
            </div>
          ) : (
            /* PROFESSIONAL A4 CASH MEMO (COMPUTER, LAPTOP, PRINTER, CCTV & ACCESSORIES) */
            <div className="w-full flex justify-center py-2 print:py-0 print:block">
              <A4CashMemo sale={sale} onPrint={handlePrint} />
            </div>
          )}
        </div>

        {/* Modal Bottom Actions (Hidden during print) */}
        <div className="no-print p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500 font-medium">
            Active Format: <strong className="text-slate-800">{printFormat === 'thermal' ? 'Thermal 80mm' : 'A4 Standard Corporate'}</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg transition-colors"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
