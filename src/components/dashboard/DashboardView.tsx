import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Package,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TabType } from '../../types';
import { A4MemoDesignerModal } from '../invoices/A4MemoDesignerModal';

export const DashboardView: React.FC = () => {
  const [isA4MemoOpen, setIsA4MemoOpen] = useState(false);
  const {
    sales,
    purchases,
    products,
    suppliers,
    expenses,
    transfers,
    setActiveTab,
    formatMoney,
    settings,
    activeBranch,
  } = useApp();

  // Calculate Metrics
  const todayDateStr = new Date().toISOString().split('T')[0];

  const todaySales = useMemo(() => {
    return sales.filter((s) => s.date.startsWith(todayDateStr));
  }, [sales, todayDateStr]);

  const todaySalesTotal = useMemo(() => {
    return todaySales.reduce((acc, s) => acc + s.grandTotal, 0);
  }, [todaySales]);

  const todayPurchases = useMemo(() => {
    return purchases.filter((p) => p.date.startsWith(todayDateStr));
  }, [purchases, todayDateStr]);

  const todayPurchasesTotal = useMemo(() => {
    return todayPurchases.reduce((acc, p) => acc + p.totalAmount, 0);
  }, [todayPurchases]);

  const totalInventoryCount = useMemo(() => {
    return products.reduce((acc, p) => acc + p.stock, 0);
  }, [products]);

  const totalInventoryCostValue = useMemo(() => {
    return products.reduce((acc, p) => acc + p.stock * p.buyingPrice, 0);
  }, [products]);

  const totalInventoryRetailValue = useMemo(() => {
    return products.reduce((acc, p) => acc + p.stock * p.sellingPrice, 0);
  }, [products]);

  const lowStockProducts = useMemo(() => {
    return products.filter((p) => p.stock <= p.minStockAlert);
  }, [products]);

  const totalCustomerDues = useMemo(() => {
    return sales.reduce((acc, s) => acc + (s.dueAmount || 0), 0);
  }, [sales]);

  const totalSupplierDues = useMemo(() => {
    return suppliers.reduce((acc, s) => acc + (s.dueAmount || 0), 0);
  }, [suppliers]);

  // Total Operating Expenses
  const totalExpenses = useMemo(() => {
    return expenses.reduce((acc, e) => acc + e.amount, 0);
  }, [expenses]);

  const todayExpenses = useMemo(() => {
    return expenses.filter((e) => e.date.startsWith(todayDateStr)).reduce((acc, e) => acc + e.amount, 0);
  }, [expenses, todayDateStr]);

  // Overall Sales Stats
  const totalRevenueAllTime = useMemo(() => {
    return sales.reduce((acc, s) => acc + s.grandTotal, 0);
  }, [sales]);

  const totalGrossProfit = useMemo(() => {
    return sales.reduce((acc, sale) => {
      const costOfItems = sale.items.reduce(
        (sum, item) => sum + item.quantity * item.unitCost,
        0
      );
      // Net revenue minus item cost
      return acc + (sale.subtotal - sale.discountAmount - costOfItems);
    }, 0);
  }, [sales]);

  // Net Profit = Gross Profit - Operating Expenses
  const totalNetProfit = useMemo(() => {
    return totalGrossProfit - totalExpenses;
  }, [totalGrossProfit, totalExpenses]);

  // Top Selling Products
  const topSellingProducts = useMemo(() => {
    const map = new Map<string, { product: (typeof products)[0] | null; units: number; revenue: number }>();
    sales.forEach((s) => {
      s.items.forEach((item) => {
        const existing = map.get(item.productId) || {
          product: products.find((p) => p.id === item.productId) || null,
          units: 0,
          revenue: 0,
        };
        existing.units += item.quantity;
        existing.revenue += item.subtotal;
        map.set(item.productId, existing);
      });
    });

    return Array.from(map.entries())
      .map(([id, val]) => ({ id, ...val }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 5);
  }, [sales, products]);

  // Category Distribution
  const categoryDistribution = useMemo(() => {
    const catMap = new Map<string, { count: number; value: number }>();
    products.forEach((p) => {
      const curr = catMap.get(p.categoryName) || { count: 0, value: 0 };
      curr.count += p.stock;
      curr.value += p.stock * p.sellingPrice;
      catMap.set(p.categoryName, curr);
    });
    return Array.from(catMap.entries()).map(([name, data]) => ({
      name,
      ...data,
    }));
  }, [products]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner & Quick Shortcuts */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Store Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time retail overview for <span className="font-semibold text-slate-700">{settings.shopName || 'Retail Store'}</span>
          </p>
        </div>

        {/* Quick Launch Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('pos')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>New POS Sale</span>
          </button>
          <button
            onClick={() => setActiveTab('sell_list')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Sell List</span>
          </button>
          <button
            onClick={() => setActiveTab('customer_list')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Customer List</span>
          </button>
          <button
            onClick={() => setActiveTab('supplier_list')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Supplier List</span>
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-medium rounded-lg transition-colors"
          >
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>Profit Report</span>
          </button>
          <button
            onClick={() => setIsA4MemoOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold rounded-lg transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
            <span>A4 Cash Memo</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Today's Sales */}
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1.5">
            <span>Today's Total Sales</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-md">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatMoney(todaySalesTotal)}
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700 tabular-nums">
              {todaySales.length} {todaySales.length === 1 ? 'sale' : 'sales'} today
            </span>
            <span>·</span>
            <span>All time: {formatMoney(totalRevenueAllTime)}</span>
          </div>
        </div>

        {/* Metric 2: Today's Purchases */}
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1.5">
            <span>Today's Purchases</span>
            <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-md">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatMoney(todayPurchasesTotal)}
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700 tabular-nums">
              {todayPurchases.length} {todayPurchases.length === 1 ? 'order' : 'orders'} today
            </span>
            <span>·</span>
            <span>{suppliers.length} active suppliers</span>
          </div>
        </div>

        {/* Metric 3: Total Inventory Items & Stock Value */}
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1.5">
            <span>Total Inventory In Stock</span>
            <div className="p-1.5 bg-blue-50 text-blue-700 rounded-md">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {totalInventoryCount} <span className="text-xs font-normal text-slate-500">units</span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
            <span>Cost: <span className="font-medium text-slate-700 tabular-nums">{formatMoney(totalInventoryCostValue)}</span></span>
            <span>·</span>
            <span>Value: <span className="font-medium text-slate-700 tabular-nums">{formatMoney(totalInventoryRetailValue)}</span></span>
          </div>
        </div>

        {/* Metric 4: Low Stock Alert Indicator */}
        <div
          onClick={() => setActiveTab('products')}
          className={`p-5 rounded-xl border cursor-pointer transition-all ${
            lowStockProducts.length > 0
              ? 'bg-amber-50/50 border-amber-300 hover:border-amber-400'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium mb-1.5">
            <span className={lowStockProducts.length > 0 ? 'text-amber-900 font-semibold' : 'text-slate-500'}>
              Low Stock Alerts
            </span>
            <div
              className={`p-1.5 rounded-md ${
                lowStockProducts.length > 0
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-bold tabular-nums ${lowStockProducts.length > 0 ? 'text-amber-900' : 'text-slate-900'}`}>
            {lowStockProducts.length} <span className="text-xs font-normal text-slate-500">products</span>
          </div>
          <div className="mt-2 text-xs text-amber-700">
            {lowStockProducts.length > 0
              ? 'Action needed: review & reorder stock'
              : 'All items comfortably above threshold'}
          </div>
        </div>
      </div>

      {/* Secondary Financial & Accounting Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Gross Profit */}
        <div
          onClick={() => setActiveTab('reports')}
          className="bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-colors"
        >
          <div>
            <span className="text-xs text-emerald-800 font-semibold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              Gross Margin (Sales)
            </span>
            <div className="text-lg font-extrabold text-emerald-700 tabular-nums mt-0.5">
              +{formatMoney(totalGrossProfit)}
            </div>
            <div className="text-[11px] text-emerald-600">
              {totalRevenueAllTime > 0
                ? `${((totalGrossProfit / totalRevenueAllTime) * 100).toFixed(1)}% sales margin`
                : '0% margin'}
            </div>
          </div>
        </div>

        {/* Total Operating Expenses */}
        <div
          onClick={() => setActiveTab('expenses')}
          className="bg-rose-50/70 hover:bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-colors"
        >
          <div>
            <span className="text-xs text-rose-800 font-semibold flex items-center gap-1">
              <FileSpreadsheet className="w-3.5 h-3.5 text-rose-600" />
              Operating Expenses
            </span>
            <div className="text-lg font-extrabold text-rose-700 tabular-nums mt-0.5">
              -{formatMoney(totalExpenses)}
            </div>
            <div className="text-[11px] text-rose-600">
              Rent, Electricity, Staff ({expenses.length} records)
            </div>
          </div>
          <span className="text-xs text-rose-700 font-bold hover:underline">
            View →
          </span>
        </div>

        {/* Real Net Profit */}
        <div
          onClick={() => setActiveTab('reports')}
          className="bg-indigo-50/70 hover:bg-indigo-50 border border-indigo-200 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-colors"
        >
          <div>
            <span className="text-xs text-indigo-900 font-bold flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-indigo-600" />
              Calculated Net Profit
            </span>
            <div className={`text-lg font-extrabold tabular-nums mt-0.5 ${totalNetProfit >= 0 ? 'text-indigo-800' : 'text-rose-700'}`}>
              {formatMoney(totalNetProfit)}
            </div>
            <div className="text-[11px] text-indigo-600">
              Gross Profit minus Expenses
            </div>
          </div>
          <span className="text-xs text-indigo-700 font-bold hover:underline">
            Audit →
          </span>
        </div>

        {/* Customer & Supplier Dues */}
        <div
          onClick={() => setActiveTab('payments')}
          className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
        >
          <div>
            <span className="text-xs text-slate-500 font-medium">Customer Receivables</span>
            <div className={`text-base font-bold tabular-nums mt-0.5 ${totalCustomerDues > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {formatMoney(totalCustomerDues)}
            </div>
            <div className="text-[11px] text-slate-400">
              Supplier due: <span className="text-amber-700 font-semibold">{formatMoney(totalSupplierDues)}</span>
            </div>
          </div>
          <span className="text-xs text-indigo-600 font-medium hover:underline">
            Ledger →
          </span>
        </div>
      </div>

      {/* Top Selling Items */}
      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-bold text-slate-900 mb-1">Top Selling Items</h2>
        <p className="text-xs text-slate-500 mb-4">Ranked by volume sold</p>

        <div className="space-y-3.5">
          {topSellingProducts.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">
              No products sold yet. Start at the POS Terminal!
            </div>
          ) : (
            topSellingProducts.map((item, index) => {
              return (
                <div key={item.id} className="flex items-center justify-between text-xs pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[10px] shrink-0 tabular-nums">
                      {index + 1}
                    </span>
                    <div className="truncate">
                      <div className="font-semibold text-slate-900 truncate">
                        {item.product?.name || 'Retail Product'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {item.product?.brandName || 'Brand'} · {item.product?.categoryName}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-bold text-slate-900 tabular-nums">
                      {item.units} <span className="font-normal text-slate-500">sold</span>
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {formatMoney(item.revenue)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {isA4MemoOpen && (
        <A4MemoDesignerModal onClose={() => setIsA4MemoOpen(false)} />
      )}
    </div>
  );
};
