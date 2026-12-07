import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Download,
  Edit2,
  Eye,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentMethodType, Role, SaleItem, SaleTransaction } from '../../types';
import { ReceiptModal } from '../pos/ReceiptModal';
import { A4MemoDesignerModal } from '../invoices/A4MemoDesignerModal';

const WARRANTY_OPTIONS = [
  'None',
  'No Warranty',
  '7 Days Replacement',
  '1 Month',
  '3 Months',
  '6 Months',
  '1 Year',
  '2 Years Official',
  '3 Years Official',
  '5 Years',
  'Lifetime',
];

export const SellListView: React.FC = () => {
  const {
    sales,
    products,
    customers,
    users,
    formatMoney,
    setActiveTab,
    settings,
    updateSale,
    deleteSale,
    addUser,
  } = useApp();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<
    'all' | 'today' | 'yesterday' | '7days' | 'month'
  >('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'partial'>('all');

  // Modals
  const [viewingSale, setViewingSale] = useState<SaleTransaction | null>(null);
  const [printingSale, setPrintingSale] = useState<SaleTransaction | null>(null);
  const [editingSale, setEditingSale] = useState<SaleTransaction | null>(null);
  const [deletingSale, setDeletingSale] = useState<SaleTransaction | null>(null);
  const [isA4MemoOpen, setIsA4MemoOpen] = useState(false);

  // Edit Invoice Form State
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editCustomerPhone, setEditCustomerPhone] = useState('');
  const [editCustomerEmail, setEditCustomerEmail] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState<PaymentMethodType>('Cash');
  const [editSoldBy, setEditSoldBy] = useState('');
  const [editCashierNote, setEditCashierNote] = useState('');
  const [editDiscountInput, setEditDiscountInput] = useState('0');
  const [editPaidInput, setEditPaidInput] = useState('0');
  const [editItems, setEditItems] = useState<SaleItem[]>([]);
  const [addProductId, setAddProductId] = useState('');
  const [editError, setEditError] = useState('');

  // Quick Add Proprietor / Sales Staff from Edit Invoice
  const [isQuickStaffOpen, setIsQuickStaffOpen] = useState(false);
  const [qsName, setQsName] = useState('');
  const [qsRole, setQsRole] = useState<Role>('cashier');
  const [qsPhone, setQsPhone] = useState('');
  const [qsError, setQsError] = useState('');

  // Open Edit Modal populated from sale
  const handleOpenEditSale = (sale: SaleTransaction) => {
    setEditingSale(sale);
    setEditCustomerName(sale.customerName);
    setEditCustomerPhone(sale.customerPhone);
    setEditCustomerEmail(sale.customerEmail || '');
    const dt = new Date(sale.date);
    if (!isNaN(dt.getTime())) {
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      const hh = String(dt.getHours()).padStart(2, '0');
      const min = String(dt.getMinutes()).padStart(2, '0');
      setEditDate(`${yyyy}-${mm}-${dd}`);
      setEditTime(`${hh}:${min}`);
    } else {
      setEditDate(new Date().toISOString().split('T')[0]);
      setEditTime('12:00');
    }
    setEditPaymentMethod(sale.paymentMethod);
    setEditSoldBy(sale.soldBy || '');
    setEditCashierNote(sale.cashierNote || '');
    setEditDiscountInput(sale.discountAmount.toString());
    setEditPaidInput(sale.paidAmount.toString());
    setEditItems(sale.items.map((item) => ({ ...item })));
    setAddProductId(products[0]?.id || '');
    setEditError('');
  };

  // Edit calculations
  const editSubtotal = useMemo(() => {
    return editItems.reduce((acc, item) => acc + item.subtotal, 0);
  }, [editItems]);

  const editDiscountAmount = useMemo(() => {
    const val = parseFloat(editDiscountInput) || 0;
    return Math.min(editSubtotal, Math.max(0, val));
  }, [editSubtotal, editDiscountInput]);

  const editDiscountPercent = useMemo(() => {
    if (editSubtotal <= 0) return 0;
    return Number(((editDiscountAmount / editSubtotal) * 100).toFixed(2));
  }, [editSubtotal, editDiscountAmount]);

  const editTaxAmount = useMemo(() => {
    const taxable = Math.max(0, editSubtotal - editDiscountAmount);
    return (taxable * (settings.taxRatePercent || 0)) / 100;
  }, [editSubtotal, editDiscountAmount, settings.taxRatePercent]);

  const editGrandTotal = useMemo(() => {
    return Math.max(0, editSubtotal - editDiscountAmount + editTaxAmount);
  }, [editSubtotal, editDiscountAmount, editTaxAmount]);

  const editPaidAmount = useMemo(() => {
    const val = parseFloat(editPaidInput);
    return isNaN(val) ? 0 : Math.max(0, val);
  }, [editPaidInput]);

  const editDueAmount = useMemo(() => {
    return Math.max(0, editGrandTotal - editPaidAmount);
  }, [editGrandTotal, editPaidAmount]);

  // Edit Item Line Handlers
  const handleEditItemQty = (idx: number, raw: string) => {
    const qty = Math.max(1, parseInt(raw, 10) || 1);
    setEditItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, quantity: qty, subtotal: qty * item.unitPrice } : item
      )
    );
  };

  const handleEditItemPrice = (idx: number, raw: string) => {
    const price = Math.max(0, parseFloat(raw) || 0);
    setEditItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, unitPrice: price, subtotal: item.quantity * price } : item
      )
    );
  };

  const handleEditItemSerial = (idx: number, serial: string) => {
    setEditItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              serialNumber: serial.trim() || undefined,
              serialNumbers: serial.trim() ? [serial.trim()] : [],
            }
          : item
      )
    );
  };

  const handleEditItemWarranty = (idx: number, warranty: string) => {
    setEditItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, warrantyPeriod: warranty } : item))
    );
  };

  const handleRemoveEditItem = (idx: number) => {
    setEditItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddItemToEditInvoice = () => {
    const prod = products.find((p) => p.id === addProductId);
    if (!prod) return;

    setEditItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.productId === prod.id && !i.serialNumber);
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx
            ? {
                ...item,
                quantity: item.quantity + 1,
                subtotal: (item.quantity + 1) * item.unitPrice,
              }
            : item
        );
      }
      const newItem: SaleItem = {
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        barcode: prod.barcode,
        brandName: prod.brandName,
        categoryName: prod.categoryName,
        supplierId: prod.supplierId,
        supplierName: prod.supplierName,
        quantity: 1,
        unitPrice: prod.sellingPrice,
        unitCost: prod.buyingPrice,
        subtotal: prod.sellingPrice,
        warrantyPeriod: prod.warrantyPeriod || '1 Year',
      };
      return [...prev, newItem];
    });
  };

  const handlePickExistingCustomer = (customerId: string) => {
    if (customerId === 'walk-in') {
      setEditCustomerName('Walk-in Customer');
      setEditCustomerPhone('N/A');
      setEditCustomerEmail('');
      return;
    }
    const cust = customers.find((c) => c.id === customerId);
    if (cust) {
      setEditCustomerName(cust.name);
      setEditCustomerPhone(cust.phone);
      setEditCustomerEmail(cust.email || '');
    }
  };

  const handleSaveEditedSale = (andPrint = false) => {
    if (!editingSale) return;
    if (!editCustomerName.trim()) {
      setEditError('Customer name is required.');
      return;
    }
    if (editItems.length === 0) {
      setEditError('Invoice must contain at least one item.');
      return;
    }

    let combinedIso = editingSale.date;
    if (editDate) {
      const parsed = new Date(`${editDate}T${editTime || '12:00'}:00`);
      if (!isNaN(parsed.getTime())) {
        combinedIso = parsed.toISOString();
      }
    }

    const updated = updateSale(editingSale.id, {
      customerName: editCustomerName.trim(),
      customerPhone: editCustomerPhone.trim() || 'N/A',
      customerEmail: editCustomerEmail.trim() || undefined,
      date: combinedIso,
      items: editItems,
      subtotal: editSubtotal,
      discountAmount: editDiscountAmount,
      discountPercent: editDiscountPercent,
      taxAmount: editTaxAmount,
      grandTotal: editGrandTotal,
      paidAmount: editPaidAmount,
      dueAmount: editDueAmount,
      paymentMethod: editPaymentMethod,
      cashierNote: editCashierNote.trim() || undefined,
      soldBy: editSoldBy.trim() || undefined,
    });

    setEditingSale(null);
    if (andPrint && updated) {
      setPrintingSale(updated);
    }
  };

  const handleConfirmDeleteSale = () => {
    if (!deletingSale) return;
    deleteSale(deletingSale.id);
    if (viewingSale?.id === deletingSale.id) setViewingSale(null);
    if (printingSale?.id === deletingSale.id) setPrintingSale(null);
    if (editingSale?.id === deletingSale.id) setEditingSale(null);
    setDeletingSale(null);
  };

  // Filter sales
  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);

    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    return sales.filter((sale) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        sale.invoiceNo.toLowerCase().includes(q) ||
        sale.customerName.toLowerCase().includes(q) ||
        sale.customerPhone.toLowerCase().includes(q) ||
        sale.items.some(
          (i) =>
            i.productName.toLowerCase().includes(q) ||
            i.sku.toLowerCase().includes(q) ||
            i.brandName.toLowerCase().includes(q) ||
            (i.serialNumber && i.serialNumber.toLowerCase().includes(q)) ||
            (i.serialNumbers && i.serialNumbers.some((sn) => sn.toLowerCase().includes(q)))
        );

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'paid' && sale.status === 'Paid') ||
        (statusFilter === 'partial' && sale.status === 'Partial');

      const saleDate = new Date(sale.date);
      let matchesDate = true;
      if (dateFilter === 'today') {
        matchesDate = sale.date.startsWith(todayStr);
      } else if (dateFilter === 'yesterday') {
        matchesDate = sale.date.startsWith(yesterdayStr);
      } else if (dateFilter === '7days') {
        matchesDate = saleDate >= sevenDaysAgo;
      } else if (dateFilter === 'month') {
        matchesDate = saleDate >= firstDayOfMonth;
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [sales, searchQuery, dateFilter, statusFilter]);

  // Aggregate KPI Calculations
  const totalSalesAmount = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + s.grandTotal, 0);
  }, [filteredSales]);

  const totalSalesCost = useMemo(() => {
    return filteredSales.reduce((acc, s) => {
      return acc + s.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
    }, 0);
  }, [filteredSales]);

  const totalSalesProfit = useMemo(() => {
    return filteredSales.reduce((acc, s) => {
      const cost = s.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
      return acc + (s.subtotal - s.discountAmount - cost);
    }, 0);
  }, [filteredSales]);

  const totalSalesDues = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + s.dueAmount, 0);
  }, [filteredSales]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Invoice No',
      'Date & Time',
      'Customer Name',
      'Customer Phone',
      'Items',
      'Grand Total',
      'Cost of Goods',
      'Gross Profit',
      'Paid Amount',
      'Due Balance',
      'Payment Method',
      'Status',
    ];

    const rows = filteredSales.map((s) => {
      const cost = s.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
      const profit = s.subtotal - s.discountAmount - cost;
      return [
        s.invoiceNo,
        new Date(s.date).toLocaleString(),
        `"${s.customerName}"`,
        `"${s.customerPhone}"`,
        `"${s.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}"`,
        s.grandTotal.toFixed(2),
        cost.toFixed(2),
        profit.toFixed(2),
        s.paidAmount.toFixed(2),
        s.dueAmount.toFixed(2),
        s.paymentMethod,
        s.status,
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `retailpulse_sell_list_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Sell List (Sales Invoices)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View, edit, print, or delete sales invoices with automatic stock and ledger updates
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsA4MemoOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
            <span>A4 Cash Memo</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setActiveTab('pos')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Sale (POS)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Invoiced Volume</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatMoney(totalSalesAmount)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {filteredSales.length} {filteredSales.length === 1 ? 'sale' : 'sales'} recorded
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Net Gross Profit</span>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            +{formatMoney(totalSalesProfit)}
          </div>
          <span className="text-[11px] text-emerald-600 mt-1 block font-medium">
            {totalSalesAmount > 0
              ? `${((totalSalesProfit / totalSalesAmount) * 100).toFixed(1)}% profit margin`
              : '0% margin'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Goods Buying Cost</span>
          <div className="text-2xl font-bold text-slate-700 tabular-nums mt-1">
            {formatMoney(totalSalesCost)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Supplier purchase cost</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Unpaid Customer Dues</span>
          <div
            className={`text-2xl font-bold tabular-nums mt-1 ${
              totalSalesDues > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {formatMoney(totalSalesDues)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Pending receivable balance</span>
        </div>
      </div>

      {/* Filters and Invoices Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search invoice #, customer name, phone, or item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: 'All Invoices' },
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7days', label: 'Last 7 Days' },
                { id: 'month', label: 'This Month' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setDateFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  dateFilter === item.id
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'paid' | 'partial')}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none ml-2"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Fully Paid</option>
              <option value="partial">Partial / Has Due</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Invoice No</th>
                <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                <th className="py-3 px-4 font-semibold">Customer Details</th>
                <th className="py-3 px-4 font-semibold">Items Sold</th>
                <th className="py-3 px-4 font-semibold text-right">Total Bill</th>
                <th className="py-3 px-4 font-semibold text-right">Paid</th>
                <th className="py-3 px-4 font-semibold text-right">Due Balance</th>
                <th className="py-3 px-4 font-semibold text-right">Sale Profit</th>
                <th className="py-3 px-4 font-semibold text-center">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    No sales invoices found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => {
                  const saleCost = sale.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
                  const saleProfit = sale.subtotal - sale.discountAmount - saleCost;
                  const profitMargin =
                    sale.grandTotal > 0 ? ((saleProfit / sale.grandTotal) * 100).toFixed(0) : '0';

                  return (
                    <tr key={sale.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                        {sale.invoiceNo}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div>{new Date(sale.date).toLocaleDateString()}</div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(sale.date).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{sale.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {sale.customerPhone}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                        {sale.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatMoney(sale.grandTotal)}
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-700 font-medium tabular-nums">
                        {formatMoney(sale.paidAmount)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {sale.dueAmount > 0 ? (
                          <span className="font-bold text-rose-600">
                            {formatMoney(sale.dueAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-400">0.00</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="font-bold text-emerald-700 tabular-nums">
                          +{formatMoney(Math.max(0, saleProfit))}
                        </div>
                        <div className="text-[10px] text-emerald-600">+{profitMargin}% margin</div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                            sale.status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {sale.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingSale(sale)}
                            title="View Invoice Details"
                            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditSale(sale)}
                            title="Edit Sell Invoice"
                            className="p-1.5 text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintingSale(sale)}
                            title="Print Invoice (Thermal / A4)"
                            className="p-1.5 text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingSale(sale)}
                            title="Delete Sell Invoice"
                            className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale Details & Profit Modal (View) */}
      {viewingSale && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Sale Invoice {viewingSale.invoiceNo}
                </h2>
                <div className="text-[11px] text-slate-500">
                  Customer:{' '}
                  <span className="font-semibold text-slate-800">{viewingSale.customerName}</span>{' '}
                  ({viewingSale.customerPhone}) ·{' '}
                  {new Date(viewingSale.date).toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingSale(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <h3 className="font-bold text-slate-800 mb-2">
                  Sold Items &amp; Profit Breakdown:
                </h3>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 px-3">Item / SKU</th>
                        <th className="py-2 px-3 text-center">Qty</th>
                        <th className="py-2 px-3 text-right">Selling Price</th>
                        <th className="py-2 px-3 text-right">Buying Cost</th>
                        <th className="py-2 px-3 text-right">Subtotal</th>
                        <th className="py-2 px-3 text-right">Item Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingSale.items.map((item, idx) => {
                        const itemProfit = (item.unitPrice - item.unitCost) * item.quantity;
                        return (
                          <tr key={idx}>
                            <td className="py-2 px-3">
                              <div className="font-semibold text-slate-900">{item.productName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                SKU: {item.sku} · War: {item.warrantyPeriod || 'None'}
                              </div>
                              {(item.serialNumber ||
                                (item.serialNumbers && item.serialNumbers.length > 0)) && (
                                <div className="text-[10px] font-mono text-indigo-700 font-semibold mt-0.5">
                                  S/N: {item.serialNumber || item.serialNumbers?.join(', ')}
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3 text-center font-bold tabular-nums">
                              {item.quantity}
                            </td>
                            <td className="py-2 px-3 text-right font-bold tabular-nums">
                              {formatMoney(item.unitPrice)}
                            </td>
                            <td className="py-2 px-3 text-right text-slate-500 tabular-nums">
                              {formatMoney(item.unitCost)}
                            </td>
                            <td className="py-2 px-3 text-right font-bold tabular-nums">
                              {formatMoney(item.subtotal)}
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums">
                              +{formatMoney(itemProfit)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Totals */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal:</span>
                  <span className="tabular-nums font-semibold">
                    {formatMoney(viewingSale.subtotal)}
                  </span>
                </div>
                {viewingSale.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount:</span>
                    <span className="tabular-nums font-semibold">
                      -{formatMoney(viewingSale.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Sales Tax ({settings.taxRatePercent}%):</span>
                  <span className="tabular-nums font-semibold">
                    {formatMoney(viewingSale.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span className="tabular-nums">{formatMoney(viewingSale.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Amount Paid ({viewingSale.paymentMethod}):</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatMoney(viewingSale.paidAmount)}
                  </span>
                </div>
                {viewingSale.dueAmount > 0 && (
                  <div className="flex justify-between font-bold text-rose-600">
                    <span>Due Balance:</span>
                    <span className="tabular-nums">{formatMoney(viewingSale.dueAmount)}</span>
                  </div>
                )}
                {viewingSale.cashierNote && (
                  <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                    Note: {viewingSale.cashierNote}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const sale = viewingSale;
                      setViewingSale(null);
                      handleOpenEditSale(sale);
                    }}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPrintingSale(viewingSale);
                      setViewingSale(null);
                    }}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Receipt / A4</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setViewingSale(null)}
                  className="px-4 py-2 bg-slate-900 text-white font-medium rounded-lg text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Sell Invoice Modal */}
      {editingSale && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Edit Sell Invoice — {editingSale.invoiceNo}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Update customer info, line items, prices, discount, or payment; stock &amp; customer ledger sync automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSale(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs flex-1">
              {editError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              {/* Customer & Date Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Quick Pick Customer
                  </label>
                  <select
                    onChange={(e) => handlePickExistingCustomer(e.target.value)}
                    defaultValue=""
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50"
                  >
                    <option value="" disabled>
                      -- Select Customer --
                    </option>
                    <option value="walk-in">Walk-in Customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={editCustomerPhone}
                    onChange={(e) => setEditCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Time</label>
                    <input
                      type="time"
                      value={editTime}
                      onChange={(e) => setEditTime(e.target.value)}
                      className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Add Item to Invoice */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-700">Add Product:</span>
                <select
                  value={addProductId}
                  onChange={(e) => setAddProductId(e.target.value)}
                  className="flex-1 min-w-[220px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatMoney(p.sellingPrice)} (Stock: {p.stock})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddItemToEditInvoice}
                  className="px-3 py-1.5 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold rounded-lg flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </div>

              {/* Editable Line Items Table */}
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3 w-28">Price</th>
                      <th className="py-2.5 px-3 w-20">Qty</th>
                      <th className="py-2.5 px-3 w-28 text-right">Subtotal</th>
                      <th className="py-2.5 px-3 w-36">Serial / IMEI</th>
                      <th className="py-2.5 px-3 w-32">Warranty</th>
                      <th className="py-2.5 px-3 w-12 text-center">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {editItems.map((item, idx) => (
                      <tr key={`${item.productId}-${idx}`}>
                        <td className="py-2 px-3">
                          <div className="font-semibold text-slate-900">{item.productName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{item.sku}</div>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.unitPrice}
                            onChange={(e) => handleEditItemPrice(idx, e.target.value)}
                            className="w-24 px-2 py-1 border border-slate-200 rounded text-xs tabular-nums font-semibold"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleEditItemQty(idx, e.target.value)}
                            className="w-16 px-2 py-1 border border-slate-200 rounded text-xs tabular-nums font-bold text-center"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-bold tabular-nums text-slate-900">
                          {formatMoney(item.subtotal)}
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            placeholder="Optional S/N"
                            value={item.serialNumber || ''}
                            onChange={(e) => handleEditItemSerial(idx, e.target.value)}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-[11px] font-mono"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <select
                            value={item.warrantyPeriod}
                            onChange={(e) => handleEditItemWarranty(idx, e.target.value)}
                            className="w-full px-1.5 py-1 border border-slate-200 rounded text-[11px]"
                          >
                            {WARRANTY_OPTIONS.map((w) => (
                              <option key={w} value={w}>
                                {w}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveEditItem(idx)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                            title="Remove Line"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Payment, Discount, Staff, Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Discount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editDiscountInput}
                    onChange={(e) => setEditDiscountInput(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Paid Amount</label>
                    <button
                      type="button"
                      onClick={() => setEditPaidInput(editGrandTotal.toFixed(2))}
                      className="text-[10px] font-bold text-indigo-600 hover:underline"
                    >
                      Pay Full
                    </button>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editPaidInput}
                    onChange={(e) => setEditPaidInput(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={editPaymentMethod}
                    onChange={(e) => setEditPaymentMethod(e.target.value as PaymentMethodType)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Cash">Cash</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Staff</label>
                  <div className="flex items-stretch gap-1">
                    <select
                      value={editSoldBy}
                      onChange={(e) => setEditSoldBy(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    >
                      <option value="">-- Select --</option>
                      {users.map((u) => {
                        const roleTag = u.role === 'admin' ? 'Proprietor' : 'Sales Staff';
                        const alreadyTagged =
                          u.name.toLowerCase().includes('proprietor') ||
                          u.name.toLowerCase().includes('sales');
                        return (
                          <option key={u.id} value={u.name}>
                            {alreadyTagged ? u.name : `${u.name} (${roleTag})`}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setQsError('');
                        setIsQuickStaffOpen(true);
                      }}
                      title="Add Proprietor or Sales Staff"
                      className="px-2.5 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-lg flex items-center justify-center shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Note</label>
                  <input
                    type="text"
                    value={editCashierNote}
                    onChange={(e) => setEditCashierNote(e.target.value)}
                    placeholder="Invoice note"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Updated Totals Strip */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    Subtotal: <strong className="tabular-nums">{formatMoney(editSubtotal)}</strong>
                  </span>
                  <span>
                    Discount:{' '}
                    <strong className="tabular-nums text-emerald-700">
                      -{formatMoney(editDiscountAmount)}
                    </strong>
                  </span>
                  {settings.taxRatePercent > 0 && (
                    <span>
                      Tax: <strong className="tabular-nums">{formatMoney(editTaxAmount)}</strong>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span>
                    Grand Total:{' '}
                    <strong className="tabular-nums text-slate-900">
                      {formatMoney(editGrandTotal)}
                    </strong>
                  </span>
                  <span>
                    Due:{' '}
                    <strong
                      className={`tabular-nums ${
                        editDueAmount > 0.01 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatMoney(editDueAmount)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSale(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveEditedSale(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => handleSaveEditedSale(true)}
                className="px-4 py-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Save &amp; Print</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingSale && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-800">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h2 className="text-sm font-bold">Delete Sell Invoice?</h2>
              </div>
              <button
                type="button"
                onClick={() => setDeletingSale(null)}
                className="text-rose-400 hover:text-rose-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                Are you sure you want to permanently delete invoice{' '}
                <strong className="font-mono text-slate-900">{deletingSale.invoiceNo}</strong> for{' '}
                <strong className="text-slate-900">{deletingSale.customerName}</strong> (Total:{' '}
                <strong className="tabular-nums text-slate-900">
                  {formatMoney(deletingSale.grandTotal)}
                </strong>
                )?
              </p>
              <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                Deleting this invoice will automatically restore sold item quantities back to inventory stock and reverse any customer due and payment records linked to this invoice.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingSale(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteSale}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Invoice</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {printingSale && (
        <ReceiptModal sale={printingSale} onClose={() => setPrintingSale(null)} />
      )}

      {/* A4 Cash Memo Designer & Print Preview */}
      {isA4MemoOpen && <A4MemoDesignerModal onClose={() => setIsA4MemoOpen(false)} />}

      {/* Quick Add Proprietor / Sales Staff Modal */}
      {isQuickStaffOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Add Proprietor / Sales Staff</h2>
              <button
                type="button"
                onClick={() => setIsQuickStaffOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!qsName.trim()) {
                  setQsError('Name is required.');
                  return;
                }
                const created = addUser({
                  name: qsName.trim(),
                  role: qsRole,
                  phone: qsPhone.trim() || undefined,
                  pin: '0000',
                });
                setEditSoldBy(created.name);
                setIsQuickStaffOpen(false);
                setQsName('');
                setQsRole('cashier');
                setQsPhone('');
                setQsError('');
              }}
              className="p-5 space-y-3 text-xs"
            >
              {qsError && (
                <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-700 font-medium">
                  {qsError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Role / Type *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQsRole('admin')}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs transition-colors ${
                      qsRole === 'admin'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Proprietor
                  </button>
                  <button
                    type="button"
                    onClick={() => setQsRole('cashier')}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs transition-colors ${
                      qsRole === 'cashier'
                        ? 'bg-[#5cb85c] text-white border-[#5cb85c]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Sales Staff
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  placeholder={qsRole === 'admin' ? 'e.g. Tanvir Ahmed' : 'e.g. Rakib Hasan'}
                  value={qsName}
                  onChange={(e) => setQsName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number (Optional)</label>
                <input
                  type="text"
                  placeholder="+880 17XX-XXXXXX"
                  value={qsPhone}
                  onChange={(e) => setQsPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickStaffOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold rounded-lg"
                >
                  Add &amp; Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
