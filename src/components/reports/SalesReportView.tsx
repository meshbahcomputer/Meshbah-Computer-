import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  DollarSign,
  Download,
  Eye,
  FileSpreadsheet,
  Filter,
  Layers,
  Package,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  TrendingUp,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { ReceiptModal } from '../pos/ReceiptModal';
import { useApp } from '../../context/AppContext';
import { SaleTransaction } from '../../types';

export const SalesReportView: React.FC = () => {
  const { sales, expenses, formatMoney, settings, products } = useApp();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'yesterday' | '7days' | 'month'>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');
  const [reportTab, setReportTab] = useState<'invoices' | 'product_profit' | 'category_profit'>('invoices');

  // Modals
  const [selectedSaleBreakdown, setSelectedSaleBreakdown] = useState<SaleTransaction | null>(null);
  const [reprintSale, setReprintSale] = useState<SaleTransaction | null>(null);

  // Filtered Sales Logic
  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);

    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    return sales.filter((s) => {
      // Search
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        s.invoiceNo.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.customerPhone.toLowerCase().includes(q) ||
        s.items.some((i) =>
          i.productName.toLowerCase().includes(q) ||
          i.sku.toLowerCase().includes(q) ||
          i.supplierName.toLowerCase().includes(q)
        );

      // Payment method
      const matchesMethod =
        paymentMethodFilter === 'all' || s.paymentMethod === paymentMethodFilter;

      // Date preset
      const saleDate = new Date(s.date);
      let matchesDate = true;
      if (datePreset === 'today') {
        matchesDate = s.date.startsWith(todayStr);
      } else if (datePreset === 'yesterday') {
        matchesDate = s.date.startsWith(yesterdayStr);
      } else if (datePreset === '7days') {
        matchesDate = saleDate >= sevenDaysAgo;
      } else if (datePreset === 'month') {
        matchesDate = saleDate >= firstDayOfMonth;
      }

      return matchesSearch && matchesMethod && matchesDate;
    });
  }, [sales, searchQuery, datePreset, paymentMethodFilter]);

  // Filtered Operating Expenses for matching date preset
  const filteredOperatingExpenses = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    return expenses.filter((e) => {
      const expDate = new Date(e.date);
      if (datePreset === 'today') return e.date.startsWith(todayStr);
      if (datePreset === 'yesterday') return e.date.startsWith(yesterdayStr);
      if (datePreset === '7days') return expDate >= sevenDaysAgo;
      if (datePreset === 'month') return expDate >= firstDayOfMonth;
      return true;
    });
  }, [expenses, datePreset]);

  const totalOperatingExpenses = useMemo(() => {
    return filteredOperatingExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [filteredOperatingExpenses]);

  // Aggregate Metrics for filtered set
  const totalRevenue = useMemo(() => {
    return filteredSales.reduce((acc, s) => acc + s.grandTotal, 0);
  }, [filteredSales]);

  const totalCost = useMemo(() => {
    return filteredSales.reduce((acc, s) => {
      const itemCost = s.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
      return acc + itemCost;
    }, 0);
  }, [filteredSales]);

  const totalGrossProfit = useMemo(() => {
    return filteredSales.reduce((acc, s) => {
      const itemCost = s.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
      return acc + (s.subtotal - s.discountAmount - itemCost);
    }, 0);
  }, [filteredSales]);

  // Precise Net Profit = Gross Profit - Operating Expenses (Rent, Bills, Salaries)
  const netOperatingProfit = useMemo(() => {
    return totalGrossProfit - totalOperatingExpenses;
  }, [totalGrossProfit, totalOperatingExpenses]);

  const profitMarginPercent = useMemo(() => {
    if (totalRevenue <= 0) return '0.0';
    return ((totalGrossProfit / totalRevenue) * 100).toFixed(1);
  }, [totalRevenue, totalGrossProfit]);

  const averageProfitPerSale = useMemo(() => {
    if (filteredSales.length === 0) return 0;
    return totalGrossProfit / filteredSales.length;
  }, [filteredSales, totalGrossProfit]);

  // Product-wise Profit Breakdown
  const productProfitReport = useMemo(() => {
    const map = new Map<
      string,
      {
        productId: string;
        productName: string;
        sku: string;
        categoryName: string;
        brandName: string;
        supplierName: string;
        unitsSold: number;
        totalRevenue: number;
        totalCost: number;
        totalProfit: number;
        profitMargin: number;
      }
    >();

    filteredSales.forEach((sale) => {
      sale.items.forEach((item) => {
        const existing = map.get(item.productId) || {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          categoryName: item.categoryName,
          brandName: item.brandName,
          supplierName: item.supplierName,
          unitsSold: 0,
          totalRevenue: 0,
          totalCost: 0,
          totalProfit: 0,
          profitMargin: 0,
        };

        const revenue = item.unitPrice * item.quantity;
        const cost = item.unitCost * item.quantity;
        const profit = revenue - cost;

        existing.unitsSold += item.quantity;
        existing.totalRevenue += revenue;
        existing.totalCost += cost;
        existing.totalProfit += profit;
        map.set(item.productId, existing);
      });
    });

    return Array.from(map.values())
      .map((item) => ({
        ...item,
        profitMargin:
          item.totalRevenue > 0
            ? Number(((item.totalProfit / item.totalRevenue) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.totalProfit - a.totalProfit);
  }, [filteredSales]);

  // Category-wise Profit Breakdown
  const categoryProfitReport = useMemo(() => {
    const map = new Map<
      string,
      {
        categoryName: string;
        unitsSold: number;
        totalRevenue: number;
        totalCost: number;
        totalProfit: number;
        profitMargin: number;
      }
    >();

    filteredSales.forEach((sale) => {
      sale.items.forEach((item) => {
        const cat = item.categoryName || 'General';
        const existing = map.get(cat) || {
          categoryName: cat,
          unitsSold: 0,
          totalRevenue: 0,
          totalCost: 0,
          totalProfit: 0,
          profitMargin: 0,
        };

        const revenue = item.unitPrice * item.quantity;
        const cost = item.unitCost * item.quantity;
        const profit = revenue - cost;

        existing.unitsSold += item.quantity;
        existing.totalRevenue += revenue;
        existing.totalCost += cost;
        existing.totalProfit += profit;
        map.set(cat, existing);
      });
    });

    return Array.from(map.values())
      .map((item) => ({
        ...item,
        profitMargin:
          item.totalRevenue > 0
            ? Number(((item.totalProfit / item.totalRevenue) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.totalProfit - a.totalProfit);
  }, [filteredSales]);

  // Top Most Profitable Product
  const topProfitProduct = useMemo(() => {
    return productProfitReport[0] || null;
  }, [productProfitReport]);

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Invoice No',
      'Date & Time',
      'Customer Name',
      'Customer Phone',
      'Items Sold Summary',
      'Subtotal',
      'Discount',
      'Tax',
      'Grand Total',
      'Buying Cost (COGS)',
      'Gross Profit',
      'Profit Margin %',
      'Paid Amount',
      'Due Balance',
      'Payment Method',
      'Status',
    ];

    const rows = filteredSales.map((s) => {
      const cost = s.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
      const profit = s.subtotal - s.discountAmount - cost;
      const margin = s.grandTotal > 0 ? ((profit / s.grandTotal) * 100).toFixed(1) : '0';

      return [
        s.invoiceNo,
        new Date(s.date).toLocaleString(),
        `"${s.customerName}"`,
        `"${s.customerPhone}"`,
        `"${s.items.map((i) => `${i.productName} (x${i.quantity}) [Supplied by ${i.supplierName}]`).join('; ')}"`,
        s.subtotal.toFixed(2),
        s.discountAmount.toFixed(2),
        s.taxAmount.toFixed(2),
        s.grandTotal.toFixed(2),
        cost.toFixed(2),
        profit.toFixed(2),
        `${margin}%`,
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
    link.setAttribute('download', `retailpulse_sales_profit_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner & Export */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>Sales &amp; Profit Report</span>
            <span className="text-xs bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
              Profit Analysis Active
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit store profitability, product-level margins, supplier contributions, and cost of goods
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Profit Report (CSV)</span>
        </button>
      </div>

      {/* Primary Profit & Financial KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Metric 1: Net Operating Profit */}
        <div className="bg-indigo-50/80 p-4 rounded-xl border border-indigo-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-indigo-900 font-bold mb-1">
            <span>Net Operating Profit</span>
            <Wallet className="w-4 h-4 text-indigo-600" />
          </div>
          <div className={`text-2xl font-extrabold tabular-nums ${netOperatingProfit >= 0 ? 'text-indigo-900' : 'text-rose-700'}`}>
            {formatMoney(netOperatingProfit)}
          </div>
          <span className="text-[11px] text-indigo-700 mt-1 block font-semibold">
            Gross Profit minus Operating Expenses
          </span>
        </div>

        {/* Metric 2: Gross Profit */}
        <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200">
          <div className="flex items-center justify-between text-xs text-emerald-800 font-bold mb-1">
            <span>Total Gross Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 tabular-nums">
            +{formatMoney(totalGrossProfit)}
          </div>
          <span className="text-[11px] text-emerald-700 mt-1 block font-semibold">
            {profitMarginPercent}% sales gross margin
          </span>
        </div>

        {/* Metric 3: Operating Expenses */}
        <div className="bg-rose-50/70 p-4 rounded-xl border border-rose-200">
          <div className="flex items-center justify-between text-xs text-rose-800 font-bold mb-1">
            <span>Operating Expenses</span>
            <FileSpreadsheet className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 tabular-nums">
            -{formatMoney(totalOperatingExpenses)}
          </div>
          <span className="text-[11px] text-rose-600 mt-1 block font-semibold">
            {filteredOperatingExpenses.length} expense record(s)
          </span>
        </div>

        {/* Metric 4: Total Revenue */}
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Invoiced Revenue</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatMoney(totalRevenue)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {filteredSales.length} total invoice(s)
          </span>
        </div>

        {/* Metric 5: Cost of Goods */}
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Cost of Goods (COGS)</span>
          <div className="text-2xl font-bold text-slate-700 tabular-nums mt-1">
            {formatMoney(totalCost)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Purchase buying cost</span>
        </div>
      </div>

      {/* Sub-Tabs Switcher for Reports */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setReportTab('invoices')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            reportTab === 'invoices'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Invoices &amp; Profit Ledger</span>
        </button>

        <button
          onClick={() => setReportTab('product_profit')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            reportTab === 'product_profit'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Product-Wise Profit ({productProfitReport.length})</span>
        </button>

        <button
          onClick={() => setReportTab('category_profit')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            reportTab === 'category_profit'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Category-Wise Profit ({categoryProfitReport.length})</span>
        </button>
      </div>

      {/* Filter and Date Presets Bar */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search invoice #, customer, supplier, or product..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Date Range Presets */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7days', label: 'Last 7 Days' },
                { id: 'month', label: 'This Month' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                onClick={() => setDatePreset(preset.id)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  datePreset === preset.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {preset.label}
              </button>
            ))}

            {/* Payment Method Filter */}
            <select
              value={paymentMethodFilter}
              onChange={(e) => setPaymentMethodFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none ml-2"
            >
              <option value="all">All Payment Methods</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Mobile Banking">Mobile Banking</option>
              <option value="Credit">Credit / Partial</option>
            </select>
          </div>
        </div>

        {/* TAB 1: INVOICES & PROFIT TABLE */}
        {reportTab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Invoice No</th>
                  <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-3 px-4 font-semibold">Customer Details</th>
                  <th className="py-3 px-4 font-semibold text-right">Revenue (Bill)</th>
                  <th className="py-3 px-4 font-semibold text-right">Buying Cost</th>
                  <th className="py-3 px-4 font-semibold text-right">Net Profit</th>
                  <th className="py-3 px-4 font-semibold text-center">Profit Margin</th>
                  <th className="py-3 px-4 font-semibold text-center">Payment</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No transactions match the selected criteria.
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((sale) => {
                    const saleCost = sale.items.reduce((c, i) => c + i.quantity * i.unitCost, 0);
                    const saleProfit = sale.subtotal - sale.discountAmount - saleCost;
                    const margin = sale.grandTotal > 0 ? ((saleProfit / sale.grandTotal) * 100).toFixed(0) : '0';

                    return (
                      <tr key={sale.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                          {sale.invoiceNo}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <div>{new Date(sale.date).toLocaleDateString()}</div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{sale.customerName}</div>
                          <div className="text-[11px] text-slate-500">{sale.customerPhone}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                          {formatMoney(sale.grandTotal)}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600 tabular-nums">
                          {formatMoney(saleCost)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">
                          +{formatMoney(Math.max(0, saleProfit))}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            +{margin}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700">
                            {sale.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedSaleBreakdown(sale)}
                              title="View Supplier Breakdown & Profit"
                              className="px-2 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded transition-colors inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Profit Details</span>
                            </button>
                            <button
                              onClick={() => setReprintSale(sale)}
                              title="Reprint Receipt"
                              className="p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-slate-100"
                            >
                              <Printer className="w-3.5 h-3.5" />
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
        )}

        {/* TAB 2: PRODUCT-WISE PROFIT REPORT */}
        {reportTab === 'product_profit' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Rank</th>
                  <th className="py-3 px-4 font-semibold">Product Name &amp; SKU</th>
                  <th className="py-3 px-4 font-semibold">Brand / Category</th>
                  <th className="py-3 px-4 font-semibold">Supplied By</th>
                  <th className="py-3 px-4 font-semibold text-center">Units Sold</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Revenue</th>
                  <th className="py-3 px-4 font-semibold text-right">Buying Cost</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Net Profit</th>
                  <th className="py-3 px-4 font-semibold text-center">Profit Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productProfitReport.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No products sold in this period.
                    </td>
                  </tr>
                ) : (
                  productProfitReport.map((p, idx) => (
                    <tr key={p.productId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-400">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{p.productName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{p.sku}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {p.brandName} · {p.categoryName}
                      </td>
                      <td className="py-3 px-4 text-indigo-700 font-medium">
                        {p.supplierName}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-900 tabular-nums">
                        {p.unitsSold}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatMoney(p.totalRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 tabular-nums">
                        {formatMoney(p.totalCost)}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700 tabular-nums">
                        +{formatMoney(p.totalProfit)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums">
                          +{p.profitMargin}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: CATEGORY-WISE PROFIT REPORT */}
        {reportTab === 'category_profit' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Category Name</th>
                  <th className="py-3 px-4 font-semibold text-center">Total Units Sold</th>
                  <th className="py-3 px-4 font-semibold text-right">Category Revenue</th>
                  <th className="py-3 px-4 font-semibold text-right">Buying Cost</th>
                  <th className="py-3 px-4 font-semibold text-right">Net Profit Generated</th>
                  <th className="py-3 px-4 font-semibold text-center">Profit Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoryProfitReport.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No category sales in this period.
                    </td>
                  </tr>
                ) : (
                  categoryProfitReport.map((c) => (
                    <tr key={c.categoryName} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {c.categoryName}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-800 tabular-nums">
                        {c.unitsSold}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatMoney(c.totalRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 tabular-nums">
                        {formatMoney(c.totalCost)}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700 tabular-nums">
                        +{formatMoney(c.totalProfit)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums">
                          +{c.profitMargin}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: Detailed Line Items & SUPPLIER PROFIT BREAKDOWN */}
      {selectedSaleBreakdown && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span>Invoice Profit Breakdown: {selectedSaleBreakdown.invoiceNo}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      selectedSaleBreakdown.status === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {selectedSaleBreakdown.status}
                  </span>
                </h2>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Customer: <span className="font-semibold text-slate-800">{selectedSaleBreakdown.customerName}</span> ({selectedSaleBreakdown.customerPhone})
                  · Date: {new Date(selectedSaleBreakdown.date).toLocaleString()}
                </div>
              </div>
              <button
                onClick={() => setSelectedSaleBreakdown(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-sm">
                  Itemized Profit &amp; Supplier Origin
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  Profit = (Selling Price - Buying Cost) × Quantity
                </span>
              </div>

              {/* Line items with exact supplier source and profit */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Product Name &amp; SKU</th>
                      <th className="py-2.5 px-3">Supplied By (Source)</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Buying Cost</th>
                      <th className="py-2.5 px-3 text-right">Selling Price</th>
                      <th className="py-2.5 px-3 text-right">Item Gross Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedSaleBreakdown.items.map((item, idx) => {
                      const itemProfit = (item.unitPrice - item.unitCost) * item.quantity;
                      return (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">{item.productName}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{item.sku}</div>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-indigo-700">
                            <div className="flex items-center gap-1">
                              <Truck className="w-3 h-3 text-indigo-500 shrink-0" />
                              <span>{item.supplierName}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums">
                            {formatMoney(item.unitCost)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
                            {formatMoney(item.unitPrice)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-emerald-700 tabular-nums">
                            +{formatMoney(itemProfit)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Financial Totals */}
              <div className="p-4 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal (Retail Value):</span>
                  <span className="tabular-nums font-semibold">{formatMoney(selectedSaleBreakdown.subtotal)}</span>
                </div>
                {selectedSaleBreakdown.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount Applied:</span>
                    <span className="tabular-nums font-semibold">-{formatMoney(selectedSaleBreakdown.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Sales Tax ({settings.taxRatePercent}%):</span>
                  <span className="tabular-nums font-semibold">{formatMoney(selectedSaleBreakdown.taxAmount)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-200">
                  <span>Grand Total Bill:</span>
                  <span className="tabular-nums">{formatMoney(selectedSaleBreakdown.grandTotal)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm text-emerald-700 pt-1">
                  <span>Calculated Net Profit on this Sale:</span>
                  <span className="tabular-nums">
                    +{formatMoney(
                      selectedSaleBreakdown.items.reduce(
                        (sum, it) => sum + (it.unitPrice - it.unitCost) * it.quantity,
                        0
                      ) - selectedSaleBreakdown.discountAmount
                    )}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  onClick={() => {
                    setReprintSale(selectedSaleBreakdown);
                    setSelectedSaleBreakdown(null);
                  }}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Reprint Receipt</span>
                </button>

                <button
                  onClick={() => setSelectedSaleBreakdown(null)}
                  className="px-4 py-2 bg-slate-900 text-white font-medium rounded-lg text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reprint Receipt Modal */}
      {reprintSale && (
        <ReceiptModal
          sale={reprintSale}
          onClose={() => setReprintSale(null)}
        />
      )}
    </div>
  );
};
