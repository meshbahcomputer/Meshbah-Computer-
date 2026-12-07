import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Edit2,
  Eye,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer, SaleTransaction } from '../../types';
import { ReceiptModal } from '../pos/ReceiptModal';

export const CustomerListView: React.FC = () => {
  const {
    customers,
    sales,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    recordCustomerPayment,
    formatMoney,
  } = useApp();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [dueFilterOnly, setDueFilterOnly] = useState(false);

  // Modals
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
  const [collectingCustomer, setCollectingCustomer] = useState<Customer | null>(null);
  const [reprintSale, setReprintSale] = useState<SaleTransaction | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Collect Payment Form
  const [collectAmount, setCollectAmount] = useState('');
  const [collectMethod, setCollectMethod] = useState('Cash');
  const [collectNote, setCollectNote] = useState('');

  // Dynamically compute real-time order stats from sales to ensure complete consistency
  const enrichedCustomers = useMemo(() => {
    return customers.map((c) => {
      const customerSales = sales.filter(
        (s) => s.customerPhone.trim() === c.phone.trim() || s.customerName.toLowerCase() === c.name.toLowerCase()
      );
      const computedSpent = customerSales.reduce((acc, s) => acc + s.grandTotal, 0);
      const computedDue = customerSales.reduce((acc, s) => acc + s.dueAmount, 0);
      const latestSale = customerSales.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      )[0];

      return {
        ...c,
        totalOrders: Math.max(c.totalOrders, customerSales.length),
        totalSpent: Math.max(c.totalSpent, computedSpent),
        dueAmount: computedDue > 0 ? computedDue : c.dueAmount,
        lastPurchaseDate: latestSale ? latestSale.date : c.createdAt,
      };
    });
  }, [customers, sales]);

  // Filtered List
  const filteredCustomers = useMemo(() => {
    return enrichedCustomers.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.address && c.address.toLowerCase().includes(q));

      const matchesDue = !dueFilterOnly || c.dueAmount > 0.01;

      return matchesSearch && matchesDue;
    });
  }, [enrichedCustomers, searchQuery, dueFilterOnly]);

  // Summary Metrics
  const totalCustomerSpend = useMemo(() => {
    return enrichedCustomers.reduce((acc, c) => acc + c.totalSpent, 0);
  }, [enrichedCustomers]);

  const totalOutstandingDues = useMemo(() => {
    return enrichedCustomers.reduce((acc, c) => acc + c.dueAmount, 0);
  }, [enrichedCustomers]);

  const customersWithDuesCount = useMemo(() => {
    return enrichedCustomers.filter((c) => c.dueAmount > 0.01).length;
  }, [enrichedCustomers]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormNotes('');
    setFormError('');
    setIsCustomerModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormName(customer.name);
    setFormPhone(customer.phone);
    setFormEmail(customer.email || '');
    setFormAddress(customer.address || '');
    setFormNotes(customer.notes || '');
    setFormError('');
    setIsCustomerModalOpen(true);
  };

  // Save Customer Submit
  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Customer Name is required');
      return;
    }
    if (!formPhone.trim()) {
      setFormError('Phone number is required');
      return;
    }

    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        notes: formNotes.trim() || undefined,
      });
    } else {
      addCustomer({
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        notes: formNotes.trim() || undefined,
      });
    }

    setIsCustomerModalOpen(false);
  };

  // Collect Due Payment Submit
  const handleCollectDueSubmit = (e: React.FormEvent) => {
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

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Customer Name', 'Phone', 'Email', 'Address', 'Total Orders', 'Total Spent', 'Due Amount', 'Notes'];
    const rows = filteredCustomers.map((c) => [
      `"${c.name}"`,
      `"${c.phone}"`,
      `"${c.email || ''}"`,
      `"${c.address || ''}"`,
      c.totalOrders,
      c.totalSpent.toFixed(2),
      c.dueAmount.toFixed(2),
      `"${c.notes || ''}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `retailpulse_customer_list_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmDeleteCustomer = () => {
    if (!deletingCustomer) return;
    deleteCustomer(deletingCustomer.id);
    if (viewingCustomer?.id === deletingCustomer.id) setViewingCustomer(null);
    if (editingCustomer?.id === deletingCustomer.id) setEditingCustomer(null);
    setDeletingCustomer(null);
  };

  // Customer sales history for View modal
  const customerHistorySales = useMemo(() => {
    if (!viewingCustomer) return [];
    return sales.filter(
      (s) =>
        (viewingCustomer.phone.trim() !== 'N/A' &&
          viewingCustomer.phone.trim() !== '' &&
          s.customerPhone.trim() === viewingCustomer.phone.trim()) ||
        s.customerName.toLowerCase() === viewingCustomer.name.toLowerCase()
    );
  }, [sales, viewingCustomer]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Customer Directory (Customer List)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage customer contacts, purchase frequencies, lifetime values, and outstanding receivables
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Customer</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Registered Customers</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {customers.length} <span className="text-xs font-normal text-slate-400">clients</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Active retail database</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Customer Spend</span>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatMoney(totalCustomerSpend)}
          </div>
          <span className="text-[11px] text-emerald-600 mt-1 block font-medium">
            Accumulated retail revenue
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Outstanding Customer Dues</span>
          <div className={`text-2xl font-bold tabular-nums mt-1 ${totalOutstandingDues > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
            {formatMoney(totalOutstandingDues)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {customersWithDuesCount} customer(s) with pending balance
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Average Spend / Customer</span>
          <div className="text-2xl font-bold text-indigo-700 tabular-nums mt-1">
            {formatMoney(customers.length > 0 ? totalCustomerSpend / customers.length : 0)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Lifetime value average</span>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Filters and Search Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search customer name, phone, email, address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setDueFilterOnly(!dueFilterOnly)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                dueFilterOnly
                  ? 'bg-rose-100 text-rose-800 font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {dueFilterOnly ? 'Showing Dues Only' : 'Filter by Pending Dues'}
            </button>
          </div>
        </div>

        {/* Customer Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Customer Name</th>
                <th className="py-3 px-4 font-semibold">Contact Details</th>
                <th className="py-3 px-4 font-semibold">Address</th>
                <th className="py-3 px-4 font-semibold text-center">Total Orders</th>
                <th className="py-3 px-4 font-semibold text-right">Lifetime Spend</th>
                <th className="py-3 px-4 font-semibold text-right">Due Balance</th>
                <th className="py-3 px-4 font-semibold text-right">Last Purchase</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No customers found. Click "+ Add New Customer" to register one.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0">
                          {cust.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{cust.name}</div>
                          {cust.notes && (
                            <div className="text-[10px] text-slate-400 truncate max-w-[160px]">
                              {cust.notes}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-slate-800">{cust.phone}</div>
                      {cust.email && (
                        <div className="text-[11px] text-slate-400">{cust.email}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[180px] truncate">
                      {cust.address || '-'}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-800 tabular-nums">
                      {cust.totalOrders}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                      {formatMoney(cust.totalSpent)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {cust.dueAmount > 0 ? (
                        <span className="font-bold text-rose-600">
                          {formatMoney(cust.dueAmount)}
                        </span>
                      ) : (
                        <span className="text-slate-400">0.00</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-500 text-[11px]">
                      {cust.lastPurchaseDate
                        ? new Date(cust.lastPurchaseDate).toLocaleDateString()
                        : '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {cust.dueAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCollectingCustomer(cust);
                              setCollectAmount(cust.dueAmount.toString());
                            }}
                            title="Collect Due Payment"
                            className="px-2 py-1 text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded transition-colors mr-1"
                          >
                            Collect
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setViewingCustomer(cust)}
                          title="View Customer Profile & History"
                          className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(cust)}
                          title="Edit Customer"
                          className="p-1.5 text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingCustomer(cust)}
                          title="Delete Customer"
                          className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: View Customer Profile & Purchase History */}
      {viewingCustomer && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm">
                  {viewingCustomer.name.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {viewingCustomer.name}
                  </h2>
                  <div className="text-[11px] text-slate-500">
                    Customer since {new Date(viewingCustomer.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              {/* Contact & Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-800 mb-1">Contact Information</div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono font-semibold">{viewingCustomer.phone}</span>
                  </div>
                  {viewingCustomer.email && (
                    <div className="flex items-center gap-2 text-slate-700">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{viewingCustomer.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{viewingCustomer.address || 'No address added'}</span>
                  </div>
                  {viewingCustomer.notes && (
                    <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200 mt-1">
                      Note: {viewingCustomer.notes}
                    </div>
                  )}
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-3 gap-2 items-center text-center">
                  <div>
                    <div className="text-[11px] text-slate-500">Total Orders</div>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                      {viewingCustomer.totalOrders}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Lifetime Spend</div>
                    <div className="text-base font-bold text-emerald-700 tabular-nums mt-0.5">
                      {formatMoney(viewingCustomer.totalSpent)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Due Balance</div>
                    <div
                      className={`text-base font-bold tabular-nums mt-0.5 ${
                        viewingCustomer.dueAmount > 0 ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {formatMoney(viewingCustomer.dueAmount)}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-slate-800 mb-2">Purchase Invoices History</h3>
                {customerHistorySales.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 border border-slate-200 rounded-xl">
                    No purchases recorded for this customer yet.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-2.5 px-3">Invoice No</th>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Items</th>
                          <th className="py-2.5 px-3 text-right">Total Bill</th>
                          <th className="py-2.5 px-3 text-right">Paid</th>
                          <th className="py-2.5 px-3 text-right">Due</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                          <th className="py-2.5 px-3 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {customerHistorySales.map((sale) => (
                          <tr key={sale.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">
                              {sale.invoiceNo}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {new Date(sale.date).toLocaleDateString()}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate">
                              {sale.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
                              {formatMoney(sale.grandTotal)}
                            </td>
                            <td className="py-2.5 px-3 text-right text-emerald-700 font-medium tabular-nums">
                              {formatMoney(sale.paidAmount)}
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums">
                              {sale.dueAmount > 0 ? (
                                <span className="font-bold text-rose-600">
                                  {formatMoney(sale.dueAmount)}
                                </span>
                              ) : (
                                <span className="text-slate-400">0.00</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center">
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
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setReprintSale(sale);
                                  setViewingCustomer(null);
                                }}
                                className="px-2 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 rounded text-slate-700 inline-flex items-center gap-1"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Print</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingCustomer;
                      setViewingCustomer(null);
                      handleOpenEdit(target);
                    }}
                    className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-lg text-xs flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Customer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingCustomer;
                      setViewingCustomer(null);
                      setDeletingCustomer(target);
                    }}
                    className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-lg text-xs flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Customer</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setViewingCustomer(null)}
                  className="px-4 py-2 bg-slate-900 text-white font-medium rounded-lg text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add / Edit Customer */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingCustomer ? 'Edit Customer Details' : 'Add New Customer Profile'}
              </h2>
              <button onClick={() => setIsCustomerModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="p-6 space-y-3.5 text-xs">
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Customer Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    placeholder="+1 (555) 000-0000"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="customer@domain.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Delivery / Physical Address
                </label>
                <input
                  type="text"
                  placeholder="Street address, apartment, city"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Customer Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Preferences, company name, VIP note..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Collect Due */}
      {collectingCustomer && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Collect Due Payment</h2>
              <button onClick={() => setCollectingCustomer(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCollectDueSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg">
                <div className="font-bold text-slate-900">{collectingCustomer.name}</div>
                <div className="text-slate-600 text-[11px]">Phone: {collectingCustomer.phone}</div>
                <div className="text-rose-700 font-bold mt-1">
                  Due Balance: <span className="tabular-nums">{formatMoney(collectingCustomer.dueAmount)}</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amount Received ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  max={collectingCustomer.dueAmount}
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={collectMethod}
                  onChange={(e) => setCollectMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash (Mobile Banking)</option>
                  <option value="Nagad">Nagad (Mobile Banking)</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Note</label>
                <input
                  type="text"
                  placeholder="e.g. Paid in full"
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
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete Customer Confirmation */}
      {deletingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-800">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h2 className="text-sm font-bold">Delete Customer?</h2>
              </div>
              <button
                type="button"
                onClick={() => setDeletingCustomer(null)}
                className="text-rose-400 hover:text-rose-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                Are you sure you want to remove{' '}
                <strong className="text-slate-900">{deletingCustomer.name}</strong> (
                <span className="font-mono">{deletingCustomer.phone}</span>) from the Customer List?
              </p>
              {deletingCustomer.dueAmount > 0 && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px] font-medium">
                  Note: This customer currently has an outstanding due balance of{' '}
                  <strong className="tabular-nums">
                    {formatMoney(deletingCustomer.dueAmount)}
                  </strong>
                  . Past sales invoices will remain in your Sell List.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingCustomer(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteCustomer}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Customer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {reprintSale && (
        <ReceiptModal
          sale={reprintSale}
          onClose={() => setReprintSale(null)}
        />
      )}
    </div>
  );
};
