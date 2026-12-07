import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  Mail,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isValidBackupEmail } from '../../services/gmailBackup';

export const GoogleLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    version="1.1"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

export const GmailBackupConfirmModal: React.FC = () => {
  const {
    isGmailBackupModalOpen,
    closeGmailBackupConfirm,
    gmailBackupPrefs,
    updateGmailBackupPrefs,
    gmailBackupTriggerReason,
    gmailAuthorized,
    cloudUser,
    authorizeGmailForBackup,
    confirmAndSendGmailBackup,
    gmailBackupSending,
    gmailBackupError,
    settings,
    sales,
    purchases,
    products,
    customers,
    suppliers,
    expenses,
    quotations,
  } = useApp();

  const [authBusy, setAuthBusy] = useState(false);

  if (!isGmailBackupModalOpen) return null;

  const targetValid = isValidBackupEmail(gmailBackupPrefs.targetEmail);

  const handleAuthorize = async () => {
    setAuthBusy(true);
    try {
      await authorizeGmailForBackup();
    } catch {
      // error shown via gmailBackupError
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Confirm Gmail Store Backup</h3>
              <p className="text-[11px] text-slate-300">
                Complete shop report &amp; full JSON restore file
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={gmailBackupSending}
            onClick={closeGmailBackupConfirm}
            className="text-slate-400 hover:text-white p-1 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Action Description */}
          <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-950 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Ready to send complete store backup email</span>
            </div>
            <p className="text-[11px] text-indigo-800">
              Trigger: <span className="font-semibold">{gmailBackupTriggerReason}</span> · Shop:{' '}
              <span className="font-semibold">{settings.shopName}</span>
            </p>
          </div>

          {/* Recipient & Sender */}
          <div className="space-y-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Backup Recipient Gmail Address *
              </label>
              <input
                type="email"
                value={gmailBackupPrefs.targetEmail}
                disabled={gmailBackupSending}
                onChange={(e) => updateGmailBackupPrefs({ targetEmail: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500/20"
              />
              {!targetValid && (
                <span className="text-[11px] text-rose-600 font-medium mt-1 block">
                  Enter a valid Gmail address (e.g. abdulkadir65724@gmail.com).
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div>
                <span className="text-[11px] text-slate-500 block">Gmail Sender Account</span>
                <span className="font-bold text-slate-800">
                  {cloudUser?.email || 'Not signed in yet'}
                </span>
              </div>
              {gmailAuthorized ? (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Gmail Ready</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-100 text-amber-800 font-bold text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Needs Session Auth</span>
                </span>
              )}
            </div>
          </div>

          {/* What will be sent */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-2">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <FileJson className="w-4 h-4 text-emerald-600" />
              <span>Data Included in This Email Backup</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-center">
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Sales</span>
                <span className="font-bold text-slate-900 tabular-nums">{sales.length}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Purchases</span>
                <span className="font-bold text-slate-900 tabular-nums">{purchases.length}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Products</span>
                <span className="font-bold text-slate-900 tabular-nums">{products.length}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Customers</span>
                <span className="font-bold text-slate-900 tabular-nums">{customers.length}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Suppliers</span>
                <span className="font-bold text-slate-900 tabular-nums">{suppliers.length}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Expenses</span>
                <span className="font-bold text-slate-900 tabular-nums">{expenses.length}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Quotations</span>
                <span className="font-bold text-slate-900 tabular-nums">{quotations.length}</span>
              </div>
              <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                <span className="text-[10px] text-emerald-700 block">Attachment</span>
                <span className="font-bold text-emerald-900">.JSON File</span>
              </div>
            </div>
          </div>

          {gmailBackupError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg font-medium">
              {gmailBackupError}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={gmailBackupSending || authBusy}
              onClick={closeGmailBackupConfirm}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-colors"
            >
              Cancel
            </button>

            {!gmailAuthorized ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleAuthorize}
                className="gsi-material-button inline-flex items-center gap-2.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-60"
              >
                <GoogleLogoSvg className="w-4 h-4 shrink-0" />
                <span>
                  {authBusy ? 'Connecting...' : 'Connect Gmail Account to Send'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={gmailBackupSending || !targetValid}
                onClick={confirmAndSendGmailBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs transition-colors disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {gmailBackupSending
                    ? 'Sending Backup...'
                    : `Confirm & Send to ${gmailBackupPrefs.targetEmail}`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
