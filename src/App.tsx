/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/layout/Header';
import { DashboardView } from './components/dashboard/DashboardView';
import { PosView } from './components/pos/PosView';
import { SellListView } from './components/sales/SellListView';
import { CustomerListView } from './components/customers/CustomerListView';
import { SupplierListView } from './components/suppliers/SupplierListView';
import { PurchasesView } from './components/purchases/PurchasesView';
import { ProductsView } from './components/products/ProductsView';
import { SalesReportView } from './components/reports/SalesReportView';
import { PaymentCollectionView } from './components/payments/PaymentCollectionView';
import { WarrantyCheckView } from './components/warranty/WarrantyCheckView';
import { SettingsView } from './components/settings/SettingsView';
import { ExpensesView } from './components/expenses/ExpensesView';
import { StockTransfersView } from './components/transfers/StockTransfersView';
import { SalesReturnsView } from './components/returns/SalesReturnsView';
import { QuotationView } from './components/quotations/QuotationView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GmailBackupConfirmModal } from './components/backup/GmailBackupConfirmModal';

const MainContent: React.FC = () => {
  const { activeTab, settings, cloudUser } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Header Navigation */}
      <Header />

      {/* Primary Application Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'pos' && <PosView />}
        {activeTab === 'sell_list' && <SellListView />}
        {activeTab === 'customer_list' && <CustomerListView />}
        {activeTab === 'supplier_list' && <SupplierListView />}
        {activeTab === 'purchases' && <PurchasesView />}
        {activeTab === 'products' && <ProductsView />}
        {activeTab === 'transfers' && <StockTransfersView />}
        {activeTab === 'returns' && <SalesReturnsView />}
        {activeTab === 'quotation' && <QuotationView />}
        {activeTab === 'expenses' && <ExpensesView />}
        {activeTab === 'reports' && <SalesReportView />}
        {activeTab === 'payments' && <PaymentCollectionView />}
        {activeTab === 'warranty' && <WarrantyCheckView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      <GmailBackupConfirmModal />

      {/* Quiet Footer */}
      <footer className="no-print mt-auto border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-slate-800">{settings.shopName}</span>
            <span className="mx-2">·</span>
            <span>
              {cloudUser
                ? `Synced to Cloud (${cloudUser.email})`
                : 'Stored locally in browser'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            RetailPulse POS &amp; Inventory Suite · Active Session
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
