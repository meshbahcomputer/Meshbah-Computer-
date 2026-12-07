import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Printer, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SaleTransaction } from '../../types';
import { A4CashMemo, A4CashMemoOverrides } from './A4CashMemo';

interface A4MemoDesignerModalProps {
  initialSale?: SaleTransaction | null;
  onClose: () => void;
}

const fallbackSampleSale: SaleTransaction = {
  id: 'memo-sample-1',
  invoiceNo: 'INV-2026-001',
  customerName: 'Al-Haj Mizanur Rahman',
  customerPhone: '+880 1711-987654',
  customerEmail: 'Shibganj Bazar, Chapainawabganj',
  date: new Date().toISOString(),
  items: [
    {
      productId: 'prod-1',
      productName: 'Dell Inspiron 15 3520 (Intel Core i5 12th Gen, 8GB, 512GB NVMe)',
      sku: 'DLL-3520-I5',
      barcode: '884116410192',
      brandName: 'Dell',
      categoryName: 'Laptops & Notebooks',
      supplierId: 'sup-1',
      supplierName: 'Global Brand Pvt. Ltd.',
      quantity: 1,
      unitPrice: 71500,
      unitCost: 65000,
      subtotal: 71500,
      warrantyPeriod: '2 Years Official',
      serialNumber: 'DL3520-99281-BD',
    },
    {
      productId: 'prod-4',
      productName: 'Hikvision DS-2CE16D0T-ITPF 2MP Fixed Bullet Camera',
      sku: 'HIK-2CE16-2MP',
      barcode: '694126402101',
      brandName: 'Hikvision',
      categoryName: 'CCTV Camera & Surveillance',
      supplierId: 'sup-2',
      supplierName: 'Smart Tech Distribution',
      quantity: 1,
      unitPrice: 1850,
      unitCost: 1350,
      subtotal: 1850,
      warrantyPeriod: '1 Year',
      serialNumber: 'HK2MP-448120',
    },
  ],
  subtotal: 73350,
  discountAmount: 0,
  discountPercent: 0,
  taxAmount: 0,
  grandTotal: 73350,
  paidAmount: 68350,
  dueAmount: 5000,
  paymentMethod: 'Cash',
  status: 'Partial',
  soldBy: 'Tanvir Ahmed',
  cashierNote: 'Laptop & CCTV camera tested and delivered with power adapter.',
};

export const A4MemoDesignerModal: React.FC<A4MemoDesignerModalProps> = ({
  initialSale,
  onClose,
}) => {
  const { sales, customers } = useApp();

  const [selectedSaleId, setSelectedSaleId] = useState<string>(
    initialSale?.id || sales[0]?.id || fallbackSampleSale.id
  );
  const [showCustomize, setShowCustomize] = useState(false);

  const activeSale = useMemo(() => {
    if (initialSale && selectedSaleId === initialSale.id) return initialSale;
    return sales.find((s) => s.id === selectedSaleId) || sales[0] || fallbackSampleSale;
  }, [initialSale, sales, selectedSaleId]);

  const matchedCustomer = customers.find(
    (c) =>
      (activeSale.customerPhone && c.phone === activeSale.customerPhone) ||
      (activeSale.customerName && c.name.toLowerCase() === activeSale.customerName.toLowerCase())
  );

  // Live customization fields for the A4 Memo
  const [customInvoiceNo, setCustomInvoiceNo] = useState<string>('');
  const [customCustomerName, setCustomCustomerName] = useState<string>('');
  const [customCustomerPhone, setCustomCustomerPhone] = useState<string>('');
  const [customAddress, setCustomAddress] = useState<string>('');
  const [customContactPerson, setCustomContactPerson] = useState<string>('');
  const [customSalesMan, setCustomSalesMan] = useState<string>('');

  const handleSelectSale = (id: string) => {
    setSelectedSaleId(id);
    setCustomInvoiceNo('');
    setCustomCustomerName('');
    setCustomCustomerPhone('');
    setCustomAddress('');
    setCustomContactPerson('');
    setCustomSalesMan('');
  };

  const mergedSale: SaleTransaction = {
    ...activeSale,
    invoiceNo: customInvoiceNo.trim() || activeSale.invoiceNo,
    customerName: customCustomerName.trim() || activeSale.customerName,
    customerPhone: customCustomerPhone.trim() || activeSale.customerPhone,
  };

  const overrides: A4CashMemoOverrides = {
    customerAddress: customAddress.trim() || matchedCustomer?.address || undefined,
    contactPerson: customContactPerson.trim() || undefined,
    salesMan: customSalesMan.trim() || undefined,
  };

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div className="a4-print-root print-a4-mode fixed inset-0 z-50 overflow-y-auto bg-slate-900/65 backdrop-blur-xs print:backdrop-blur-none flex items-center justify-center p-2 sm:p-4 print:static print:inset-auto print:p-0 print:bg-white print:block print:overflow-visible">
      <div className="bg-slate-100 rounded-2xl w-full max-w-5xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] print:block print:w-full print:max-w-none print:max-h-none print:overflow-visible print:shadow-none print:border-none print:rounded-none print:bg-white">
        {/* Top Toolbar (Hidden on Print) */}
        <div className="no-print px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                A4 Cash Memo Design &amp; Print Preview
              </h2>
              <p className="text-[11px] text-slate-500">
                Standard 210mm × 297mm A4 invoice sheet ready for laser/inkjet printing
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Invoice Selector */}
            {sales.length > 0 && (
              <select
                value={activeSale.id}
                onChange={(e) => handleSelectSale(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                title="Select Invoice for A4 Memo"
              >
                {sales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.invoiceNo} — {s.customerName}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setShowCustomize(!showCustomize)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                showCustomize
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Edit Memo Fields</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print A4 Memo</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Optional Inline Memo Field Customizer (Hidden on Print) */}
        {showCustomize && (
          <div className="no-print p-4 bg-white border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Invoice No.</label>
              <input
                type="text"
                placeholder={activeSale.invoiceNo}
                value={customInvoiceNo}
                onChange={(e) => setCustomInvoiceNo(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Customer Name</label>
              <input
                type="text"
                placeholder={activeSale.customerName}
                value={customCustomerName}
                onChange={(e) => setCustomCustomerName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Contact No.</label>
              <input
                type="text"
                placeholder={activeSale.customerPhone}
                value={customCustomerPhone}
                onChange={(e) => setCustomCustomerPhone(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Address</label>
              <input
                type="text"
                placeholder={matchedCustomer?.address || 'Customer address'}
                value={customAddress}
                onChange={(e) => setCustomAddress(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Contact Person</label>
              <input
                type="text"
                placeholder={activeSale.customerName || 'Self'}
                value={customContactPerson}
                onChange={(e) => setCustomContactPerson(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Sales Man</label>
              <input
                type="text"
                placeholder={activeSale.soldBy || 'Counter Desk-01'}
                value={customSalesMan}
                onChange={(e) => setCustomSalesMan(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs"
              />
            </div>
          </div>
        )}

        {/* Scrollable A4 Preview Canvas */}
        <div
          id="printable-receipt"
          className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 print:p-0 print:bg-white print:overflow-visible"
        >
          <A4CashMemo sale={mergedSale} overrides={overrides} onPrint={handlePrint} />
        </div>
      </div>
    </div>,
    document.body
  );
};
