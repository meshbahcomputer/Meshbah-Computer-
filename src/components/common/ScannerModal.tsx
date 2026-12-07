import React, { useState } from 'react';
import {
  Barcode,
  Camera,
  CheckCircle2,
  Package,
  Plus,
  QrCode,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';

interface ScannerModalProps {
  onScan: (code: string, product?: Product) => void;
  onClose: () => void;
  isOpen?: boolean;
  title?: string;
}

export const ScannerModal: React.FC<ScannerModalProps> = ({ onScan, onClose, isOpen = true, title = 'Barcode & QR Code Scanner' }) => {
  if (isOpen === false) return null;
  const { products, formatMoney } = useApp();
  const [manualCode, setManualCode] = useState('');
  const [scannedMessage, setScannedMessage] = useState<string | null>(null);

  const handleManualScan = (codeToScan: string) => {
    const trimmed = codeToScan.trim();
    if (!trimmed) return;

    // Search product by barcode, sku, or serial
    const matched = products.find(
      (p) =>
        p.barcode.toLowerCase() === trimmed.toLowerCase() ||
        p.sku.toLowerCase() === trimmed.toLowerCase() ||
        (p.serialNumbers && p.serialNumbers.some((sn) => sn.toLowerCase() === trimmed.toLowerCase()))
    );

    if (matched) {
      setScannedMessage(`Detected: ${matched.name}`);
      setTimeout(() => {
        onScan(trimmed, matched);
        onClose();
      }, 500);
    } else {
      setScannedMessage(`Scanned: ${trimmed} (No direct catalog match)`);
      setTimeout(() => {
        onScan(trimmed);
        onClose();
      }, 500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-600 animate-pulse" />
            <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder simulation */}
        <div className="p-6 bg-slate-950 text-white flex flex-col items-center justify-center relative overflow-hidden min-h-[220px]">
          {/* Laser scanning beam animation */}
          <div className="w-64 h-36 border-2 border-indigo-400/80 rounded-xl relative flex items-center justify-center bg-indigo-950/20 shadow-inner">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-indigo-400" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-indigo-400" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-indigo-400" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-indigo-400" />

            {/* Red Laser Bar */}
            <div className="absolute inset-x-2 h-0.5 bg-rose-500 shadow-[0_0_8px_#f43f5e] animate-bounce" />

            <div className="text-center p-2 text-xs text-slate-300">
              <Barcode className="w-10 h-10 mx-auto text-slate-400 mb-1" />
              <span>Align Barcode or QR code within frame</span>
            </div>
          </div>

          {scannedMessage && (
            <div className="mt-3 px-3 py-1 bg-emerald-500/20 border border-emerald-500 text-emerald-300 text-xs font-semibold rounded-full flex items-center gap-1.5 animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{scannedMessage}</span>
            </div>
          )}
        </div>

        {/* Manual Barcode Gun / Keyboard Input */}
        <div className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              USB Barcode Gun Scanner / Manual Code Input:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                autoFocus
                placeholder="Scan with USB Gun or type Barcode / IMEI..."
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleManualScan(manualCode);
                  }
                }}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold"
              />
              <button
                type="button"
                onClick={() => handleManualScan(manualCode)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg"
              >
                Enter
              </button>
            </div>
          </div>

          {/* Quick Simulation Chips */}
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Quick Test Barcodes (Click to simulate scan):</span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
              {products.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleManualScan(p.barcode || p.sku)}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:border-indigo-300 border border-slate-200 rounded-lg text-slate-700 hover:text-indigo-900 transition-colors text-left flex items-center gap-1.5"
                >
                  <Barcode className="w-3 h-3 text-indigo-600" />
                  <span className="font-semibold truncate max-w-[140px]">{p.name}</span>
                  <span className="text-[10px] font-mono text-slate-400">({p.barcode})</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-semibold"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
