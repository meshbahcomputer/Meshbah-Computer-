import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Cloud,
  CloudUpload,
  Copy,
  Database,
  Download,
  Edit2,
  History,
  LogOut,
  Mail,
  Percent,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  Send,
  Shield,
  Store,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Role, ShopSettings, UserAccount } from '../../types';

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    users,
    currentUser,
    switchUser,
    addUser,
    updateUser,
    deleteUser,
    sales,
    products,
    customers,
    purchases,
    quotations,
    resetToSampleData,
    clearAllData,
    exportDatabaseJSON,
    importDatabaseJSON,
    cloudUser,
    cloudStatus,
    logoutFromCloud,
    syncCurrentBrowserToCloud,
    pendingLocalRecovery,
    mergeLocalRecoveryToCloud,
    replaceCloudWithLocalRecovery,
    dismissLocalRecovery,
    vaultRecoveryInfo,
    restoreFromVault,
    gmailBackupPrefs,
    updateGmailBackupPrefs,
    gmailAuthorized,
    openGmailBackupConfirm,
    gmailBackupError,
    gmailBackupSuccessMsg,
  } = useApp();

  const [formSettings, setFormSettings] = useState<ShopSettings>({ ...settings });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [importStatus, setImportStatus] = useState<string>('');
  const [cloudActionMsg, setCloudActionMsg] = useState<string>('');
  const [copiedTransfer, setCopiedTransfer] = useState(false);
  const [transferPasteText, setTransferPasteText] = useState('');
  const [transferStatus, setTransferStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const transferExportRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFormSettings({ ...settings });
  }, [settings]);

  // Proprietor & Sales Staff modal state
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<UserAccount | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<Role>('cashier');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffError, setStaffError] = useState('');

  // In-app confirm modal state (replaces window.confirm)
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'warning';
    onConfirm: () => void;
  } | null>(null);

  const openAddStaffModal = (defaultRole: Role = 'cashier') => {
    setEditingStaff(null);
    setStaffName('');
    setStaffRole(defaultRole);
    setStaffPhone('');
    setStaffEmail('');
    setStaffError('');
    setIsStaffModalOpen(true);
  };

  const openEditStaffModal = (user: UserAccount) => {
    setEditingStaff(user);
    setStaffName(user.name);
    setStaffRole(user.role);
    setStaffPhone(user.phone || '');
    setStaffEmail(user.email || '');
    setStaffError('');
    setIsStaffModalOpen(true);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) {
      setStaffError('Name is required.');
      return;
    }

    if (editingStaff) {
      updateUser(editingStaff.id, {
        name: staffName.trim(),
        role: staffRole,
        phone: staffPhone.trim() || undefined,
        email: staffEmail.trim() || undefined,
      });
    } else {
      addUser({
        name: staffName.trim(),
        role: staffRole,
        phone: staffPhone.trim() || undefined,
        email: staffEmail.trim() || undefined,
        pin: '0000',
      });
    }
    setIsStaffModalOpen(false);
    setEditingStaff(null);
    setStaffError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formSettings);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleExport = () => {
    const jsonStr = exportDatabaseJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `retailpulse_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importDatabaseJSON(content);
      if (success) {
        setImportStatus(
          cloudUser
            ? 'Backup restored and synced to Cloud!'
            : 'Backup restored successfully!'
        );
      } else {
        setImportStatus('Failed to import backup: invalid file format.');
      }
      setTimeout(() => setImportStatus(''), 4000);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopyTransferCode = async () => {
    const jsonStr = exportDatabaseJSON();
    try {
      await navigator.clipboard.writeText(jsonStr);
      setCopiedTransfer(true);
      setTransferStatus({
        type: 'success',
        text: 'All shop data copied! Now open your new link Settings and paste it below.',
      });
      setTimeout(() => setCopiedTransfer(false), 3000);
    } catch {
      if (transferExportRef.current) {
        transferExportRef.current.value = jsonStr;
        transferExportRef.current.classList.remove('hidden');
        transferExportRef.current.select();
        document.execCommand('copy');
        transferExportRef.current.classList.add('hidden');
        setCopiedTransfer(true);
        setTransferStatus({
          type: 'success',
          text: 'All shop data copied! Paste it in the new link Settings.',
        });
        setTimeout(() => setCopiedTransfer(false), 3000);
      } else {
        setTransferStatus({
          type: 'error',
          text: 'Could not copy automatically. Please use "Download Backup (JSON)" instead.',
        });
      }
    }
  };

  const handleRestorePastedTransfer = () => {
    const trimmed = transferPasteText.trim();
    if (!trimmed) {
      setTransferStatus({ type: 'error', text: 'Please paste the backup JSON text first.' });
      return;
    }
    const success = importDatabaseJSON(trimmed);
    if (success) {
      setTransferPasteText('');
      setTransferStatus({
        type: 'success',
        text: cloudUser
          ? 'All shop data restored and synced to Cloud!'
          : 'All shop data restored in this browser!',
      });
    } else {
      setTransferStatus({
        type: 'error',
        text: 'Invalid backup data format. Make sure you copied the full JSON text.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Store Profile &amp; POS Configuration
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure receipt branding, currency symbol, tax rate, and local data persistence
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-lg">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings saved successfully!</span>
          </div>
        )}
      </div>

      {/* Proprietor & Sales Staff Management */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xs text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Proprietor &amp; Sales Staff
              </h2>
              <p className="text-[11px] text-slate-500">
                Add, edit, or remove Proprietors and Sales Staff shown on POS checkout &amp; A4 Cash Memos
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAddStaffModal('admin')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Proprietor</span>
            </button>
            <button
              type="button"
              onClick={() => openAddStaffModal('cashier')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Sales Staff</span>
            </button>
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Name</th>
                <th className="py-2.5 px-3">Designation / Role</th>
                <th className="py-2.5 px-3">Phone</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isActiveDefault = u.id === currentUser.id;
                const isProprietor = u.role === 'admin';
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{u.name}</span>
                        {isActiveDefault && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                            Default POS
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                          isProprietor
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {isProprietor ? 'Proprietor' : 'Sales Staff'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">
                      {u.phone || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {u.email || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!isActiveDefault && (
                          <button
                            type="button"
                            onClick={() => switchUser(u.id)}
                            className="px-2 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors"
                            title="Set as active default staff for new sales"
                          >
                            <UserCheck className="w-3 h-3" />
                            <span>Set Default</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditStaffModal(u)}
                          className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 rounded transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={users.length <= 1}
                          onClick={() =>
                            setConfirmModal({
                              title: 'Remove Staff Member',
                              message: `Are you sure you want to remove "${u.name}" from Proprietor & Sales Staff? Existing past invoices will keep their saved name.`,
                              confirmLabel: 'Remove',
                              variant: 'danger',
                              onConfirm: () => deleteUser(u.id),
                            })
                          }
                          className="p-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 rounded transition-colors disabled:opacity-40 disabled:pointer-events-none"
                          title={users.length <= 1 ? 'At least one user must remain' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-xs text-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Store className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Shop Profile &amp; Contact Information</h2>
        </div>

        {/* Shop Name & Tagline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Store / Business Name *
            </label>
            <input
              type="text"
              required
              value={formSettings.shopName}
              onChange={(e) => setFormSettings({ ...formSettings, shopName: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Tagline / Subtitle
            </label>
            <input
              type="text"
              value={formSettings.tagline}
              onChange={(e) => setFormSettings({ ...formSettings, tagline: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
            />
          </div>
        </div>

        {/* Phone, Email, Address */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Store Telephone Number *
            </label>
            <input
              type="text"
              required
              value={formSettings.phone}
              onChange={(e) => setFormSettings({ ...formSettings, phone: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={formSettings.email}
              onChange={(e) => setFormSettings({ ...formSettings, email: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Store Physical Address (Printed on Receipts) *
          </label>
          <input
            type="text"
            required
            value={formSettings.address}
            onChange={(e) => setFormSettings({ ...formSettings, address: e.target.value })}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
          />
        </div>

        {/* Financial & Tax Settings */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 pb-3">
            <Percent className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Financial &amp; Inventory Rules</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Currency Symbol
              </label>
              <input
                type="text"
                value={formSettings.currencySymbol}
                onChange={(e) => setFormSettings({ ...formSettings, currencySymbol: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-center"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">e.g. $, €, £, ৳, ₹, ¥</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Sales Tax / VAT Rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={formSettings.taxRatePercent}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, taxRatePercent: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold tabular-nums text-center"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Calculated at checkout</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Default Low Stock Alert Threshold
              </label>
              <input
                type="number"
                min="1"
                value={formSettings.lowStockThreshold}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    lowStockThreshold: parseInt(e.target.value, 10) || 3,
                  })
                }
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold tabular-nums text-center"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Triggers low stock badge</span>
            </div>
          </div>
        </div>

        {/* Receipt Customization (Explicit requirement) */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 pb-3">
            <Receipt className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Receipt Customization</h2>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Receipt Footer Note / Warranty Notice *
            </label>
            <textarea
              rows={3}
              required
              value={formSettings.receiptFooter}
              onChange={(e) => setFormSettings({ ...formSettings, receiptFooter: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              Appears on thermal and A4 printouts for customer after-sales terms.
            </span>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save Store Configuration</span>
          </button>
        </div>
      </form>

      {/* Cloud Sync & Database Backup Utilities */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xs text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Cloud Database Sync &amp; Cross-Link Recovery
              </h2>
              <p className="text-[11px] text-slate-500">
                Manage store backup, recovery vault, and cross-link data transfer.
              </p>
            </div>
          </div>

          {cloudUser ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={async () => {
                  await syncCurrentBrowserToCloud();
                  setCloudActionMsg('All browser records uploaded and synced to Cloud!');
                  setTimeout(() => setCloudActionMsg(''), 4000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors disabled:opacity-60"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>{cloudStatus === 'syncing' ? 'Syncing...' : 'Push Browser Data to Cloud'}</span>
              </button>
              <button
                type="button"
                onClick={() => logoutFromCloud()}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-lg font-semibold transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : null}
        </div>

        {cloudActionMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-medium">
            {cloudActionMsg}
          </div>
        )}

        {/* Current Store Data Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="col-span-2 sm:col-span-1">
            <span className="text-[10px] font-semibold text-slate-500 uppercase block">Active Shop</span>
            <span className="font-bold text-slate-900 truncate block">{settings.shopName}</span>
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase block">Sales</span>
            <span className="font-bold text-slate-900 tabular-nums">{sales.length}</span>
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase block">Products</span>
            <span className="font-bold text-slate-900 tabular-nums">{products.length}</span>
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase block">Customers</span>
            <span className="font-bold text-slate-900 tabular-nums">{customers.length}</span>
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase block">Purchases</span>
            <span className="font-bold text-slate-900 tabular-nums">{purchases.length}</span>
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase block">Quotations</span>
            <span className="font-bold text-slate-900 tabular-nums">{quotations.length}</span>
          </div>
        </div>

        {/* Pending Cloud Recovery vs Local Browser */}
        {pendingLocalRecovery && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5">
            <div className="font-bold text-amber-950">
              Local Browser Data Found: "{pendingLocalRecovery.shopName}" ({pendingLocalRecovery.salesCount} Sales,{' '}
              {pendingLocalRecovery.productsCount} Products, {pendingLocalRecovery.customersCount} Customers,{' '}
              {pendingLocalRecovery.purchasesCount} Purchases)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={replaceCloudWithLocalRecovery}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors disabled:opacity-60"
              >
                Replace Cloud with Local Data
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
        )}

        {/* Protected Safety Vault Card */}
        {vaultRecoveryInfo && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-emerald-950">
              <History className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Protected Recovery Vault Found: "{vaultRecoveryInfo.shopName}"
                </div>
                <div className="text-[11px] text-emerald-800">
                  {vaultRecoveryInfo.salesCount} Sales, {vaultRecoveryInfo.productsCount} Products,{' '}
                  {vaultRecoveryInfo.customersCount} Customers, {vaultRecoveryInfo.purchasesCount} Purchases saved in this browser's safety vault.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={async () => {
                  await restoreFromVault('replace');
                  setCloudActionMsg('Protected Vault data restored!');
                  setTimeout(() => setCloudActionMsg(''), 4000);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors disabled:opacity-60"
              >
                Restore Vault &amp; Sync
              </button>
              <button
                type="button"
                disabled={cloudStatus === 'syncing'}
                onClick={async () => {
                  await restoreFromVault('merge');
                  setCloudActionMsg('Protected Vault data merged!');
                  setTimeout(() => setCloudActionMsg(''), 4000);
                }}
                className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                Merge Vault
              </button>
            </div>
          </div>
        )}

        {/* Gmail Auto-Backup Card */}
        <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700 shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  Gmail Auto-Backup (Full Shop Report + JSON Restore File)
                </h3>
                <p className="text-[11px] text-slate-600">
                  Automatically queues a complete backup email (Sales, Purchases, Stock, Ledgers &amp; JSON) after store updates for confirmation before sending.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openGmailBackupConfirm('Manual Backup from Settings')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Backup to Gmail</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Backup Recipient Gmail Address
              </label>
              <input
                type="email"
                value={gmailBackupPrefs.targetEmail}
                onChange={(e) => updateGmailBackupPrefs({ targetEmail: e.target.value })}
                placeholder="abdulkadir65724@gmail.com"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium"
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2.5 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={gmailBackupPrefs.autoBackupEnabled}
                  onChange={(e) =>
                    updateGmailBackupPrefs({ autoBackupEnabled: e.target.checked })
                  }
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                />
                <div>
                  <span className="font-bold text-slate-800 block">
                    Auto-Backup Prompt on Data Changes
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Notifies right after sales, purchases, expenses &amp; edits
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pt-1">
            <span>
              Session Gmail Permission:{' '}
              <strong className={gmailAuthorized ? 'text-emerald-700' : 'text-amber-700'}>
                {gmailAuthorized ? 'Authorized (Active)' : 'Authorize when sending backup'}
              </strong>
            </span>
            <span>
              {gmailBackupPrefs.lastBackupAt
                ? `Last sent: ${new Date(gmailBackupPrefs.lastBackupAt).toLocaleString()} → ${gmailBackupPrefs.lastBackupTargetEmail}`
                : 'No Gmail backup sent yet'}
            </span>
          </div>

          {gmailBackupSuccessMsg && (
            <div className="p-2.5 bg-emerald-100 border border-emerald-200 text-emerald-900 rounded-lg font-semibold">
              {gmailBackupSuccessMsg}
            </div>
          )}
          {gmailBackupError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg font-medium">
              {gmailBackupError}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Database className="w-4 h-4 text-slate-500" />
          <h3 className="text-xs font-bold text-slate-800">Cross-Link Copy/Paste Transfer &amp; JSON Backup</h3>
        </div>

        <p className="text-slate-500">
          {cloudUser
            ? `Signed in as ${cloudUser.email}. Every sale, purchase, product, customer, and quotation syncs automatically across links.`
            : 'If Google login popup is blocked or your data is open on another link tab, copy your shop data from the old link tab and paste it here directly.'}
        </p>

        {/* Direct Cross-Link Copy/Paste Transfer Box */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <textarea ref={transferExportRef} readOnly className="hidden" aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-slate-800 block">
                Instant Cross-Link Transfer (No Login Needed)
              </span>
              <span className="text-[11px] text-slate-500">
                Copy all data from the old link tab and paste it on the new link tab to recover immediately.
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyTransferCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors"
            >
              {copiedTransfer ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedTransfer ? 'Copied All Data!' : 'Copy All Shop Data (Transfer Code)'}</span>
            </button>
          </div>

          <div className="space-y-2">
            <textarea
              rows={3}
              value={transferPasteText}
              onChange={(e) => setTransferPasteText(e.target.value)}
              placeholder="Paste copied shop backup JSON here to restore everything..."
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[11px] font-mono"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              {transferStatus ? (
                <span
                  className={`text-[11px] font-semibold ${
                    transferStatus.type === 'success' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {transferStatus.text}
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Restoring updates your screen immediately and syncs to Cloud if signed in.
                </span>
              )}
              <button
                type="button"
                onClick={handleRestorePastedTransfer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Restore Data Now</span>
              </button>
            </div>
          </div>
        </div>

        {importStatus && (
          <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-lg font-medium">
            {importStatus}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* Export JSON */}
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download Backup (JSON)</span>
          </button>

          {/* Import JSON */}
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Restore Backup (JSON)</span>
            </button>
          </div>

          {/* Reset to Sample Retail Data */}
          <button
            type="button"
            onClick={() =>
              setConfirmModal({
                title: 'Load Sample Data',
                message: 'Load fresh sample retail store data? This will overwrite local adjustments.',
                confirmLabel: 'Load Sample Data',
                variant: 'warning',
                onConfirm: () => {
                  resetToSampleData();
                  setFormSettings(settings);
                },
              })
            }
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Load Sample Data</span>
          </button>
        </div>

        {/* Clear All Data */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="font-semibold text-slate-700 block">Clear All Store Records</span>
            <span className="text-[11px] text-slate-400">Removes all transactions, stock, and suppliers for a clean start.</span>
          </div>
          <button
            type="button"
            onClick={() =>
              setConfirmModal({
                title: 'Clear All Database Records',
                message: 'Are you sure you want to clear all data? This action cannot be undone.',
                confirmLabel: 'Clear Database',
                variant: 'danger',
                onConfirm: () => clearAllData(),
              })
            }
            className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold rounded-lg text-xs flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Database</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Proprietor or Sales Staff Modal */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingStaff
                  ? 'Edit Proprietor / Sales Staff'
                  : staffRole === 'admin'
                  ? 'Add Proprietor'
                  : 'Add Sales Staff'}
              </h3>
              <button
                type="button"
                onClick={() => setIsStaffModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStaff} className="p-5 space-y-3.5 text-xs">
              {staffError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
                  {staffError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Designation / Role *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStaffRole('admin')}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                      staffRole === 'admin'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Proprietor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffRole('cashier')}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                      staffRole === 'cashier'
                        ? 'bg-[#5cb85c] text-white border-[#5cb85c]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Sales Staff</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder={staffRole === 'admin' ? 'e.g. Tanvir Ahmed' : 'e.g. Rakib Hasan'}
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+880 17XX-XXXXXX"
                    value={staffPhone}
                    onChange={(e) => setStaffPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="staff@shop.com"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingStaff ? 'Save Changes' : 'Add Member'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  confirmModal.variant === 'danger'
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{confirmModal.title}</h3>
                <p className="text-xs text-slate-600 mt-1">{confirmModal.message}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(null);
                }}
                className={`px-4 py-2 text-white rounded-lg text-xs font-bold ${
                  confirmModal.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
