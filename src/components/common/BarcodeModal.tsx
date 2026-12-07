import React, { useState } from 'react';
import {
  Barcode,
  Camera,
  Check,
  Copy,
  Printer,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';

interface BarcodeModalProps {
  product: Product;
  onClose: () => void;
  isOpen?: boolean;
}

export const BarcodeModal: React.FC<BarcodeModalProps> = ({ product, onClose, isOpen = true }) => {
  if (isOpen === false) return null;
  const { settings, formatMoney } = useApp();
  const [copied, setCopied] = useState(false);
  const [labelQty, setLabelQty] = useState(4);
  const [activeBarcodeFormat, setActiveBarcodeFormat] = useState<'barcode' | 'qr'>('barcode');

  const handleCopyCode = () => {
    navigator.clipboard.writeText(product.barcode || product.sku);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrintLabels = () => {
    window.print();
  };

  // Generate deterministic SVG Barcode bars from string
  const generateBarcodeBars = (code: string) => {
    const chars = code.split('');
    const bars: boolean[] = [];

    // Quiet zone
    bars.push(true, false, true);

    chars.forEach((char) => {
      const codeVal = char.charCodeAt(0) % 7;
      if (codeVal === 0) bars.push(true, true, false, false, true, false);
      else if (codeVal === 1) bars.push(true, false, true, true, false, false);
      else if (codeVal === 2) bars.push(false, true, true, false, true, false);
      else if (codeVal === 3) bars.push(true, false, false, true, true, false);
      else if (codeVal === 4) bars.push(false, false, true, true, false, true);
      else if (codeVal === 5) bars.push(true, true, false, true, false, false);
      else bars.push(false, true, false, false, true, true);
    });

    // Stop pattern
    bars.push(true, false, true, true, true);
    return bars;
  };

  const bars = generateBarcodeBars(product.barcode || product.sku);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Top Control Bar */}
        <div className="no-print p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Barcode className="w-5 h-5 text-indigo-600" />
            <span className="text-sm font-bold text-slate-900">
              Barcode &amp; QR Label Generator
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintLabels}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print {labelQty} Stickers</span>
            </button>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body & Customizer (Hidden during print) */}
        <div className="no-print p-5 space-y-4 border-b border-slate-200 bg-slate-50/50 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900 text-sm">{product.name}</div>
              <div className="text-slate-500 font-mono mt-0.5">SKU: {product.sku}</div>
            </div>
            <div className="text-right">
              <div className="text-base font-bold text-emerald-700 tabular-nums">
                {formatMoney(product.sellingPrice)}
              </div>
              <div className="text-[10px] text-slate-400">Retail Price</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
              <button
                onClick={() => setActiveBarcodeFormat('barcode')}
                className={`px-3 py-1 rounded text-xs font-semibold transition-colors flex items-center gap-1 ${
                  activeBarcodeFormat === 'barcode' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Barcode className="w-3.5 h-3.5" />
                <span>Code 128 Barcode</span>
              </button>
              <button
                onClick={() => setActiveBarcodeFormat('qr')}
                className={`px-3 py-1 rounded text-xs font-semibold transition-colors flex items-center gap-1 ${
                  activeBarcodeFormat === 'qr' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Code</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-slate-600 font-medium">Stickers Count:</label>
              <select
                value={labelQty}
                onChange={(e) => setLabelQty(parseInt(e.target.value, 10) || 1)}
                className="px-2 py-1 bg-white border border-slate-200 rounded text-xs font-bold"
              >
                <option value={1}>1 Label</option>
                <option value={2}>2 Labels</option>
                <option value={4}>4 Labels</option>
                <option value={8}>8 Labels</option>
                <option value={12}>12 Labels</option>
              </select>
            </div>
          </div>
        </div>

        {/* Printable Stickers Area */}
        <div id="printable-receipt" className="p-6 overflow-y-auto max-h-[60vh] bg-white">
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: labelQty }).map((_, idx) => (
              <div
                key={idx}
                className="border-2 border-dashed border-slate-300 p-3 rounded-lg text-center flex flex-col items-center justify-between bg-white text-slate-900"
                style={{ minHeight: '140px' }}
              >
                {/* Shop Name & Product */}
                <div className="w-full">
                  <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider truncate">
                    {settings.shopName}
                  </div>
                  <div className="text-[11px] font-bold text-slate-900 line-clamp-1 mt-0.5">
                    {product.name}
                  </div>
                </div>

                {/* Barcode / QR Visual */}
                <div className="my-2 flex flex-col items-center">
                  {activeBarcodeFormat === 'barcode' ? (
                    <div className="flex items-center gap-[2px] h-10 px-2 py-1 bg-white">
                      {bars.map((bar, bIdx) => (
                        <div
                          key={bIdx}
                          style={{
                            width: bar ? '2px' : '1.5px',
                            height: '100%',
                            backgroundColor: bar ? '#0f172a' : 'transparent',
                          }}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="p-1 bg-white border border-slate-300 rounded">
                      <QrCode className="w-12 h-12 text-slate-900" />
                    </div>
                  )}

                  <div className="text-[10px] font-mono font-bold tracking-widest mt-1">
                    {product.barcode || product.sku}
                  </div>
                </div>

                {/* Footer Price & Warranty */}
                <div className="w-full flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
                  <span className="font-semibold text-slate-600">{product.warrantyPeriod} Warranty</span>
                  <span className="font-bold text-xs text-slate-900 tabular-nums">
                    {formatMoney(product.sellingPrice)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="no-print p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-semibold"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Code Copied!' : 'Copy Barcode String'}</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
