import React from 'react';
import { SaleTransaction, UserAccount } from '../../types';
import { useApp } from '../../context/AppContext';

export interface A4CashMemoOverrides {
  customerAddress?: string;
  contactPerson?: string;
  salesMan?: string;
}

interface A4CashMemoProps {
  sale: SaleTransaction;
  overrides?: A4CashMemoOverrides;
  onPrint?: () => void;
}

function formatStaffDisplay(user: UserAccount): string {
  const lower = user.name.toLowerCase();
  if (lower.includes('proprietor') || lower.includes('sales')) {
    return user.name;
  }
  return user.role === 'admin'
    ? `${user.name} (Proprietor)`
    : `${user.name} (Sales Staff)`;
}

// Convert numeric amount to English words for authentic A4 cash memos
function numberToWords(num: number): string {
  const whole = Math.floor(Math.abs(num));
  if (whole === 0) return 'Zero';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
  ];

  const convertBelowThousand = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convertBelowThousand(n % 100) : '');
  };

  const parts: string[] = [];
  const crores = Math.floor(whole / 10000000);
  const lakhs = Math.floor((whole % 10000000) / 100000);
  const thousands = Math.floor((whole % 100000) / 1000);
  const remainder = whole % 1000;

  if (crores > 0) parts.push(`${convertBelowThousand(crores)} Crore`);
  if (lakhs > 0) parts.push(`${convertBelowThousand(lakhs)} Lakh`);
  if (thousands > 0) parts.push(`${convertBelowThousand(thousands)} Thousand`);
  if (remainder > 0) parts.push(convertBelowThousand(remainder));

  return parts.join(' ').trim();
}

// Deterministic decorative barcode bars derived from invoice number
function getBarcodePattern(code: string): number[] {
  const base = code || 'INV-2026-001';
  const bars: number[] = [];
  for (let i = 0; i < base.length; i++) {
    const ch = base.charCodeAt(i);
    bars.push((ch % 3) + 1, ((ch >> 1) % 2) + 1);
  }
  return bars.slice(0, 24);
}

export const A4CashMemo: React.FC<A4CashMemoProps> = ({ sale, overrides }) => {
  const { settings, formatMoney, customers, activeBranch, users } = useApp();

  const shopName = settings.shopName || 'Manha Computer';
  const shopSlogan =
    settings.tagline ||
    'Computer, Laptop, Printer, CCTV, Networking & Electronics Accessories Shop';
  const shopAddress =
    settings.address || 'Agrani Bank Ground Floor, Shibganj Bazar, Chapainawabganj';
  const shopHotline = settings.phone || '+880 1712-345678, +880 1912-345678';
  const shopEmail = settings.email || 'manhacomputer@gmail.com';

  // Lookup matching customer address if not overridden
  const matchedCustomer = customers.find(
    (c) =>
      (sale.customerPhone && c.phone === sale.customerPhone) ||
      (sale.customerName && c.name.toLowerCase() === sale.customerName.toLowerCase())
  );

  const resolvedAddress =
    overrides?.customerAddress?.trim() ||
    matchedCustomer?.address ||
    (sale.customerEmail ? sale.customerEmail : 'Local Walk-in');

  const resolvedContactPerson =
    overrides?.contactPerson?.trim() || sale.customerName || 'Self';

  const proprietorUser = users.find((u) => u.role === 'admin');
  const matchedSoldByUser = sale.soldBy
    ? users.find((u) => u.name.toLowerCase() === sale.soldBy!.trim().toLowerCase())
    : undefined;

  const formattedStaffName = matchedSoldByUser
    ? formatStaffDisplay(matchedSoldByUser)
    : sale.soldBy || '';

  const resolvedSoldBy =
    matchedSoldByUser?.role === 'cashier' && proprietorUser
      ? formatStaffDisplay(proprietorUser)
      : formattedStaffName ||
        (proprietorUser ? formatStaffDisplay(proprietorUser) : 'Manha Computer Desk');

  const resolvedSalesMan =
    overrides?.salesMan?.trim() ||
    formattedStaffName ||
    (proprietorUser ? formatStaffDisplay(proprietorUser) : 'Counter Desk-01');

  // Format Date and Time
  const invoiceDate = new Date(sale.date);
  const formattedDate = isNaN(invoiceDate.getTime())
    ? sale.date
    : invoiceDate.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
  const formattedTime = isNaN(invoiceDate.getTime())
    ? ''
    : invoiceDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

  const barcodeBars = getBarcodePattern(sale.invoiceNo);
  const currencyLabel = settings.currencySymbol === '৳' ? 'Taka' : settings.currencySymbol;
  const isDenseItems = sale.items.length > 4;
  const minTableRows = 4;
  const fillerCount = Math.max(0, minTableRows - sale.items.length);

  return (
    <div className="a4-memo-sheet bg-white text-slate-900 mx-auto font-sans leading-normal border border-slate-300 shadow-lg print:shadow-none print:border-none py-[8mm] px-[15mm] print:py-[7mm] print:px-[14mm] w-full max-w-[210mm] min-h-[294mm] print:w-[210mm] print:h-[294mm] print:min-h-[294mm] flex flex-col justify-between box-border">
      <div>
        {/* =====================================================================
            1. TOP SHOP HEADER
            ===================================================================== */}
        <div className="flex items-start justify-between gap-4 pb-2.5 border-b-2 border-slate-900">
          {/* Left: Shop Name, Slogan & Address */}
          <div className="max-w-[64%]">
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight uppercase leading-none">
              {shopName}
            </h1>
            <p className="text-[11px] font-semibold text-indigo-800 mt-1.5 tracking-wide">
              {shopSlogan}
            </p>
            <p className="text-[11px] text-slate-700 mt-1 leading-snug">
              <span className="font-bold text-slate-900">Address:</span> {shopAddress}
            </p>
          </div>

          {/* Right: Hotline, Email & Branch */}
          <div className="text-right max-w-[36%] space-y-1">
            <div className="inline-block bg-slate-900 text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider">
              Hotline &amp; Support
            </div>
            <div className="text-xs font-bold text-slate-900 font-mono tracking-tight">
              {shopHotline}
            </div>
            <div className="text-[11px] text-slate-700 font-mono">
              {shopEmail}
            </div>
            <div className="text-[10px] text-slate-500">
              Branch: {activeBranch?.name || 'Main Showroom'}
            </div>
          </div>
        </div>

        {/* =====================================================================
            2. CENTERED INVOICE / CASH MEMO TITLE BAR
            ===================================================================== */}
        <div className="my-2 flex items-center justify-center">
          <div className="relative w-full text-center">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-300" />
            </div>
            <div className="relative inline-flex items-center bg-white px-5">
              <span className="bg-slate-900 text-white font-black text-xs tracking-[0.2em] uppercase px-6 py-1 rounded">
                INVOICE / CASH MEMO
              </span>
            </div>
          </div>
        </div>

        {/* =====================================================================
            3. CUSTOMER & INVOICE INFORMATION BOX (2-Column Bordered Table)
            ===================================================================== */}
        <div className="grid grid-cols-2 border border-slate-300 rounded-md overflow-hidden text-[11px] mb-3">
          {/* Left Column: Customer Info */}
          <div className="p-2.5 border-r border-slate-300 bg-slate-50/40 space-y-1">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-200">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                Customer Information
              </span>
              <span className="font-mono text-[9px] text-slate-500 font-semibold">
                ID: #{sale.customerPhone ? sale.customerPhone.slice(-6) : 'WALKIN'}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Customer Name:</span>
              <span className="col-span-8 font-bold text-slate-900 uppercase">
                {sale.customerName || 'Walk-in Customer'}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Address:</span>
              <span className="col-span-8 text-slate-800">
                {resolvedAddress}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Contact Person:</span>
              <span className="col-span-8 text-slate-800 font-medium">
                {resolvedContactPerson}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Contact No.:</span>
              <span className="col-span-8 font-bold text-slate-900 font-mono tabular-nums">
                {sale.customerPhone || 'N/A'}
              </span>
            </div>
          </div>

          {/* Right Column: Invoice Details */}
          <div className="p-2.5 bg-slate-50/40 space-y-1">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-200">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                Invoice Details
              </span>
              {/* Vector Barcode */}
              <div className="flex items-center gap-[1.5px]" aria-hidden="true">
                {barcodeBars.map((w, i) => (
                  <span
                    key={i}
                    style={{ width: `${w}px` }}
                    className={`h-3.5 inline-block ${i % 2 === 0 ? 'bg-slate-900' : 'bg-transparent'}`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Invoice No.:</span>
              <span className="col-span-8 font-mono font-extrabold text-indigo-800 tabular-nums">
                {sale.invoiceNo}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Date &amp; Time:</span>
              <span className="col-span-8 text-slate-800 font-mono tabular-nums">
                {formattedDate}{formattedTime ? ` · ${formattedTime}` : ''}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Sold By:</span>
              <span className="col-span-8 font-semibold text-slate-800">
                {resolvedSoldBy}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Sales Man:</span>
              <span className="col-span-8 text-slate-800">
                {resolvedSalesMan}
              </span>
            </div>
          </div>
        </div>

        {/* =====================================================================
            4. PRODUCTS ITEM TABLE
            ===================================================================== */}
        <div className="border border-slate-300 rounded-md overflow-hidden mb-4">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-900 text-white font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2 px-2.5 w-10 text-center border-r border-slate-700">SL</th>
                <th className="py-2 px-3 border-r border-slate-700">
                  Item Description &amp; Serial / IMEI
                </th>
                <th className="py-2 px-2.5 w-24 text-center border-r border-slate-700">
                  Warranty
                </th>
                <th className="py-2 px-2 w-12 text-center border-r border-slate-700">
                  Qty
                </th>
                <th className="py-2 px-3 w-24 text-right border-r border-slate-700">
                  Unit Price
                </th>
                <th className="py-2 px-3 w-28 text-right">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sale.items.map((item, index) => {
                const serials =
                  item.serialNumber ||
                  (item.serialNumbers && item.serialNumbers.length > 0
                    ? item.serialNumbers.join(', ')
                    : null);

                return (
                  <tr
                    key={index}
                    className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                  >
                    <td
                      className={`${
                        isDenseItems ? 'py-1' : 'py-1.5'
                      } px-2.5 text-center font-bold text-slate-600 border-r border-slate-200 tabular-nums align-top`}
                    >
                      {index + 1}
                    </td>

                    <td
                      className={`${
                        isDenseItems ? 'py-1' : 'py-1.5'
                      } px-3 border-r border-slate-200 align-top`}
                    >
                      <div className="font-bold text-slate-900 text-[11.5px] leading-snug">
                        {item.productName}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        SKU: {item.sku}
                        {item.brandName ? ` · Brand: ${item.brandName}` : ''}
                      </div>
                      {serials ? (
                        <div className="text-[10px] font-mono text-indigo-800 font-bold mt-0.5 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 inline-block">
                          S/N / IMEI: {serials}
                        </div>
                      ) : null}
                    </td>

                    <td
                      className={`${
                        isDenseItems ? 'py-1' : 'py-1.5'
                      } px-2.5 text-center border-r border-slate-200 align-top`}
                    >
                      <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-800 font-semibold rounded text-[10px] border border-slate-200 whitespace-nowrap">
                        {item.warrantyPeriod || 'No Warranty'}
                      </span>
                    </td>

                    <td
                      className={`${
                        isDenseItems ? 'py-1' : 'py-1.5'
                      } px-2 text-center font-bold text-slate-900 border-r border-slate-200 tabular-nums align-top`}
                    >
                      {item.quantity}
                    </td>

                    <td
                      className={`${
                        isDenseItems ? 'py-1' : 'py-1.5'
                      } px-3 text-right text-slate-800 font-mono border-r border-slate-200 tabular-nums align-top`}
                    >
                      {formatMoney(item.unitPrice)}
                    </td>

                    <td
                      className={`${
                        isDenseItems ? 'py-1' : 'py-1.5'
                      } px-3 text-right font-bold text-slate-900 font-mono tabular-nums align-top`}
                    >
                      {formatMoney(item.subtotal)}
                    </td>
                  </tr>
                );
              })}

              {/* Filler rows to keep clean balanced A4 table height */}
              {Array.from({ length: fillerCount }).map((_, i) => (
                <tr key={`empty-${i}`} className="h-7 bg-white">
                  <td className="border-r border-slate-200">&nbsp;</td>
                  <td className="border-r border-slate-200">&nbsp;</td>
                  <td className="border-r border-slate-200">&nbsp;</td>
                  <td className="border-r border-slate-200">&nbsp;</td>
                  <td className="border-r border-slate-200">&nbsp;</td>
                  <td>&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* =====================================================================
            5. BOTTOM TERMS, AMOUNT IN WORDS & FINANCIAL SUMMARY
            ===================================================================== */}
        <div className="grid grid-cols-12 gap-3.5 mb-2">
          {/* Left Column (7 of 12 cols): Amount in Words, Warranty Terms, Payment Mode */}
          <div className="col-span-7 flex flex-col justify-between gap-2.5">
            {/* In Words */}
            <div className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-md text-[11px]">
              <span className="font-bold text-slate-700">In Words: </span>
              <span className="font-semibold text-slate-900">
                {numberToWords(sale.grandTotal)} {currencyLabel} Only
              </span>
            </div>

            {/* Warranty Terms */}
            <div className="p-3 bg-slate-50/70 border border-slate-300 rounded-md text-[11px] text-slate-700 space-y-1.5 flex-1">
              <div className="font-bold text-slate-900 text-xs pb-1 border-b border-slate-200">
                ওয়ারেন্টির শর্তসমূহ :
              </div>
              <p className="text-slate-700 leading-relaxed">
                পুড়ে গেলে, ভেঙে গেলে, পাওয়ার না থাকলে, পানি ঢুকে নষ্ট হলে, স্টিকার ছিড়ে ফেললে, এলইডি প্যানেলে কার্বন জমলে, শারীরিক ক্ষতির কারণে নষ্ট হলে ওয়ারেন্টি প্রযোজ্য হবে না। ওয়ারেন্টি ডেলিভারি সময় ১৫ - ৩০ দিন। কুরিয়ার খরচ কাস্টমার বহন করবে। ওয়ারেন্টি ছাড়া প্রোডাক্ট নিজ দায়িত্বে চেক করে নিবেন। প্রোডাক্ট পরিবর্তন এবং ফেরত নেওয়া হয় না।
              </p>
            </div>

            {/* Payment Mode Bar */}
            <div className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-md flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">Payment Mode:</span>
                <span className="px-2 py-0.5 bg-slate-900 text-white font-bold rounded text-[10px] uppercase tracking-wide">
                  {sale.paymentMethod || 'Cash'}
                </span>
              </div>
              <div className="text-slate-600 font-medium">
                Status:{' '}
                <strong className={sale.dueAmount > 0.01 ? 'text-amber-700' : 'text-emerald-700'}>
                  {sale.dueAmount > 0.01 ? 'PARTIAL DUE' : 'PAID'}
                </strong>
              </div>
            </div>
          </div>

          {/* Right Column (5 of 12 cols): Calculation Summary Block */}
          <div className="col-span-5 bg-slate-50/80 p-3.5 border border-slate-300 rounded-md flex flex-col justify-between text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between py-1 border-b border-slate-200 text-slate-700">
                <span className="font-medium">Subtotal:</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {formatMoney(sale.subtotal)}
                </span>
              </div>

              {sale.discountAmount > 0 ? (
                <div className="flex justify-between py-1 border-b border-slate-200 text-emerald-700">
                  <span>Discount ({sale.discountPercent}%):</span>
                  <span className="font-mono font-bold tabular-nums">
                    -{formatMoney(sale.discountAmount)}
                  </span>
                </div>
              ) : null}

              {sale.taxAmount > 0 ? (
                <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
                  <span>VAT / Tax ({settings.taxRatePercent}%):</span>
                  <span className="font-mono font-medium tabular-nums">
                    +{formatMoney(sale.taxAmount)}
                  </span>
                </div>
              ) : null}

              <div className="flex justify-between py-2 border-b-2 border-slate-900 text-sm font-extrabold text-slate-900">
                <span>Grand Total:</span>
                <span className="text-base text-slate-900 font-mono tabular-nums">
                  {formatMoney(sale.grandTotal)}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-200 text-slate-800">
                <span className="font-semibold">Paid Amount:</span>
                <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                  {formatMoney(sale.paidAmount)}
                </span>
              </div>

              <div className="flex justify-between py-1.5 font-bold">
                <span>Invoice Due:</span>
                {sale.dueAmount > 0.01 ? (
                  <span className="font-mono font-extrabold text-rose-700 tabular-nums">
                    {formatMoney(sale.dueAmount)}
                  </span>
                ) : (
                  <span className="text-emerald-700 font-bold uppercase text-[11px]">
                    PAID IN FULL
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-200 text-[10px] text-slate-500 text-center">
              Goods sold are subject to the warranty terms listed beside.
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          6. SIGNATURES & BOTTOM FOOTER
          ===================================================================== */}
      <div className="pt-5">
        <div className="grid grid-cols-3 gap-6 text-center text-[11px] font-semibold text-slate-700 mb-2.5">
          <div className="flex flex-col items-center">
            <div className="w-full border-t border-slate-500 pt-1.5">
              Customer Signature
            </div>
            <span className="text-[9px] text-slate-400 font-normal mt-0.5">
              Received Goods in Good Condition
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-full border-t border-slate-500 pt-1.5">
              Prepared / Sold By
            </div>
            <span className="text-[9px] text-slate-400 font-normal mt-0.5">
              {resolvedSalesMan || 'Sales Executive'}
            </span>
          </div>

          <div className="flex flex-col items-center relative">
            <div className="absolute -top-7 pointer-events-none opacity-25 border border-dashed border-slate-700 rounded-full w-11 h-11 flex items-center justify-center text-[8px] font-black uppercase text-slate-700">
              SEAL
            </div>
            <div className="w-full border-t border-slate-500 pt-1.5 font-bold text-slate-900">
              Authorized Signature
            </div>
            <span className="text-[9px] text-slate-500 font-normal mt-0.5">
              For {shopName}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-300 pt-2 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-500 gap-1">
          <div>
            Thank you for shopping at <strong className="text-slate-800">{shopName}</strong>!
          </div>
          <div className="text-[9px] text-slate-400 font-mono">
            Powered by Manha ERP &amp; POS · Printed {formattedDate} {formattedTime}
          </div>
        </div>
      </div>
    </div>
  );
};
