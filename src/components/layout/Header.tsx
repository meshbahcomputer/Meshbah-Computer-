import React from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  CloudUpload,
  FileSpreadsheet,
  FileText,
  History,
  Mail,
  MessageSquare,
  Package,
  Receipt,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TabType } from '../../types';

export const Header: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    settings,
    products,
    sales,
    suppliers,
    customers,
    quotations,
    language,
    lastSimulatedSMS,
    clearSimulatedSMS,
    cloudStatus,
    pendingLocalRecovery,
    mergeLocalRecoveryToCloud,
    replaceCloudWithLocalRecovery,
    dismissLocalRecovery,
    vaultRecoveryInfo,
    restoreFromVault,
    gmailBackupPrefs,
    pendingGmailBackup,
    dismissPendingGmailBackup,
    openGmailBackupConfirm,
    gmailBackupSuccessMsg,
    clearGmailBackupStatus,
  } = useApp();

  const customerDuesCount = customers.filter((c) => c.dueAmount > 0.01).length;
  const supplierDuesCount = suppliers.filter((s) => s.dueAmount > 0.01).length;
  const lowStockCount = products.filter((p) => p.stock <= p.minStockAlert).length;

  const navItems: { id: TabType; labelEn: string; labelBn: string; icon: React.ReactNode; badge?: number; badgeColor?: string }[] = [
    { id: 'dashboard', labelEn: 'Dashboard', labelBn: 'ড্যাশবোর্ড', icon: <BarChart3 className="w-3.5 h-3.5" />, badge: lowStockCount, badgeColor: 'bg-rose-500 text-white' },
    { id: 'pos', labelEn: 'New Sale (POS)', labelBn: 'নতুন বিক্রয় (POS)', icon: <ShoppingCart className="w-3.5 h-3.5" /> },
    { id: 'sell_list', labelEn: 'Sell List', labelBn: 'বিক্রয় তালিকা', icon: <Receipt className="w-3.5 h-3.5" />, badge: sales.length },
    { id: 'purchases', labelEn: 'Purchases', labelBn: 'ক্রয় হিসাব', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'products', labelEn: 'Products & Stock', labelBn: 'পণ্য ও স্টক', icon: <Package className="w-3.5 h-3.5" /> },
    { id: 'transfers', labelEn: 'Stock Transfers', labelBn: 'শাখা স্থানান্তর', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
    { id: 'returns', labelEn: 'Returns & Claims', labelBn: 'বিক্রয় ফেরত', icon: <RotateCcw className="w-3.5 h-3.5" /> },
    { id: 'quotation', labelEn: 'Quotations', labelBn: 'কোটেশন (Quotation)', icon: <ClipboardList className="w-3.5 h-3.5" />, badge: quotations.length },
    { id: 'expenses', labelEn: 'Expenses', labelBn: 'দোকানের খরচ', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    { id: 'customer_list', labelEn: 'Customer Ledger', labelBn: 'গ্রাহক লেজার', icon: <Users className="w-3.5 h-3.5" />, badge: customerDuesCount, badgeColor: 'bg-amber-100 text-amber-800' },
    { id: 'supplier_list', labelEn: 'Supplier Ledger', labelBn: 'সাপ্লায়ার লেজার', icon: <Truck className="w-3.5 h-3.5" />, badge: supplierDuesCount, badgeColor: 'bg-amber-100 text-amber-800' },
    { id: 'reports', labelEn: 'Net Profit & Reports', labelBn: 'লাভ ও প্রতিবেদন', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'payments', labelEn: 'Payment Collection', labelBn: 'বকেয়া আদায়', icon: <Wallet className="w-3.5 h-3.5" /> },
    { id: 'warranty', labelEn: 'Warranty Check', labelBn: 'ওয়ারেন্টি যাচাই', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'settings', labelEn: 'Settings', labelBn: 'সেটিংস', icon: <Settings className="w-3.5 h-3.5" /> },
  ];

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center sm:justify-between gap-3 h-14">
            <div className="hidden sm:flex items-center w-52">
              <button
                type="button"
                onClick={() => openGmailBackupConfirm('Manual Store Backup')}
                title={`Send full backup to ${gmailBackupPrefs.targetEmail}`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  pendingGmailBackup
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">
                  {pendingGmailBackup ? 'Gmail Backup Ready' : 'Gmail Backup'}
                </span>
              </button>
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 text-center whitespace-nowrap truncate">
              {settings.shopName || 'Manha Computer'}
            </h1>
            <div className="hidden sm:flex items-center justify-end w-52" />
          </div>
        </div>
      </header>

      {/* Old-Link / Browser Local Data Recovery Prompt */}
      {pendingLocalRecovery && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs no-print">
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2 text-amber-950">
              <CloudUpload className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-bold">
                  এই ব্রাউজারে "{pendingLocalRecovery.shopName}"-এর পুরনো ডেটা পাওয়া গেছে
                </span>{' '}
                <span className="text-amber-800">
                  ({pendingLocalRecovery.salesCount} Sales, {pendingLocalRecovery.productsCount} Products,{' '}
                  {pendingLocalRecovery.customersCount} Customers, {pendingLocalRecovery.purchasesCount} Purchases
                  {pendingLocalRecovery.quotationsCount > 0 ? `, ${pendingLocalRecovery.quotationsCount} Quotations` : ''}) — Cloud-এ সেভ করলে সব লিংকে ফিরে আসবে।
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={replaceCloudWithLocalRecovery}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors disabled:opacity-60"
              >
                {cloudStatus === 'syncing' ? 'Uploading...' : 'Replace Cloud with Local Data (সব পুরনো ডেটা তুলুন)'}
              </button>
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={mergeLocalRecoveryToCloud}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors disabled:opacity-60"
              >
                Merge Both
              </button>
              <button
                type="button"
                onClick={dismissLocalRecovery}
                className="px-2.5 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-semibold rounded-lg transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Protected Safety Vault Recovery Banner (shown when Vault holds custom data not in current view) */}
      {!pendingLocalRecovery && vaultRecoveryInfo && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2.5 text-xs no-print">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2 text-emerald-950">
              <History className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-bold">
                  Safety Vault-এ "{vaultRecoveryInfo.shopName}"-এর সংরক্ষিত ডেটা পাওয়া গেছে
                </span>{' '}
                <span className="text-emerald-800">
                  ({vaultRecoveryInfo.salesCount} Sales, {vaultRecoveryInfo.productsCount} Products,{' '}
                  {vaultRecoveryInfo.customersCount} Customers, {vaultRecoveryInfo.purchasesCount} Purchases)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={() => restoreFromVault('replace')}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors disabled:opacity-60"
              >
                Restore Saved Shop ({vaultRecoveryInfo.shopName})
              </button>
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={() => restoreFromVault('merge')}
                className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                Merge Vault
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gmail Auto-Backup Prompt Banner */}
      {gmailBackupPrefs.autoBackupEnabled && pendingGmailBackup && (
        <div className="bg-indigo-50 border-b border-indigo-200 px-4 py-2 text-xs no-print">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-indigo-950">
              <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <span className="font-bold">
                  Auto-Backup Ready ({pendingGmailBackup.reason})
                </span>{' '}
                <span className="text-indigo-800">
                  — Send full shop report &amp; JSON backup to{' '}
                  <span className="font-semibold">{gmailBackupPrefs.targetEmail}</span>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openGmailBackupConfirm(pendingGmailBackup.reason)}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors"
              >
                Review &amp; Send Backup
              </button>
              <button
                type="button"
                onClick={dismissPendingGmailBackup}
                className="px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-semibold rounded-lg transition-colors"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gmail Backup Sent Success Banner */}
      {gmailBackupSuccessMsg && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs text-emerald-900 no-print">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{gmailBackupSuccessMsg}</span>
            </div>
            <button
              type="button"
              onClick={clearGmailBackupStatus}
              className="p-1 text-emerald-700 hover:text-emerald-950 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Full-Visibility Navigation Table (All 15 Modules Visible Together) */}
      <div className="bg-white border-b border-slate-200 py-3 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="All Application Modules">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 bg-slate-200 gap-px border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
              {navItems.map((item, idx) => {
                const isActive = activeTab === item.id;
                const label = language === 'bn' ? item.labelBn : item.labelEn;
                const isLastOddMobile = idx === navItems.length - 1;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs transition-colors text-left min-h-[40px] focus-visible:outline-2 focus-visible:outline-indigo-600 focus-visible:-outline-offset-2 ${
                      isLastOddMobile ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      isActive
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'bg-white text-slate-700 font-medium hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {item.icon}
                      </span>
                      <span className="truncate whitespace-nowrap">{label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 ? (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums shrink-0 ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : item.badgeColor || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      {/* Simulated Automated Customer SMS Notification Banner */}
      {lastSimulatedSMS && (
        <div className="bg-emerald-700 text-white px-4 py-2 text-xs shadow-md transition-all animate-in slide-in-from-top-2 no-print">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded bg-emerald-800 shrink-0">
                <MessageSquare className="w-4 h-4 text-emerald-200" />
              </span>
              <div>
                <span className="font-bold text-emerald-200">
                  Automated SMS Sent to {lastSimulatedSMS.phone}:
                </span>{' '}
                <span className="font-mono text-[11px] text-white">
                  "{lastSimulatedSMS.message}"
                </span>
                <span className="text-[10px] text-emerald-300 ml-2">
                  ({new Date(lastSimulatedSMS.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                </span>
              </div>
            </div>
            <button
              onClick={clearSimulatedSMS}
              className="text-emerald-200 hover:text-white p-1 rounded hover:bg-emerald-600 transition-colors shrink-0"
              title="Dismiss simulated SMS notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
