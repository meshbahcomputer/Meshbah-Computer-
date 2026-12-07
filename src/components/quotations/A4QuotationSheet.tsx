import React from 'react';
import { Quotation } from '../../types';
import { useApp } from '../../context/AppContext';

interface A4QuotationSheetProps {
  quotation: Quotation;
}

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
    return (
      ones[Math.floor(n / 100)] +
      ' Hundred' +
      (n % 100 ? ' ' + convertBelowThousand(n % 100) : '')
    );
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

export const A4QuotationSheet: React.FC<A4QuotationSheetProps> = ({ quotation }) => {
  const { settings, formatMoney, activeBranch, users } = useApp();

  const shopName = settings.shopName || 'Manha Computer';
  const shopSlogan =
    settings.tagline ||
    'Computer, Laptop, Printer, CCTV, Networking & Electronics Accessories Shop';
  const shopAddress =
    settings.address || 'Agrani Bank Ground Floor, Shibganj Bazar, Chapainawabganj';
  const shopHotline = settings.phone || '+880 1712-345678, +880 1912-345678';
  const shopEmail = settings.email || 'manhacomputer@gmail.com';

  const proprietorUser = users.find((u) => u.role === 'admin');
  const preparedByDisplay =
    quotation.preparedBy || proprietorUser?.name || 'Authorized Desk';

  const qDate = new Date(quotation.date);
  const formattedDate = isNaN(qDate.getTime())
    ? quotation.date
    : qDate.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });

  const validDate = new Date(quotation.validUntil);
  const formattedValidUntil = isNaN(validDate.getTime())
    ? quotation.validUntil
    : validDate.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });

  const currencyLabel = settings.currencySymbol === '৳' ? 'Taka' : settings.currencySymbol;
  const isDense = quotation.items.length > 6;
  const minTableRows = 4;
  const fillerCount = Math.max(0, minTableRows - quotation.items.length);

  return (
    <div className="a4-memo-sheet bg-white text-slate-900 mx-auto font-sans leading-normal border border-slate-300 shadow-lg print:shadow-none print:border-none py-[8mm] px-[15mm] print:py-[7mm] print:px-[14mm] w-full max-w-[210mm] min-h-[294mm] print:w-[210mm] print:h-[294mm] print:min-h-[294mm] flex flex-col justify-between box-border">
      <div>
        {/* 1. TOP SHOP HEADER */}
        <div className="flex items-start justify-between gap-4 pb-2.5 border-b-2 border-slate-900">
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

          <div className="text-right max-w-[36%] space-y-1">
            <div className="inline-block bg-slate-900 text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider">
              Hotline &amp; Support
            </div>
            <div className="text-xs font-bold text-slate-900 font-mono tracking-tight">
              {shopHotline}
            </div>
            <div className="text-[11px] text-slate-700 font-mono">{shopEmail}</div>
            <div className="text-[10px] text-slate-500">
              Branch: {activeBranch?.name || 'Main Showroom'}
            </div>
          </div>
        </div>

        {/* 2. QUOTATION TITLE BAR */}
        <div className="my-2 flex items-center justify-center">
          <div className="relative w-full text-center">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-300" />
            </div>
            <div className="relative inline-flex items-center gap-2 bg-white px-5">
              <span className="bg-slate-900 text-white font-black text-xs tracking-[0.2em] uppercase px-6 py-1 rounded">
                PRICE QUOTATION / ESTIMATE
              </span>
            </div>
          </div>
        </div>

        {/* 3. CLIENT & QUOTATION DETAILS */}
        <div className="grid grid-cols-2 border border-slate-300 rounded-md overflow-hidden text-[11px] mb-2.5">
          <div className="p-2.5 border-r border-slate-300 bg-slate-50/40 space-y-1">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-200">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                Quotation To (Client)
              </span>
              <span className="font-semibold text-[10px] text-indigo-700">
                {quotation.category}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Client / Firm:</span>
              <span className="col-span-8 font-bold text-slate-900">
                {quotation.customerName}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Attention:</span>
              <span className="col-span-8 text-slate-800">
                {quotation.attentionTo || quotation.customerName}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Contact No.:</span>
              <span className="col-span-8 font-bold text-slate-900 font-mono tabular-nums">
                {quotation.customerPhone || 'N/A'}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Address:</span>
              <span className="col-span-8 text-slate-800">
                {quotation.customerAddress || 'Shibganj, Chapainawabganj'}
              </span>
            </div>
          </div>

          <div className="p-2.5 bg-slate-50/40 space-y-1">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-200">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                Quotation Reference
              </span>
              <span className="font-mono text-[10px] font-bold text-slate-700">
                {quotation.status.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Quotation No.:</span>
              <span className="col-span-8 font-mono font-extrabold text-indigo-800 tabular-nums">
                {quotation.quotationNo}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Issue Date:</span>
              <span className="col-span-8 text-slate-800 font-mono tabular-nums">
                {formattedDate}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Valid Until:</span>
              <span className="col-span-8 text-slate-800 font-mono font-semibold tabular-nums">
                {formattedValidUntil}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1">
              <span className="col-span-4 text-slate-500 font-medium">Prepared By:</span>
              <span className="col-span-8 font-semibold text-slate-800">
                {preparedByDisplay}
              </span>
            </div>
          </div>
        </div>

        {/* SUBJECT / PACKAGE LINE */}
        <div className="px-3 py-1.5 mb-2.5 bg-slate-100/80 border border-slate-300 rounded-md text-[11px]">
          <span className="font-bold text-slate-700">Subject: </span>
          <span className="font-bold text-slate-900">{quotation.title}</span>
        </div>

        {/* 4. ITEMS & SPECIFICATION TABLE */}
        <div className="border border-slate-300 rounded-md overflow-hidden mb-3">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-900 text-white font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2 px-2 w-9 text-center border-r border-slate-700">SL</th>
                <th className="py-2 px-3 border-r border-slate-700">
                  Item Description &amp; Technical Specification
                </th>
                <th className="py-2 px-2 w-24 text-center border-r border-slate-700">
                  Warranty
                </th>
                <th className="py-2 px-2 w-12 text-center border-r border-slate-700">Qty</th>
                <th className="py-2 px-2.5 w-24 text-right border-r border-slate-700">
                  Unit Price
                </th>
                <th className="py-2 px-2.5 w-28 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {quotation.items.map((item, index) => (
                <tr key={item.id || index} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                  <td
                    className={`${
                      isDense ? 'py-1' : 'py-1.5'
                    } px-2 text-center font-bold text-slate-600 border-r border-slate-200 tabular-nums align-top`}
                  >
                    {index + 1}
                  </td>
                  <td
                    className={`${
                      isDense ? 'py-1' : 'py-1.5'
                    } px-3 border-r border-slate-200 align-top`}
                  >
                    <div className="font-bold text-slate-900 text-[11.5px] leading-snug">
                      {item.itemName}
                    </div>
                    {(item.specification || item.brandName) && (
                      <div className="text-[10px] text-slate-600 leading-snug mt-0.5">
                        {item.brandName ? (
                          <span className="font-semibold text-indigo-800 mr-1">
                            [{item.brandName}]
                          </span>
                        ) : null}
                        {item.specification}
                      </div>
                    )}
                  </td>
                  <td
                    className={`${
                      isDense ? 'py-1' : 'py-1.5'
                    } px-2 text-center border-r border-slate-200 align-top`}
                  >
                    <span className="inline-block px-1.5 py-0.5 bg-slate-100 text-slate-800 font-semibold rounded text-[10px] border border-slate-200 whitespace-nowrap">
                      {item.warrantyPeriod || 'None'}
                    </span>
                  </td>
                  <td
                    className={`${
                      isDense ? 'py-1' : 'py-1.5'
                    } px-2 text-center font-bold text-slate-900 border-r border-slate-200 tabular-nums align-top`}
                  >
                    {item.quantity}
                  </td>
                  <td
                    className={`${
                      isDense ? 'py-1' : 'py-1.5'
                    } px-2.5 text-right text-slate-800 font-mono border-r border-slate-200 tabular-nums align-top`}
                  >
                    {formatMoney(item.unitPrice)}
                  </td>
                  <td
                    className={`${
                      isDense ? 'py-1' : 'py-1.5'
                    } px-2.5 text-right font-bold text-slate-900 font-mono tabular-nums align-top`}
                  >
                    {formatMoney(item.subtotal)}
                  </td>
                </tr>
              ))}

              {Array.from({ length: fillerCount }).map((_, i) => (
                <tr key={`empty-${i}`} className="h-6 bg-white">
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

        {/* 5. BOTTOM TERMS & TOTALS */}
        <div className="grid grid-cols-12 gap-3.5 mb-2">
          <div className="col-span-7 flex flex-col justify-between gap-2">
            <div className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-[11px]">
              <span className="font-bold text-slate-700">In Words: </span>
              <span className="font-semibold text-slate-900">
                {numberToWords(quotation.grandTotal)} {currencyLabel} Only
              </span>
            </div>

            <div className="p-2.5 bg-slate-50/70 border border-slate-300 rounded-md text-[10.5px] text-slate-700 space-y-1 flex-1">
              <div className="font-bold text-slate-900 text-[11px] pb-1 border-b border-slate-200">
                Terms &amp; Conditions:
              </div>
              <p className="whitespace-pre-line leading-relaxed text-slate-700">
                {quotation.termsAndConditions ||
                  '1. Price quotation is valid until the date stated above.\n2. Standard brand warranty applies to all genuine hardware.\n3. Extra cabling/accessories beyond quoted length will be billed as per actual usage.'}
              </p>
              {quotation.notes && (
                <div className="pt-1 border-t border-slate-200 text-slate-600">
                  <strong className="text-slate-800">Note:</strong> {quotation.notes}
                </div>
              )}
            </div>
          </div>

          <div className="col-span-5 bg-slate-50/80 p-3 border border-slate-300 rounded-md flex flex-col justify-between text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between py-1 border-b border-slate-200 text-slate-700">
                <span className="font-medium">Equipment Subtotal:</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {formatMoney(quotation.subtotal)}
                </span>
              </div>

              {quotation.installationCharge > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-200 text-slate-700">
                  <span className="font-medium">Installation / Setup Fee:</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    +{formatMoney(quotation.installationCharge)}
                  </span>
                </div>
              )}

              {quotation.discountAmount > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-200 text-emerald-700">
                  <span>Special Discount:</span>
                  <span className="font-mono font-bold tabular-nums">
                    -{formatMoney(quotation.discountAmount)}
                  </span>
                </div>
              )}

              <div className="flex justify-between py-2 border-b-2 border-slate-900 text-sm font-extrabold text-slate-900">
                <span>Estimated Total:</span>
                <span className="text-base text-slate-900 font-mono tabular-nums">
                  {formatMoney(quotation.grandTotal)}
                </span>
              </div>
            </div>

            <div className="mt-2 pt-1.5 text-[10px] text-slate-500 text-center">
              This is an official price estimate, not a final VAT invoice.
            </div>
          </div>
        </div>
      </div>

      {/* 6. SIGNATURES & FOOTER */}
      <div className="pt-4">
        <div className="grid grid-cols-3 gap-6 text-center text-[11px] font-semibold text-slate-700 mb-2">
          <div className="flex flex-col items-center">
            <div className="w-full border-t border-slate-500 pt-1.5">Client Acceptance</div>
            <span className="text-[9px] text-slate-400 font-normal mt-0.5">
              Signature &amp; Date
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-full border-t border-slate-500 pt-1.5">Prepared By</div>
            <span className="text-[9px] text-slate-400 font-normal mt-0.5">
              {preparedByDisplay}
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
            Thank you for considering <strong className="text-slate-800">{shopName}</strong>!
          </div>
          <div className="text-[9px] text-slate-400 font-mono">
            {quotation.quotationNo} · Valid until {formattedValidUntil}
          </div>
        </div>
      </div>
    </div>
  );
};
