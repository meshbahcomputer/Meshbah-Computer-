import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  DollarSign,
  Filter,
  Phone,
  Plus,
  Search,
  Truck,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const PaymentCollectionView: React.FC = () => {
  const {
    sales,
    suppliers,
    payments,
    recordCustomerPayment,
    recordSupplierPayment,
    formatMoney,
  } = useApp();

  // Active view tab: 'customer_dues' | 'supplier_dues' | 'history'
  const [activeSubTab, setActiveSubTab] = useState<'customer_dues' | 'supplier_dues' | 'history'>('customer_dues');

  const [searchQuery, setSearchQuery] = useState('');

  // Collect Customer Due Modal State
  const [collectingCustomer, setCollectingCustomer] = useState<{
    name: string;
    phone: string;
    totalDue: number;
    invoices: string[];
  } | null>(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [collectMethod, setCollectMethod] = useState('Cash');
  const [collectNote, setCollectNote] = useState('');

  // Pay Supplier Due Modal State
  const [payingSupplier, setPayingSupplier] = useState<{
    id: string;
    name: string;
    phone: string;
    dueAmount: number;
  } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payNote, setPayNote] = useState('');

  // Aggregated Customer Dues list
  const customerDuesList = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; totalDue: number; invoices: string[] }>();
    sales.forEach((s) => {
      if (s.dueAmount > 0.01) {
        const existing = map.get(s.customerPhone) || {
          name: s.customerName,
          phone: s.customerPhone,
          totalDue: 0,
          invoices: [],
        };
        existing.totalDue += s.dueAmount;
        existing.invoices.push(s.invoiceNo);
        map.set(s.customerPhone, existing);
      }
    });

    return Array.from(map.values()).filter((c) => {
      const q = searchQuery.toLowerCase();
      return !q || c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
    });
  }, [sales, searchQuery]);

  // Supplier Dues list
  const supplierDuesList = useMemo(() => {
    return suppliers
      .filter((s) => s.dueAmount > 0.01)
      .filter((s) => {
        const q = searchQuery.toLowerCase();
        return !q || s.name.toLowerCase().includes(q) || s.phone.toLowerCase().includes(q);
      });
  }, [suppliers, searchQuery]);

  // Payment History filter
  const filteredPaymentHistory = useMemo(() => {
    return payments.filter((p) => {
      const q = searchQuery.toLowerCase();
      return (
        !q ||
        p.partyName.toLowerCase().includes(q) ||
        (p.partyPhone && p.partyPhone.toLowerCase().includes(q)) ||
        (p.refInvoiceNo && p.refInvoiceNo.toLowerCase().includes(q)) ||
        (p.note && p.note.toLowerCase().includes(q))
      );
    });
  }, [payments, searchQuery]);

  // Aggregate stats
  const totalCustomerReceivables = useMemo(() => {
    return sales.reduce((acc, s) => acc + s.dueAmount, 0);
  }, [sales]);

  const totalSupplierPayables = useMemo(() => {
    return suppliers.reduce((acc, s) => acc + s.dueAmount, 0);
  }, [suppliers]);

  const totalCollectedHistory = useMemo(() => {
    return payments
      .filter((p) => p.type === 'customer_due_received')
      .reduce((acc, p) => acc + p.amount, 0);
  }, [payments]);

  const totalPaidToSuppliersHistory = useMemo(() => {
    return payments
      .filter((p) => p.type === 'supplier_due_paid')
      .reduce((acc, p) => acc + p.amount, 0);
  }, [payments]);

  // Submit Collect Customer Due
  const handleCollectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingCustomer) return;
    const amount = parseFloat(collectAmount);
    if (!amount || amount <= 0) return;

    recordCustomerPayment(
      collectingCustomer.phone,
      collectingCustomer.name,
      amount,
      collectMethod as any,
      collectNote
    );

    setCollectingCustomer(null);
    setCollectAmount('');
    setCollectNote('');
  };

  // Submit Pay Supplier Due
  const handlePaySupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingSupplier) return;
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) return;

    recordSupplierPayment(payingSupplier.id, amount, payMethod, payNote);

    setPayingSupplier(null);
    setPayAmount('');
    setPayNote('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Payment Collection &amp; Due Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Collect pending customer credit balances and disburse payments to suppliers
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setActiveSubTab('customer_dues')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeSubTab === 'customer_dues'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Customer Receivables ({customerDuesList.length})
          </button>
          <button
            onClick={() => setActiveSubTab('supplier_dues')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeSubTab === 'supplier_dues'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Supplier Payables ({supplierDuesList.length})
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeSubTab === 'history'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Payment Audit Ledger ({payments.length})
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Customer Dues (Receivable)</span>
            <span className="p-1.5 rounded bg-rose-50 text-rose-700">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-rose-600 tabular-nums">
            {formatMoney(totalCustomerReceivables)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {customerDuesList.length} customers with pending balance
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Supplier Dues (Payable)</span>
            <span className="p-1.5 rounded bg-amber-50 text-amber-700">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-700 tabular-nums">
            {formatMoney(totalSupplierPayables)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {supplierDuesList.length} suppliers with outstanding balance
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Total Collections Recorded</span>
            <span className="p-1.5 rounded bg-emerald-50 text-emerald-700">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums">
            {formatMoney(totalCollectedHistory)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Cash received from customers</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Total Supplier Disbursements</span>
            <span className="p-1.5 rounded bg-indigo-50 text-indigo-700">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-indigo-700 tabular-nums">
            {formatMoney(totalPaidToSuppliersHistory)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Settled payments to vendors</div>
        </div>
      </div>

      {/* VIEW 1: CUSTOMER RECEIVABLES */}
      {activeSubTab === 'customer_dues' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search customer name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <span className="text-xs text-slate-500">
              Showing {customerDuesList.length} outstanding accounts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Customer Name</th>
                  <th className="py-3 px-4 font-semibold">Phone Number</th>
                  <th className="py-3 px-4 font-semibold">Unpaid Invoice(s)</th>
                  <th className="py-3 px-4 font-semibold text-right">Outstanding Due</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customerDuesList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
                      All customer dues have been cleared!
                    </td>
                  </tr>
                ) : (
                  customerDuesList.map((cust) => (
                    <tr key={cust.phone} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {cust.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {cust.phone}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {cust.invoices.join(', ')}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-600 tabular-nums">
                        {formatMoney(cust.totalDue)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setCollectingCustomer(cust);
                            setCollectAmount(cust.totalDue.toString());
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs inline-flex items-center gap-1 transition-colors"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>Collect Payment</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: SUPPLIER PAYABLES */}
      {activeSubTab === 'supplier_dues' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search supplier name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <span className="text-xs text-slate-500">
              Showing {supplierDuesList.length} vendor balances
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Supplier Name</th>
                  <th className="py-3 px-4 font-semibold">Phone</th>
                  <th className="py-3 px-4 font-semibold">Address</th>
                  <th className="py-3 px-4 font-semibold text-right">Payable Due</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {supplierDuesList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
                      All supplier payables are up to date!
                    </td>
                  </tr>
                ) : (
                  supplierDuesList.map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {sup.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {sup.phone}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {sup.address}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-amber-700 tabular-nums">
                        {formatMoney(sup.dueAmount)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setPayingSupplier(sup);
                            setPayAmount(sup.dueAmount.toString());
                          }}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs inline-flex items-center gap-1 transition-colors"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Pay Supplier</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: PAYMENT AUDIT LEDGER */}
      {activeSubTab === 'history' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by party, note, or invoice..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <span className="text-xs text-slate-500">
              {filteredPaymentHistory.length} ledger transactions recorded
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Party Name</th>
                  <th className="py-3 px-4 font-semibold">Reference</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  <th className="py-3 px-4 font-semibold text-center">Payment Method</th>
                  <th className="py-3 px-4 font-semibold">Note / Memo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPaymentHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No payment ledger records found.
                    </td>
                  </tr>
                ) : (
                  filteredPaymentHistory.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 text-slate-600">
                        {new Date(rec.date).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                            rec.type === 'customer_due_received'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {rec.type === 'customer_due_received'
                            ? 'Customer Inflow (+)'
                            : 'Supplier Outflow (-)'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {rec.partyName}
                      </td>
                      <td className="py-3 px-4 font-mono text-indigo-600">
                        {rec.refInvoiceNo || 'Direct Settlement'}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-bold tabular-nums ${
                          rec.type === 'customer_due_received'
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {formatMoney(rec.amount)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 text-[11px]">
                          {rec.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                        {rec.note || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Collect Customer Due */}
      {collectingCustomer && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Collect Customer Payment</h2>
              <button onClick={() => setCollectingCustomer(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCollectSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg">
                <div className="font-bold text-slate-900">{collectingCustomer.name}</div>
                <div className="text-slate-600 text-[11px]">Phone: {collectingCustomer.phone}</div>
                <div className="text-rose-700 font-bold mt-1">
                  Total Due Balance: <span className="tabular-nums">{formatMoney(collectingCustomer.totalDue)}</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Amount Received ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  max={collectingCustomer.totalDue}
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={collectMethod}
                  onChange={(e) => setCollectMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Mobile Banking">Mobile Banking / UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Receipt Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Received partial cash against pending bill"
                  value={collectNote}
                  onChange={(e) => setCollectNote(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCollectingCustomer(null)}
                  className="px-3 py-2 bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg"
                >
                  Confirm &amp; Reduce Balance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Pay Supplier Due */}
      {payingSupplier && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Pay Supplier Due</h2>
              <button onClick={() => setPayingSupplier(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaySupplierSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="font-bold text-slate-900">{payingSupplier.name}</div>
                <div className="text-amber-800 font-bold mt-1">
                  Payable Due Balance: <span className="tabular-nums">{formatMoney(payingSupplier.dueAmount)}</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Disbursement Amount ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  max={payingSupplier.dueAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Memo
                </label>
                <input
                  type="text"
                  placeholder="e.g. Check #2041 issued"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingSupplier(null)}
                  className="px-3 py-2 bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg"
                >
                  Record Disbursement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
