import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building,
  CheckCircle2,
  DollarSign,
  Download,
  Edit2,
  Eye,
  Package,
  Phone,
  Plus,
  Search,
  Trash2,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, Purchase, Supplier } from '../../types';

export const SupplierListView: React.FC = () => {
  const {
    suppliers,
    products,
    purchases,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    recordSupplierPayment,
    setActiveTab,
    formatMoney,
  } = useApp();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [dueFilterOnly, setDueFilterOnly] = useState(false);

  // Modals
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  const [payingSupplier, setPayingSupplier] = useState<Supplier | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);
  const [detailTab, setDetailTab] = useState<'summary' | 'log' | 'invoices'>('summary');
  const [detailSearch, setDetailSearch] = useState('');

  // Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formDue, setFormDue] = useState('0');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Payment Modal State
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payNote, setPayNote] = useState('');

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        s.address.toLowerCase().includes(q);

      const matchesDue = !dueFilterOnly || s.dueAmount > 0.01;

      return matchesSearch && matchesDue;
    });
  }, [suppliers, searchQuery, dueFilterOnly]);

  // Aggregate Metrics
  const totalPurchasedAll = useMemo(() => {
    return suppliers.reduce((acc, s) => acc + s.totalPurchased, 0);
  }, [suppliers]);

  const totalPaidAll = useMemo(() => {
    return suppliers.reduce((acc, s) => acc + s.totalPaid, 0);
  }, [suppliers]);

  const totalSupplierDues = useMemo(() => {
    return suppliers.reduce((acc, s) => acc + s.dueAmount, 0);
  }, [suppliers]);

  const suppliersWithDueCount = useMemo(() => {
    return suppliers.filter((s) => s.dueAmount > 0.01).length;
  }, [suppliers]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormDue('0');
    setFormNotes('');
    setFormError('');
    setIsSupplierModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setFormName(supplier.name);
    setFormPhone(supplier.phone);
    setFormEmail(supplier.email || '');
    setFormAddress(supplier.address);
    setFormDue(supplier.dueAmount.toString());
    setFormNotes(supplier.notes || '');
    setFormError('');
    setIsSupplierModalOpen(true);
  };

  // Save Supplier Submit
  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Supplier Name is required');
      return;
    }
    if (!formPhone.trim()) {
      setFormError('Phone number is required');
      return;
    }

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, {
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim(),
        dueAmount: parseFloat(formDue) || 0,
        notes: formNotes.trim() || undefined,
      });
    } else {
      addSupplier({
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim(),
        dueAmount: parseFloat(formDue) || 0,
        notes: formNotes.trim() || undefined,
      });
    }

    setIsSupplierModalOpen(false);
  };

  // Pay Supplier Submit
  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingSupplier) return;
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) return;

    recordSupplierPayment(payingSupplier.id, amount, payMethod, payNote);
    setPayingSupplier(null);
    setPayAmount('');
    setPayNote('');
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Supplier Name', 'Phone', 'Email', 'Address', 'Total Purchased', 'Total Paid', 'Due Balance', 'Notes'];
    const rows = filteredSuppliers.map((s) => [
      `"${s.name}"`,
      `"${s.phone}"`,
      `"${s.email || ''}"`,
      `"${s.address}"`,
      s.totalPurchased.toFixed(2),
      s.totalPaid.toFixed(2),
      s.dueAmount.toFixed(2),
      `"${s.notes || ''}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `retailpulse_supplier_list_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Get all purchases belonging to a supplier (by ID or exact name fallback)
  const getSupplierPurchases = (supplier: Supplier): Purchase[] => {
    const supNameLower = supplier.name.trim().toLowerCase();
    return purchases
      .filter(
        (p) =>
          p.supplierId === supplier.id ||
          (p.supplierName && p.supplierName.trim().toLowerCase() === supNameLower)
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  // Aggregate all purchased items + mapped catalog products for a supplier
  const getSupplierGoodsData = (supplier: Supplier) => {
    const supplierPurchases = getSupplierPurchases(supplier);
    const productById = new Map<string, Product>();
    const productBySku = new Map<string, Product>();
    products.forEach((p) => {
      productById.set(p.id, p);
      if (p.sku) productBySku.set(p.sku.toLowerCase(), p);
    });

    interface AggregatedGood {
      key: string;
      productId: string;
      productName: string;
      model?: string;
      sku: string;
      categoryName?: string;
      currentStock?: number;
      warrantyPeriod?: string;
      totalQty: number;
      totalSpent: number;
      lastUnitCost: number;
      lastPurchaseDate?: string;
      invoiceNos: string[];
      serialNumbers: string[];
      purchaseCount: number;
    }

    interface PurchaseItemLogEntry {
      id: string;
      date: string;
      invoiceNo: string;
      productName: string;
      model?: string;
      sku: string;
      quantity: number;
      unitCost: number;
      subtotal: number;
      note?: string;
      serialNumbers?: string[];
      status: Purchase['status'];
    }

    const summaryMap = new Map<string, AggregatedGood>();
    const itemLog: PurchaseItemLogEntry[] = [];
    let totalUnitsBought = 0;
    let totalItemsCost = 0;

    supplierPurchases.forEach((po) => {
      po.items.forEach((item, idx) => {
        const matchedProd =
          productById.get(item.productId) ||
          (item.sku ? productBySku.get(item.sku.toLowerCase()) : undefined);
        const key = item.productId || item.sku || item.productName.toLowerCase();

        totalUnitsBought += item.quantity;
        totalItemsCost += item.subtotal;

        itemLog.push({
          id: `${po.id}_${idx}`,
          date: po.date,
          invoiceNo: po.invoiceNo,
          productName: item.productName,
          model: matchedProd?.model,
          sku: item.sku,
          quantity: item.quantity,
          unitCost: item.unitCost,
          subtotal: item.subtotal,
          note: item.note,
          serialNumbers: item.serialNumbers,
          status: po.status,
        });

        const existing = summaryMap.get(key);
        if (existing) {
          existing.totalQty += item.quantity;
          existing.totalSpent += item.subtotal;
          existing.purchaseCount += 1;
          if (!existing.invoiceNos.includes(po.invoiceNo)) {
            existing.invoiceNos.push(po.invoiceNo);
          }
          if (item.serialNumbers && item.serialNumbers.length > 0) {
            item.serialNumbers.forEach((sn) => {
              if (!existing.serialNumbers.includes(sn)) existing.serialNumbers.push(sn);
            });
          }
          if (
            !existing.lastPurchaseDate ||
            new Date(po.date).getTime() >= new Date(existing.lastPurchaseDate).getTime()
          ) {
            existing.lastPurchaseDate = po.date;
            existing.lastUnitCost = item.unitCost;
          }
        } else {
          summaryMap.set(key, {
            key,
            productId: item.productId,
            productName: item.productName,
            model: matchedProd?.model,
            sku: item.sku,
            categoryName: matchedProd?.categoryName,
            currentStock: matchedProd?.stock,
            warrantyPeriod: matchedProd?.warrantyPeriod,
            totalQty: item.quantity,
            totalSpent: item.subtotal,
            lastUnitCost: item.unitCost,
            lastPurchaseDate: po.date,
            invoiceNos: [po.invoiceNo],
            serialNumbers: item.serialNumbers ? [...item.serialNumbers] : [],
            purchaseCount: 1,
          });
        }
      });
    });

    // Also include catalog products mapped directly to this supplier that haven't been purchased yet
    products
      .filter((p) => p.supplierId === supplier.id)
      .forEach((p) => {
        const keyById = p.id;
        const alreadyPresent =
          summaryMap.has(keyById) ||
          Array.from(summaryMap.values()).some(
            (g) => g.sku && p.sku && g.sku.toLowerCase() === p.sku.toLowerCase()
          );
        if (!alreadyPresent) {
          summaryMap.set(keyById, {
            key: keyById,
            productId: p.id,
            productName: p.name,
            model: p.model,
            sku: p.sku,
            categoryName: p.categoryName,
            currentStock: p.stock,
            warrantyPeriod: p.warrantyPeriod,
            totalQty: 0,
            totalSpent: 0,
            lastUnitCost: p.buyingPrice,
            invoiceNos: [],
            serialNumbers: [],
            purchaseCount: 0,
          });
        }
      });

    const summaryList = Array.from(summaryMap.values()).sort((a, b) => {
      if (b.totalQty !== a.totalQty) return b.totalQty - a.totalQty;
      return b.totalSpent - a.totalSpent;
    });

    return {
      supplierPurchases,
      summaryList,
      itemLog,
      uniqueItemsCount: summaryList.length,
      totalUnitsBought,
      totalItemsCost,
    };
  };

  const handleOpenSupplierDetails = (
    supplier: Supplier,
    initialTab: 'summary' | 'log' | 'invoices' = 'summary'
  ) => {
    setViewingSupplier(supplier);
    setDetailTab(initialTab);
    setDetailSearch('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Supplier Directory (Supplier List)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage vendor accounts, purchase records, supplied products, and payable due settlements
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
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Supplier</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Active Suppliers</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {suppliers.length} <span className="text-xs font-normal text-slate-400">vendors</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Supply chain partners</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Sourced Inventory</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatMoney(totalPurchasedAll)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">All-time purchase orders</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Paid to Suppliers</span>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatMoney(totalPaidAll)}
          </div>
          <span className="text-[11px] text-emerald-600 mt-1 block font-medium">
            Settled disbursements
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Outstanding Supplier Dues</span>
          <div className={`text-2xl font-bold tabular-nums mt-1 ${totalSupplierDues > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
            {formatMoney(totalSupplierDues)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {suppliersWithDueCount} supplier(s) with pending balance
          </span>
        </div>
      </div>

      {/* Suppliers Table View */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Filters and Search */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search supplier name, phone, address..."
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
                  ? 'bg-amber-100 text-amber-800 font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {dueFilterOnly ? 'Showing Suppliers with Dues Only' : 'Filter by Pending Dues'}
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Supplier Name</th>
                <th className="py-3 px-4 font-semibold">Contact Info</th>
                <th className="py-3 px-4 font-semibold">Warehouse / Address</th>
                <th className="py-3 px-4 font-semibold text-center">Supplied Items</th>
                <th className="py-3 px-4 font-semibold text-right">Total Purchased</th>
                <th className="py-3 px-4 font-semibold text-right">Total Paid</th>
                <th className="py-3 px-4 font-semibold text-right">Due Balance</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No suppliers found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((sup) => {
                  const goodsData = getSupplierGoodsData(sup);
                  return (
                    <tr key={sup.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{sup.name}</div>
                        {sup.notes && (
                          <div className="text-[10px] text-slate-400 line-clamp-1 max-w-[200px]">
                            {sup.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-slate-800">{sup.phone}</div>
                        {sup.email && (
                          <div className="text-[11px] text-slate-400">{sup.email}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                        {sup.address}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleOpenSupplierDetails(sup, 'summary')}
                          title="Click to see all goods bought from this supplier"
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors inline-flex items-center gap-1"
                        >
                          <Package className="w-3 h-3" />
                          <span>
                            {goodsData.uniqueItemsCount} items
                            {goodsData.totalUnitsBought > 0
                              ? ` (${goodsData.totalUnitsBought} qty)`
                              : ''}
                          </span>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatMoney(sup.totalPurchased)}
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-700 font-medium tabular-nums">
                        {formatMoney(sup.totalPaid)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {sup.dueAmount > 0 ? (
                          <span className="font-bold text-amber-700">
                            {formatMoney(sup.dueAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-400">0.00</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenSupplierDetails(sup, 'summary')}
                            title="View All Purchased Goods & Invoices"
                            className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded transition-colors inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Goods</span>
                          </button>

                          {sup.dueAmount > 0 ? (
                            <button
                              onClick={() => {
                                setPayingSupplier(sup);
                                setPayAmount(sup.dueAmount.toString());
                              }}
                              title="Pay Due Balance"
                              className="px-2 py-1 text-[11px] font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded transition-colors"
                            >
                              Pay Due
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-600 font-medium px-1">
                              Settled
                            </span>
                          )}

                          <button
                            onClick={() => handleOpenEdit(sup)}
                            title="Edit Supplier"
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-slate-100"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setSupplierToDelete(sup)}
                            title="Delete Supplier"
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors"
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

      {/* MODAL: Unified Purchased Goods, Item Log & Purchase Invoices for Supplier */}
      {viewingSupplier && (() => {
        const goodsData = getSupplierGoodsData(viewingSupplier);
        const q = detailSearch.toLowerCase().trim();

        const filteredSummary = goodsData.summaryList.filter(
          (g) =>
            !q ||
            g.productName.toLowerCase().includes(q) ||
            (g.model && g.model.toLowerCase().includes(q)) ||
            g.sku.toLowerCase().includes(q) ||
            g.invoiceNos.some((inv) => inv.toLowerCase().includes(q))
        );

        const filteredLog = goodsData.itemLog.filter(
          (entry) =>
            !q ||
            entry.productName.toLowerCase().includes(q) ||
            (entry.model && entry.model.toLowerCase().includes(q)) ||
            entry.sku.toLowerCase().includes(q) ||
            entry.invoiceNo.toLowerCase().includes(q) ||
            (entry.note && entry.note.toLowerCase().includes(q)) ||
            (entry.serialNumbers && entry.serialNumbers.some((sn) => sn.toLowerCase().includes(q)))
        );

        const filteredInvoices = goodsData.supplierPurchases.filter(
          (po) =>
            !q ||
            po.invoiceNo.toLowerCase().includes(q) ||
            po.items.some(
              (i) =>
                i.productName.toLowerCase().includes(q) ||
                i.sku.toLowerCase().includes(q) ||
                (i.note && i.note.toLowerCase().includes(q))
            )
        );

        return (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-indigo-600 shrink-0" />
                    <h2 className="text-base font-bold text-slate-900">
                      Purchased Goods &amp; Ledger: {viewingSupplier.name}
                    </h2>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>Phone: {viewingSupplier.phone}</span>
                    {viewingSupplier.email && <span>Email: {viewingSupplier.email}</span>}
                    {viewingSupplier.address && <span>Address: {viewingSupplier.address}</span>}
                  </div>
                </div>
                <button
                  onClick={() => setViewingSupplier(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100">
                    <span className="text-[11px] text-indigo-700 font-medium block">
                      Unique Products Bought
                    </span>
                    <span className="text-lg font-bold text-indigo-950 tabular-nums">
                      {goodsData.uniqueItemsCount} items
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] text-slate-600 font-medium block">
                      Total Quantity Purchased
                    </span>
                    <span className="text-lg font-bold text-slate-900 tabular-nums">
                      {goodsData.totalUnitsBought} units
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                    <span className="text-[11px] text-emerald-700 font-medium block">
                      Total Purchased ({goodsData.supplierPurchases.length} orders)
                    </span>
                    <span className="text-lg font-bold text-emerald-900 tabular-nums">
                      {formatMoney(viewingSupplier.totalPurchased)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                    <span className="text-[11px] text-amber-800 font-medium block">
                      Current Payable Due
                    </span>
                    <span className="text-lg font-bold text-amber-900 tabular-nums">
                      {formatMoney(viewingSupplier.dueAmount)}
                    </span>
                  </div>
                </div>

                {/* Tabs & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium w-fit">
                    <button
                      type="button"
                      onClick={() => setDetailTab('summary')}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        detailTab === 'summary'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All Items Bought ({goodsData.summaryList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailTab('log')}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        detailTab === 'log'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Item-by-Item History ({goodsData.itemLog.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailTab('invoices')}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        detailTab === 'invoices'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Purchase Invoices ({goodsData.supplierPurchases.length})
                    </button>
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search product, model, SKU, invoice #..."
                      value={detailSearch}
                      onChange={(e) => setDetailSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* TAB 1: Aggregated All Items Bought */}
                {detailTab === 'summary' && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    {filteredSummary.length === 0 ? (
                      <div className="py-10 text-center text-slate-400">
                        No purchased products found for this supplier.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                              <th className="py-2.5 px-3 font-semibold">SL</th>
                              <th className="py-2.5 px-3 font-semibold">Product Name / Model / SKU</th>
                              <th className="py-2.5 px-3 font-semibold text-center">Total Qty Bought</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Last / Avg Unit Cost</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Total Purchase Cost</th>
                              <th className="py-2.5 px-3 font-semibold text-center">Current Stock</th>
                              <th className="py-2.5 px-3 font-semibold">Last Bought &amp; Invoices</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredSummary.map((item, idx) => {
                              const avgCost =
                                item.totalQty > 0 ? item.totalSpent / item.totalQty : item.lastUnitCost;
                              return (
                                <tr key={item.key} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-3 text-slate-400 tabular-nums">{idx + 1}</td>
                                  <td className="py-2.5 px-3">
                                    <div className="font-semibold text-slate-900">
                                      {item.productName}
                                      {item.model ? (
                                        <span className="ml-1.5 text-[10px] font-medium text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                          {item.model}
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                      SKU: {item.sku || 'N/A'}
                                      {item.categoryName ? ` · ${item.categoryName}` : ''}
                                      {item.warrantyPeriod ? ` · Warranty: ${item.warrantyPeriod}` : ''}
                                    </div>
                                    {item.serialNumbers.length > 0 && (
                                      <div className="mt-1 flex flex-wrap gap-1">
                                        {item.serialNumbers.slice(0, 6).map((sn) => (
                                          <span
                                            key={sn}
                                            className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono text-[9px] text-slate-600"
                                          >
                                            {sn}
                                          </span>
                                        ))}
                                        {item.serialNumbers.length > 6 && (
                                          <span className="text-[9px] text-slate-400">
                                            +{item.serialNumbers.length - 6} more
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <span className="font-bold tabular-nums px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                      {item.totalQty}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                                    <div className="font-semibold">{formatMoney(item.lastUnitCost)}</div>
                                    {item.totalQty > 0 && Math.abs(avgCost - item.lastUnitCost) > 0.01 && (
                                      <div className="text-[10px] text-slate-400">
                                        Avg: {formatMoney(avgCost)}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-bold tabular-nums text-slate-900">
                                    {formatMoney(item.totalSpent)}
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    {item.currentStock !== undefined ? (
                                      <span className="font-semibold tabular-nums px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                        {item.currentStock}
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">—</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    {item.lastPurchaseDate ? (
                                      <div className="text-[11px] text-slate-700 font-medium">
                                        {new Date(item.lastPurchaseDate).toLocaleDateString()}
                                      </div>
                                    ) : (
                                      <div className="text-[10px] text-slate-400">Catalog mapped</div>
                                    )}
                                    {item.invoiceNos.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {item.invoiceNos.map((inv) => (
                                          <span
                                            key={inv}
                                            className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[9px] text-slate-600"
                                          >
                                            {inv}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900">
                            <tr>
                              <td colSpan={2} className="py-2.5 px-3 text-right">
                                Filtered Totals:
                              </td>
                              <td className="py-2.5 px-3 text-center tabular-nums">
                                {filteredSummary.reduce((acc, i) => acc + i.totalQty, 0)}
                              </td>
                              <td className="py-2.5 px-3"></td>
                              <td className="py-2.5 px-3 text-right tabular-nums">
                                {formatMoney(
                                  filteredSummary.reduce((acc, i) => acc + i.totalSpent, 0)
                                )}
                              </td>
                              <td colSpan={2}></td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: Chronological Item-by-Item History */}
                {detailTab === 'log' && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    {filteredLog.length === 0 ? (
                      <div className="py-10 text-center text-slate-400">
                        No individual purchase item records found.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                              <th className="py-2.5 px-3 font-semibold">Date</th>
                              <th className="py-2.5 px-3 font-semibold">Invoice No</th>
                              <th className="py-2.5 px-3 font-semibold">Item Name &amp; SKU</th>
                              <th className="py-2.5 px-3 font-semibold text-center">Qty</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Unit Cost</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Subtotal</th>
                              <th className="py-2.5 px-3 font-semibold">Note / Serials</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredLog.map((entry) => (
                              <tr key={entry.id} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                  {new Date(entry.date).toLocaleDateString()}
                                </td>
                                <td className="py-2.5 px-3 font-mono font-semibold text-indigo-700 whitespace-nowrap">
                                  {entry.invoiceNo}
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-slate-900">
                                    {entry.productName}
                                    {entry.model ? (
                                      <span className="ml-1.5 text-[10px] font-medium text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                        {entry.model}
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {entry.sku}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold tabular-nums">
                                  {entry.quantity}
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                                  {formatMoney(entry.unitCost)}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold tabular-nums text-slate-900">
                                  {formatMoney(entry.subtotal)}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 max-w-xs">
                                  {entry.note && (
                                    <div className="text-[11px] text-slate-600">{entry.note}</div>
                                  )}
                                  {entry.serialNumbers && entry.serialNumbers.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-0.5">
                                      {entry.serialNumbers.map((sn) => (
                                        <span
                                          key={sn}
                                          className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono text-[9px] text-slate-700"
                                        >
                                          {sn}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  {!entry.note &&
                                    (!entry.serialNumbers || entry.serialNumbers.length === 0) && (
                                      <span className="text-slate-300">—</span>
                                    )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: Full Itemized Purchase Invoices */}
                {detailTab === 'invoices' && (
                  <div className="space-y-3">
                    {filteredInvoices.length === 0 ? (
                      <div className="py-10 text-center text-slate-400 border border-slate-200 rounded-xl">
                        No purchase invoices recorded with this supplier yet.
                      </div>
                    ) : (
                      filteredInvoices.map((po) => (
                        <div
                          key={po.id}
                          className="border border-slate-200 rounded-xl overflow-hidden bg-white"
                        >
                          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <span className="font-mono font-bold text-indigo-700">
                                {po.invoiceNo}
                              </span>
                              <span className="text-slate-500">
                                {new Date(po.date).toLocaleDateString()}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  po.status === 'Received'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {po.status}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                via {po.paymentMethod}
                              </span>
                            </div>

                            <div className="flex items-center gap-4 text-xs tabular-nums">
                              <span>
                                Total: <strong className="text-slate-900">{formatMoney(po.totalAmount)}</strong>
                              </span>
                              <span className="text-emerald-700">
                                Paid: <strong>{formatMoney(po.paidAmount)}</strong>
                              </span>
                              {po.dueAmount > 0 && (
                                <span className="text-amber-700">
                                  Due: <strong>{formatMoney(po.dueAmount)}</strong>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-50/50 text-slate-500 border-b border-slate-100">
                                <tr>
                                  <th className="py-2 px-3 font-medium">Product &amp; SKU</th>
                                  <th className="py-2 px-3 font-medium text-center">Qty</th>
                                  <th className="py-2 px-3 font-medium text-right">Unit Cost</th>
                                  <th className="py-2 px-3 font-medium text-right">Subtotal</th>
                                  <th className="py-2 px-3 font-medium">Note / Serials</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {po.items.map((item, idx) => (
                                  <tr key={idx}>
                                    <td className="py-2 px-3">
                                      <span className="font-semibold text-slate-800">
                                        {item.productName}
                                      </span>
                                      <span className="ml-2 text-[10px] text-slate-400 font-mono">
                                        {item.sku}
                                      </span>
                                    </td>
                                    <td className="py-2 px-3 text-center font-bold tabular-nums">
                                      {item.quantity}
                                    </td>
                                    <td className="py-2 px-3 text-right tabular-nums text-slate-600">
                                      {formatMoney(item.unitCost)}
                                    </td>
                                    <td className="py-2 px-3 text-right font-bold tabular-nums text-slate-900">
                                      {formatMoney(item.subtotal)}
                                    </td>
                                    <td className="py-2 px-3 text-[11px] text-slate-500">
                                      {item.note || ''}
                                      {item.serialNumbers && item.serialNumbers.length > 0 && (
                                        <span className="ml-1 font-mono text-[10px] text-slate-600">
                                          [{item.serialNumbers.join(', ')}]
                                        </span>
                                      )}
                                      {!item.note &&
                                        (!item.serialNumbers || item.serialNumbers.length === 0) &&
                                        '—'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {po.notes && (
                            <div className="px-4 py-1.5 bg-slate-50/70 border-t border-slate-100 text-[11px] text-slate-500">
                              Invoice Note: {po.notes}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setViewingSupplier(null);
                    setActiveTab('purchases');
                  }}
                  className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-lg text-xs transition-colors"
                >
                  Go to New Purchase
                </button>
                <button
                  onClick={() => setViewingSupplier(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: Add / Edit Supplier */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingSupplier ? 'Edit Supplier Details' : 'Add New Supplier Vendor'}
              </h2>
              <button onClick={() => setIsSupplierModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="p-6 space-y-3.5 text-xs">
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supplier / Vendor Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Apex Global Distributors"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Phone *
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
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="sales@vendor.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Physical / Warehouse Address
                </label>
                <input
                  type="text"
                  placeholder="Street location, city, state"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Opening Due Balance ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formDue}
                  onChange={(e) => setFormDue(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Notes / Payment Terms
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Net 30 days, authorized electronics distributor"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                {editingSupplier ? (
                  <button
                    type="button"
                    onClick={() => setSupplierToDelete(editingSupplier)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-lg text-xs transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Supplier</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSupplierModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium text-xs transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs text-xs transition-colors"
                  >
                    {editingSupplier ? 'Update Supplier' : 'Save Supplier'}
                  </button>
                </div>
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

            <form onSubmit={handlePaySubmit} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="font-bold text-slate-900">{payingSupplier.name}</div>
                <div className="text-amber-800 font-bold mt-1">
                  Payable Due Balance: <span className="tabular-nums">{formatMoney(payingSupplier.dueAmount)}</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Amount ($) *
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
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash Merchant / Personal</option>
                  <option value="Nagad">Nagad Merchant</option>
                  <option value="Card">Card</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reference Note</label>
                <input
                  type="text"
                  placeholder="e.g. Cleared via Bank Transfer"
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
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Delete Supplier Confirmation */}
      {supplierToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                Delete Supplier?
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                Are you sure you want to delete <span className="font-semibold text-slate-800">"{supplierToDelete.name}"</span>? This will remove their vendor account from the active directory.
              </p>
              {supplierToDelete.dueAmount > 0.01 && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-left text-xs text-amber-800 mb-3">
                  <span className="font-bold">Notice:</span> This supplier currently has an outstanding payable due of <span className="font-bold">{formatMoney(supplierToDelete.dueAmount)}</span>.
                </div>
              )}
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSupplierToDelete(null)}
                  className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteSupplier(supplierToDelete.id);
                    if (editingSupplier?.id === supplierToDelete.id) {
                      setIsSupplierModalOpen(false);
                      setEditingSupplier(null);
                    }
                    setSupplierToDelete(null);
                  }}
                  className="flex-1 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-xs transition-colors shadow-xs"
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
