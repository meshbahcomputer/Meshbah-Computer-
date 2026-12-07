import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Building,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  MapPin,
  Package,
  Plus,
  Printer,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StockTransfer, StockTransferItem } from '../../types';

export const StockTransfersView: React.FC = () => {
  const { transfers, recordStockTransfer, branches, products, formatMoney } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingTransfer, setViewingTransfer] = useState<StockTransfer | null>(null);

  // New Transfer Form State
  const [fromBranchId, setFromBranchId] = useState(branches[0]?.id || '');
  const [toBranchId, setToBranchId] = useState(branches[1]?.id || branches[0]?.id || '');
  const [transferItems, setTransferItems] = useState<{
    productId: string;
    quantity: number;
    serialNumbersText?: string;
  }[]>([]);
  const [transferNote, setTransferNote] = useState('');
  const [formError, setFormError] = useState('');

  const filteredTransfers = useMemo(() => {
    return transfers.filter((t) => {
      const q = searchQuery.toLowerCase().trim();
      return (
        !q ||
        t.transferNo.toLowerCase().includes(q) ||
        t.fromBranchName.toLowerCase().includes(q) ||
        t.toBranchName.toLowerCase().includes(q) ||
        t.items.some((i) => i.productName.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q))
      );
    });
  }, [transfers, searchQuery]);

  const handleOpenNewTransfer = () => {
    setFromBranchId(branches[0]?.id || '');
    setToBranchId(branches[1]?.id || branches[0]?.id || '');
    setTransferItems([
      {
        productId: products[0]?.id || '',
        quantity: 1,
      },
    ]);
    setTransferNote('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleAddLine = () => {
    const p = products[0];
    if (!p) return;
    setTransferItems((prev) => [
      ...prev,
      {
        productId: p.id,
        quantity: 1,
      },
    ]);
  };

  const handleUpdateLine = (index: number, field: 'productId' | 'quantity' | 'serialNumbersText', val: any) => {
    setTransferItems((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          return { ...item, [field]: val };
        }
        return item;
      })
    );
  };

  const handleRemoveLine = (index: number) => {
    setTransferItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromBranchId || !toBranchId) {
      setFormError('Please select both Origin and Destination branches');
      return;
    }
    if (fromBranchId === toBranchId) {
      setFormError('Origin and Destination branch cannot be the same');
      return;
    }
    if (transferItems.length === 0) {
      setFormError('Please add at least one item to transfer');
      return;
    }

    const fromB = branches.find((b) => b.id === fromBranchId);
    const toB = branches.find((b) => b.id === toBranchId);

    const items: StockTransferItem[] = transferItems.map((line) => {
      const prod = products.find((p) => p.id === line.productId);
      const parsedSerials = (line.serialNumbersText || '')
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      return {
        productId: line.productId,
        productName: prod ? prod.name : 'Unknown Product',
        sku: prod ? prod.sku : 'SKU',
        quantity: Math.max(1, line.quantity),
        serialNumbers: parsedSerials.length > 0 ? parsedSerials : undefined,
      };
    });

    recordStockTransfer({
      fromBranch: fromBranchId,
      fromBranchName: fromB?.name || 'Origin Branch',
      toBranch: toBranchId,
      toBranchName: toB?.name || 'Destination Branch',
      date: new Date().toISOString(),
      items,
      status: 'Completed',
      note: transferNote.trim() || undefined,
      transferredBy: 'Store Manager',
    });

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-1">
            <ArrowRightLeft className="w-4 h-4" />
            <span>Multi-Branch &amp; Central Warehouse Logistics</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Stock Transfer &amp; Gate Pass Management
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Dispatch, route, and track stock transfers between central warehouses, main showrooms, and retail branch outlets.
          </p>
        </div>

        <button
          onClick={handleOpenNewTransfer}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Stock Transfer</span>
        </button>
      </div>

      {/* Branches List Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {branches.map((b) => (
          <div key={b.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-start gap-3">
            <div className={`p-2.5 rounded-xl ${b.isMain ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
              <Building className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xs text-slate-900 truncate">{b.name}</span>
                {b.isMain && (
                  <span className="text-[9px] font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded">
                    MAIN
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">{b.code}</div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">{b.location}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Search Input */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search transfers by Challan #, origin, destination or product..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Transfers Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Challan / Date</th>
                <th className="py-3 px-4 font-semibold">Origin Branch</th>
                <th className="py-3 px-4 font-semibold">Destination Branch</th>
                <th className="py-3 px-4 font-semibold">Items Transferred</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-center">Challan Pass</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransfers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No stock transfer records found.
                  </td>
                </tr>
              ) : (
                filteredTransfers.map((trf) => {
                  const totalUnits = trf.items.reduce((acc, i) => acc + i.quantity, 0);

                  return (
                    <tr key={trf.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-slate-900">{trf.transferNo}</div>
                        <div className="text-[11px] text-slate-500">
                          {new Date(trf.date).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">
                        {trf.fromBranchName}
                      </td>
                      <td className="py-3 px-4 font-medium text-indigo-700">
                        {trf.toBranchName}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">
                          {totalUnits} Units ({trf.items.length} Product SKU)
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {trf.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{trf.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setViewingTransfer(trf)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Challan</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Record Stock Transfer */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-indigo-600" />
                <span>Create Multi-Branch Stock Transfer</span>
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTransfer} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Source / From *</label>
                  <select
                    value={fromBranchId}
                    onChange={(e) => setFromBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Destination / To *</label>
                  <select
                    value={toBranchId}
                    onChange={(e) => setToBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Products to Transfer:</span>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-indigo-600 hover:text-indigo-800 text-[11px] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {transferItems.map((line, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                      <div className="flex items-center gap-2">
                        <select
                          value={line.productId}
                          onChange={(e) => handleUpdateLine(idx, 'productId', e.target.value)}
                          className="flex-1 px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (In Stock: {p.stock})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={line.quantity}
                          onChange={(e) => handleUpdateLine(idx, 'quantity', parseInt(e.target.value, 10) || 1)}
                          className="w-16 px-2 py-1 bg-white border border-slate-200 rounded text-xs text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          disabled={transferItems.length === 1}
                          className="text-slate-400 hover:text-rose-600 disabled:opacity-30 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        placeholder="Serial/IMEI numbers being moved (optional, comma-separated)..."
                        value={line.serialNumbersText || ''}
                        onChange={(e) => handleUpdateLine(idx, 'serialNumbersText', e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[11px] font-mono text-slate-700"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transfer Note / Delivery Instructions</label>
                <input
                  type="text"
                  placeholder="e.g. Courier via Sundarban, van driver name..."
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs"
                >
                  Record Transfer &amp; Issue Challan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW CHALLAN MODAL */}
      {viewingTransfer && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="no-print p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Delivery Challan / Gate Pass</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg text-xs flex items-center gap-1 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Gate Pass</span>
                </button>
                <button onClick={() => setViewingTransfer(null)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div id="printable-receipt" className="p-6 font-mono text-xs text-slate-900 bg-white space-y-4">
              <div className="text-center pb-3 border-b border-slate-300">
                <h1 className="text-base font-bold uppercase">STOCK TRANSFER DELIVERY CHALLAN</h1>
                <p className="text-[11px] text-slate-500">Official Internal Inventory Transit Pass</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] py-2 border-b border-slate-200">
                <div>
                  <span className="text-slate-400 block">CHALLAN NO:</span>
                  <span className="font-bold text-indigo-700">{viewingTransfer.transferNo}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">DATE:</span>
                  <span>{new Date(viewingTransfer.date).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">DISPATCHED FROM:</span>
                  <span className="font-semibold">{viewingTransfer.fromBranchName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">DESTINATION TO:</span>
                  <span className="font-semibold text-emerald-700">{viewingTransfer.toBranchName}</span>
                </div>
              </div>

              <div>
                <h3 className="font-bold mb-2">TRANSFERRED ITEMS:</h3>
                <div className="border border-slate-200 rounded overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-1.5 px-2">Item Name / SKU</th>
                        <th className="py-1.5 px-2 text-center">Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingTransfer.items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5 px-2">
                            <div className="font-semibold">{it.productName}</div>
                            <div className="text-[10px] text-slate-400">SKU: {it.sku}</div>
                            {it.serialNumbers && it.serialNumbers.length > 0 && (
                              <div className="text-[9px] text-indigo-700 font-mono mt-0.5">
                                Serials: {it.serialNumbers.join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="py-1.5 px-2 text-center font-bold">{it.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {viewingTransfer.note && (
                <div className="p-2 bg-slate-50 rounded text-[11px]">
                  <strong>Transit Instructions: </strong>
                  {viewingTransfer.note}
                </div>
              )}

              <div className="pt-8 grid grid-cols-2 text-center text-[10px] text-slate-500">
                <div className="border-t border-slate-300 pt-1">
                  Dispatched By (Signature)
                </div>
                <div className="border-t border-slate-300 pt-1">
                  Received &amp; Verified By
                </div>
              </div>
            </div>

            <div className="no-print p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setViewingTransfer(null)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
