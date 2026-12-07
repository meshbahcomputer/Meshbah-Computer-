import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  Minus,
  Package,
  Phone,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, Purchase, PurchaseItem, Supplier } from '../../types';

interface StagedPurchaseLine {
  productId: string;
  productName: string;
  sku: string;
  brandName: string;
  currentStock: number;
  unitCost: number;
  sellingPrice: number;
  quantity: number;
  subtotal: number;
  note: string;
}

const WARRANTY_OPTIONS = [
  'None',
  '7 Days Replacement',
  '1 Month',
  '3 Months',
  '6 Months',
  '1 Year',
  '2 Years Official',
  '3 Years Official',
  '5 Years',
  'Lifetime',
];

export const PurchasesView: React.FC = () => {
  const {
    purchases,
    suppliers,
    products,
    categories,
    brands,
    setActiveTab,
    recordPurchase,
    addProduct,
    addSupplier,
    updateSupplier,
    recordSupplierPayment,
    formatMoney,
  } = useApp();

  // Workspace Mode: 'new' (blue purchase entry) vs 'list' (Purchase Orders & Suppliers Directory)
  const [viewMode, setViewMode] = useState<'new' | 'list'>('new');
  const [subTab, setSubTab] = useState<'invoices' | 'suppliers'>('invoices');

  // Top Product Search & Staging State
  const [productSearch, setProductSearch] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [stagedProduct, setStagedProduct] = useState<Product | null>(null);
  const [stagedQty, setStagedQty] = useState<number>(1);
  const [stagedCost, setStagedCost] = useState<string>('');
  const [stagedSellPrice, setStagedSellPrice] = useState<string>('');
  const [stagingError, setStagingError] = useState<string>('');

  const productSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        productSearchRef.current &&
        !productSearchRef.current.contains(event.target as Node)
      ) {
        setIsProductDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Purchase Cart Line Items
  const [purchaseLines, setPurchaseLines] = useState<StagedPurchaseLine[]>([]);

  // Bottom Purchase Checkout Form State
  const [purchaseSupplierId, setPurchaseSupplierId] = useState<string>('');
  const [invoiceNumberInput, setInvoiceNumberInput] = useState<string>('');
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [paymentInput, setPaymentInput] = useState<string>('0');
  const [purchaseNotes, setPurchaseNotes] = useState<string>('');
  const [purchaseDate, setPurchaseDate] = useState<string>(
    () => new Date().toISOString().split('T')[0]
  );
  const [purchasePaymentMethod, setPurchasePaymentMethod] =
    useState<Purchase['paymentMethod']>('Cash');
  const [purchaseError, setPurchaseError] = useState<string>('');
  const [lastCreatedPurchase, setLastCreatedPurchase] = useState<Purchase | null>(null);

  // Quick Add Product Modal State (no Supplier field)
  const [isQuickProductOpen, setIsQuickProductOpen] = useState(false);
  const [qpName, setQpName] = useState('');
  const [qpModel, setQpModel] = useState('');
  const [qpBuyPrice, setQpBuyPrice] = useState('');
  const [qpSellPrice, setQpSellPrice] = useState('');
  const [qpWarranty, setQpWarranty] = useState('1 Year');
  const [qpError, setQpError] = useState('');

  // List & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('all');

  // Supplier & View Modals State
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [payingSupplier, setPayingSupplier] = useState<Supplier | null>(null);
  const [viewingPurchase, setViewingPurchase] = useState<Purchase | null>(null);
  const [viewingSupplierGoods, setViewingSupplierGoods] = useState<Supplier | null>(null);
  const [supplierGoodsTab, setSupplierGoodsTab] = useState<'summary' | 'log' | 'invoices'>('summary');
  const [supplierGoodsSearch, setSupplierGoodsSearch] = useState('');

  // Supplier Form state
  const [supplierFormName, setSupplierFormName] = useState('');
  const [supplierFormPhone, setSupplierFormPhone] = useState('');
  const [supplierFormEmail, setSupplierFormEmail] = useState('');
  const [supplierFormAddress, setSupplierFormAddress] = useState('');
  const [supplierFormDue, setSupplierFormDue] = useState('0');
  const [supplierFormNotes, setSupplierFormNotes] = useState('');
  const [supplierError, setSupplierError] = useState('');

  // Supplier Pay Modal state
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payNote, setPayNote] = useState('');

  // Filtered products for searchable dropdown (includes out-of-stock products for restocking)
  const matchingProducts = useMemo(() => {
    const q = productSearch.toLowerCase().trim();
    if (!q) return products.slice(0, 15);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.model && p.model.toLowerCase().includes(q)) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [products, productSearch]);

  // Purchase Totals
  const subtotal = useMemo(() => {
    return purchaseLines.reduce((acc, line) => acc + line.subtotal, 0);
  }, [purchaseLines]);

  const discountAmount = useMemo(() => {
    const val = parseFloat(discountInput) || 0;
    return Math.min(subtotal, Math.max(0, val));
  }, [subtotal, discountInput]);

  const netPayable = useMemo(() => {
    return Math.max(0, subtotal - discountAmount);
  }, [subtotal, discountAmount]);

  const paidAmount = useMemo(() => {
    if (paymentInput.trim() === '') return 0;
    const val = parseFloat(paymentInput);
    return isNaN(val) ? 0 : Math.max(0, val);
  }, [paymentInput]);

  const dueAmount = useMemo(() => {
    return Math.max(0, netPayable - paidAmount);
  }, [netPayable, paidAmount]);

  // Filtered Purchases for List view
  const filteredPurchases = useMemo(() => {
    return purchases.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        p.invoiceNo.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q) ||
        p.items.some(
          (i) => i.productName.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)
        );

      const matchesSupplier = supplierFilter === 'all' || p.supplierId === supplierFilter;
      return matchesSearch && matchesSupplier;
    });
  }, [purchases, searchQuery, supplierFilter]);

  // Filtered Suppliers for List view
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      const q = searchQuery.toLowerCase();
      return (
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q)
      );
    });
  }, [suppliers, searchQuery]);

  // Aggregate all purchased items for a given supplier
  const getSupplierGoodsData = (supplier: Supplier) => {
    const supNameLower = supplier.name.trim().toLowerCase();
    const supplierPurchases = purchases
      .filter(
        (p) =>
          p.supplierId === supplier.id ||
          (p.supplierName && p.supplierName.trim().toLowerCase() === supNameLower)
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const productById = new Map<string, Product>();
    const productBySku = new Map<string, Product>();
    products.forEach((p) => {
      productById.set(p.id, p);
      if (p.sku) productBySku.set(p.sku.toLowerCase(), p);
    });

    const summaryMap = new Map<
      string,
      {
        key: string;
        productName: string;
        model?: string;
        sku: string;
        totalQty: number;
        totalSpent: number;
        lastUnitCost: number;
        lastPurchaseDate?: string;
        invoiceNos: string[];
        currentStock?: number;
      }
    >();

    const itemLog: {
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
    }[] = [];

    let totalUnitsBought = 0;

    supplierPurchases.forEach((po) => {
      po.items.forEach((item, idx) => {
        const matchedProd =
          productById.get(item.productId) ||
          (item.sku ? productBySku.get(item.sku.toLowerCase()) : undefined);
        const key = item.productId || item.sku || item.productName.toLowerCase();

        totalUnitsBought += item.quantity;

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
        });

        const existing = summaryMap.get(key);
        if (existing) {
          existing.totalQty += item.quantity;
          existing.totalSpent += item.subtotal;
          if (!existing.invoiceNos.includes(po.invoiceNo)) {
            existing.invoiceNos.push(po.invoiceNo);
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
            productName: item.productName,
            model: matchedProd?.model,
            sku: item.sku,
            totalQty: item.quantity,
            totalSpent: item.subtotal,
            lastUnitCost: item.unitCost,
            lastPurchaseDate: po.date,
            invoiceNos: [po.invoiceNo],
            currentStock: matchedProd?.stock,
          });
        }
      });
    });

    products
      .filter((p) => p.supplierId === supplier.id)
      .forEach((p) => {
        const alreadyPresent =
          summaryMap.has(p.id) ||
          Array.from(summaryMap.values()).some(
            (g) => g.sku && p.sku && g.sku.toLowerCase() === p.sku.toLowerCase()
          );
        if (!alreadyPresent) {
          summaryMap.set(p.id, {
            key: p.id,
            productName: p.name,
            model: p.model,
            sku: p.sku,
            totalQty: 0,
            totalSpent: 0,
            lastUnitCost: p.buyingPrice,
            invoiceNos: [],
            currentStock: p.stock,
          });
        }
      });

    const summaryList = Array.from(summaryMap.values()).sort((a, b) => b.totalQty - a.totalQty);

    return {
      supplierPurchases,
      summaryList,
      itemLog,
      uniqueItemsCount: summaryList.length,
      totalUnitsBought,
    };
  };

  // Select a product into staging bar
  const handleSelectProduct = (product: Product) => {
    setStagedProduct(product);
    setProductSearch(product.name);
    setStagedQty(1);
    setStagedCost(product.buyingPrice > 0 ? product.buyingPrice.toString() : '');
    setStagedSellPrice(product.sellingPrice > 0 ? product.sellingPrice.toString() : '');
    setIsProductDropdownOpen(false);
    setStagingError('');
  };

  // Add staged product to Purchase Table
  const handleAddStagedItem = () => {
    if (!stagedProduct) {
      setStagingError('Please select a product first.');
      return;
    }

    const parsedCost = parseFloat(stagedCost);
    const unitCost = isNaN(parsedCost) ? stagedProduct.buyingPrice : Math.max(0, parsedCost);
    const parsedSell = parseFloat(stagedSellPrice);
    const sellingPrice = isNaN(parsedSell)
      ? stagedProduct.sellingPrice
      : Math.max(0, parsedSell);
    const qty = Math.max(1, stagedQty || 1);

    setPurchaseLines((prev) => {
      const existingIdx = prev.findIndex((line) => line.productId === stagedProduct.id);
      if (existingIdx >= 0) {
        return prev.map((line, idx) => {
          if (idx !== existingIdx) return line;
          const nextQty = line.quantity + qty;
          return {
            ...line,
            quantity: nextQty,
            unitCost,
            sellingPrice,
            subtotal: nextQty * unitCost,
          };
        });
      }

      const newLine: StagedPurchaseLine = {
        productId: stagedProduct.id,
        productName: stagedProduct.name,
        sku: stagedProduct.sku,
        brandName: stagedProduct.brandName,
        currentStock: stagedProduct.stock,
        unitCost,
        sellingPrice,
        quantity: qty,
        subtotal: qty * unitCost,
        note: '',
      };
      return [...prev, newLine];
    });

    setStagedProduct(null);
    setProductSearch('');
    setStagedQty(1);
    setStagedCost('');
    setStagedSellPrice('');
    setStagingError('');
    setLastCreatedPurchase(null);
  };

  // Inline Table Row Edits
  const handleLineCostChange = (idx: number, val: string) => {
    const unitCost = Math.max(0, parseFloat(val) || 0);
    setPurchaseLines((prev) =>
      prev.map((line, i) =>
        i === idx ? { ...line, unitCost, subtotal: line.quantity * unitCost } : line
      )
    );
  };

  const handleLineQtyChange = (idx: number, val: string) => {
    const qty = Math.max(1, parseInt(val, 10) || 1);
    setPurchaseLines((prev) =>
      prev.map((line, i) =>
        i === idx ? { ...line, quantity: qty, subtotal: qty * line.unitCost } : line
      )
    );
  };

  const handleLineNoteChange = (idx: number, note: string) => {
    setPurchaseLines((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, note } : line))
    );
  };

  const handleRemoveLine = (idx: number) => {
    setPurchaseLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleResetPurchaseForm = () => {
    setPurchaseLines([]);
    setStagedProduct(null);
    setProductSearch('');
    setStagedQty(1);
    setStagedCost('');
    setStagedSellPrice('');
    setInvoiceNumberInput('');
    setDiscountInput('0');
    setPaymentInput('0');
    setPurchaseNotes('');
    setStagingError('');
    setPurchaseError('');
  };

  // Quick Add Product Submit (No Supplier input)
  const handleSaveQuickProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qpName.trim()) {
      setQpError('Product name is required.');
      return;
    }
    const buy = parseFloat(qpBuyPrice) || 0;
    const sell = parseFloat(qpSellPrice) || 0;
    if (sell < 0 || buy < 0) {
      setQpError('Prices cannot be negative.');
      return;
    }

    const defaultCat = categories[0] || { id: 'cat-1', name: 'Accessories' };
    const defaultBrand = brands[0] || { id: 'br-1', name: 'Generic' };

    const created = addProduct({
      name: qpName.trim(),
      model: qpModel.trim() || undefined,
      sku: `SKU-${Math.floor(10000 + Math.random() * 90000)}`,
      barcode: `${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      brandId: defaultBrand.id,
      brandName: defaultBrand.name,
      categoryId: defaultCat.id,
      categoryName: defaultCat.name,
      supplierId: '',
      supplierName: '',
      buyingPrice: buy,
      sellingPrice: sell,
      stock: 0,
      minStockAlert: 3,
      warrantyPeriod: qpWarranty,
    });

    handleSelectProduct(created);
    setIsQuickProductOpen(false);
    setQpName('');
    setQpModel('');
    setQpBuyPrice('');
    setQpSellPrice('');
    setQpWarranty('1 Year');
    setQpError('');
  };

  // Submit Purchase Order
  const handleSubmitPurchase = (e: React.FormEvent) => {
    e.preventDefault();

    if (purchaseLines.length === 0) {
      setPurchaseError('Please add at least one product item before submitting.');
      return;
    }

    if (!purchaseSupplierId) {
      setPurchaseError('Please select a supplier before submitting.');
      return;
    }

    const supplier = suppliers.find((s) => s.id === purchaseSupplierId);
    if (!supplier) {
      setPurchaseError('Selected supplier not found.');
      return;
    }

    setPurchaseError('');

    const items: PurchaseItem[] = purchaseLines.map((line) => ({
      productId: line.productId,
      productName: line.productName,
      sku: line.sku,
      quantity: line.quantity,
      unitCost: line.unitCost,
      sellingPrice: line.sellingPrice > 0 ? line.sellingPrice : undefined,
      subtotal: line.subtotal,
      note: line.note.trim() || undefined,
    }));

    const isoDate = purchaseDate
      ? new Date(`${purchaseDate}T12:00:00`).toISOString()
      : new Date().toISOString();

    const status: Purchase['status'] = dueAmount <= 0.01 ? 'Received' : 'Partial';

    const recorded = recordPurchase({
      invoiceNo: invoiceNumberInput.trim() || undefined,
      supplierId: supplier.id,
      supplierName: supplier.name,
      date: isoDate,
      items,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      totalAmount: netPayable,
      paidAmount,
      dueAmount,
      paymentMethod: dueAmount >= netPayable && paidAmount === 0 ? 'Credit' : purchasePaymentMethod,
      status,
      notes: purchaseNotes.trim() || undefined,
    });

    setLastCreatedPurchase(recorded);
    handleResetPurchaseForm();
  };

  // Open Add Supplier Modal
  const handleOpenAddSupplier = () => {
    setEditingSupplier(null);
    setSupplierFormName('');
    setSupplierFormPhone('');
    setSupplierFormEmail('');
    setSupplierFormAddress('');
    setSupplierFormDue('0');
    setSupplierFormNotes('');
    setSupplierError('');
    setIsSupplierModalOpen(true);
  };

  // Open Edit Supplier Modal
  const handleOpenEditSupplier = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setSupplierFormName(supplier.name);
    setSupplierFormPhone(supplier.phone);
    setSupplierFormEmail(supplier.email || '');
    setSupplierFormAddress(supplier.address);
    setSupplierFormDue(supplier.dueAmount.toString());
    setSupplierFormNotes(supplier.notes || '');
    setSupplierError('');
    setIsSupplierModalOpen(true);
  };

  // Save Supplier
  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierFormName.trim()) {
      setSupplierError('Supplier Name is required');
      return;
    }
    if (!supplierFormPhone.trim()) {
      setSupplierError('Supplier Phone number is required');
      return;
    }

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, {
        name: supplierFormName.trim(),
        phone: supplierFormPhone.trim(),
        email: supplierFormEmail.trim() || undefined,
        address: supplierFormAddress.trim(),
        dueAmount: parseFloat(supplierFormDue) || 0,
        notes: supplierFormNotes.trim() || undefined,
      });
    } else {
      const created = addSupplier({
        name: supplierFormName.trim(),
        phone: supplierFormPhone.trim(),
        email: supplierFormEmail.trim() || undefined,
        address: supplierFormAddress.trim(),
        dueAmount: parseFloat(supplierFormDue) || 0,
        notes: supplierFormNotes.trim() || undefined,
      });
      setPurchaseSupplierId(created.id);
    }

    setIsSupplierModalOpen(false);
  };

  // Handle Pay Supplier Submit
  const handlePaySupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingSupplier) return;
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) return;

    recordSupplierPayment(payingSupplier.id, amount, payMethod, payNote);
    setPayingSupplier(null);
    setPayAmount('');
    setPayNote('');
  };

  return (
    <div className="pb-12">
      {viewMode === 'new' ? (
        /* Classic Blue Purchase Workspace */
        <div className="bg-[#235789] text-white rounded-xl shadow-md border border-[#1a436b] p-4 sm:p-6 space-y-5">
          {/* Top Bar: Home / Purchase List / Clear */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded shadow-xs transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('list');
                  setSubTab('invoices');
                }}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded shadow-xs transition-colors"
              >
                Purchase List
              </button>
              <button
                type="button"
                onClick={handleResetPurchaseForm}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-white text-slate-700 text-xs font-semibold rounded shadow-xs transition-colors"
                title="Reset Purchase Form"
              >
                Clear
              </button>
            </div>

            <div className="text-xs text-blue-100 font-medium">
              Purchase Items:{' '}
              <strong className="text-white tabular-nums">{purchaseLines.length}</strong>
            </div>
          </div>

          {lastCreatedPurchase && (
            <div className="max-w-5xl mx-auto p-3 bg-emerald-900/60 border border-emerald-300/60 rounded-lg text-xs text-emerald-50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  Purchase <strong>{lastCreatedPurchase.invoiceNo}</strong> recorded for{' '}
                  <strong>{lastCreatedPurchase.supplierName}</strong> — Total:{' '}
                  <strong className="tabular-nums">
                    {formatMoney(lastCreatedPurchase.totalAmount)}
                  </strong>
                  , Paid:{' '}
                  <strong className="tabular-nums">
                    {formatMoney(lastCreatedPurchase.paidAmount)}
                  </strong>
                  {lastCreatedPurchase.dueAmount > 0 && (
                    <>
                      , Due:{' '}
                      <strong className="tabular-nums">
                        {formatMoney(lastCreatedPurchase.dueAmount)}
                      </strong>
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewMode('list');
                  setSubTab('invoices');
                }}
                className="px-2.5 py-1 bg-white text-emerald-900 font-semibold rounded text-[11px] hover:bg-emerald-50"
              >
                View Purchase List
              </button>
            </div>
          )}

          {/* Full-Width Product Selector ("Select Product name...") + Green '+' */}
          <div className="max-w-5xl mx-auto relative" ref={productSearchRef}>
            <div className="flex items-stretch shadow-sm rounded-xl overflow-visible">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={productSearch}
                  onFocus={() => setIsProductDropdownOpen(true)}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setStagedProduct(null);
                    setIsProductDropdownOpen(true);
                  }}
                  placeholder="Select Product name..."
                  className="w-full h-11 px-4 bg-white text-slate-900 text-sm sm:text-base placeholder:text-slate-400 rounded-l-xl border-0 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                />

                {isProductDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 max-h-64 overflow-y-auto z-40 divide-y divide-slate-100">
                    {matchingProducts.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        No matching products found. Click the green <strong>+</strong> button to add a new product.
                      </div>
                    ) : (
                      matchingProducts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectProduct(p)}
                          className="w-full text-left px-4 py-2.5 flex items-center justify-between text-xs hover:bg-indigo-50 transition-colors"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="font-bold text-slate-900 truncate">{p.name}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {p.sku} · {p.brandName} · Stock: {p.stock}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-bold text-slate-800 tabular-nums">
                              Buy: {formatMoney(p.buyingPrice)}
                            </div>
                            <div className="text-[11px] text-indigo-700 font-semibold tabular-nums">
                              Sell: {formatMoney(p.sellingPrice)}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsQuickProductOpen(true)}
                className="px-4 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold rounded-r-xl flex items-center justify-center transition-colors shrink-0"
                title="Quick Add New Product"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Centered Quantity, Price, Sales Price & + Add Item Controls */}
          <div className="flex flex-wrap items-end justify-center gap-3 sm:gap-4">
            {/* Quantity Stepper */}
            <div>
              <label className="block text-xs font-semibold text-white text-center mb-1">
                Quantity:
              </label>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setStagedQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-9 bg-[#d9534f] hover:bg-[#c9302c] text-white rounded-l flex items-center justify-center transition-colors"
                  title="Decrease Quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  value={stagedQty}
                  onChange={(e) => setStagedQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-14 h-9 bg-white text-slate-900 text-center text-sm font-bold tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setStagedQty((q) => q + 1)}
                  className="w-8 h-9 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-r flex items-center justify-center transition-colors"
                  title="Increase Quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Buying Price */}
            <div>
              <label className="block text-xs font-semibold text-white text-center mb-1">
                Price:
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Price"
                value={stagedCost}
                onChange={(e) => setStagedCost(e.target.value)}
                className="w-36 h-9 px-3 bg-white text-slate-900 rounded text-xs sm:text-sm font-semibold tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              />
            </div>

            {/* Sales Price */}
            <div>
              <label className="block text-xs font-semibold text-white text-center mb-1">
                Sales Price:
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Sales Price"
                value={stagedSellPrice}
                onChange={(e) => setStagedSellPrice(e.target.value)}
                className="w-36 h-9 px-3 bg-white text-slate-900 rounded text-xs sm:text-sm font-semibold tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              />
            </div>

            {/* + Add Item */}
            <div>
              <button
                type="button"
                onClick={handleAddStagedItem}
                className="h-9 px-4 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold text-xs rounded shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Item</span>
              </button>
            </div>
          </div>

          {stagingError && (
            <div className="max-w-3xl mx-auto p-2 bg-rose-900/70 border border-rose-300/60 rounded text-xs text-rose-100 flex items-center justify-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{stagingError}</span>
            </div>
          )}

          {/* Full-Width Purchase Items Table */}
          <div className="bg-[#f4f6f9] text-slate-900 rounded border border-slate-300 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#eef1f5] border-b border-slate-300 text-slate-800 font-bold">
                  <th className="py-2.5 px-3 w-12 border-r border-slate-200">#</th>
                  <th className="py-2.5 px-3 border-r border-slate-200 min-w-[220px]">Name</th>
                  <th className="py-2.5 px-3 w-28 border-r border-slate-200">Price</th>
                  <th className="py-2.5 px-3 w-24 border-r border-slate-200">Quantity</th>
                  <th className="py-2.5 px-3 w-32 border-r border-slate-200">Total</th>
                  <th className="py-2.5 px-3 min-w-[180px] border-r border-slate-200">Note</th>
                  <th className="py-2.5 px-3 w-16 text-center">###</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {purchaseLines.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-4 px-3 text-center text-slate-400 text-xs">
                      Select a product above and click &quot;Add Item&quot; to add stock
                    </td>
                  </tr>
                ) : (
                  purchaseLines.map((line, idx) => (
                    <tr key={line.productId} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-bold text-slate-600 border-r border-slate-200 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200">
                        <div className="font-bold text-slate-900">{line.productName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {line.sku} · {line.brandName} · Current Stock: {line.currentStock} · Sell:{' '}
                          {formatMoney(line.sellingPrice)}
                        </div>
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={line.unitCost}
                          onChange={(e) => handleLineCostChange(idx, e.target.value)}
                          className="w-24 px-2 py-1 border border-slate-300 rounded text-xs font-semibold tabular-nums bg-white"
                        />
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200">
                        <input
                          type="number"
                          min="1"
                          value={line.quantity}
                          onChange={(e) => handleLineQtyChange(idx, e.target.value)}
                          className="w-16 px-2 py-1 border border-slate-300 rounded text-xs font-bold text-center tabular-nums bg-white"
                        />
                      </td>
                      <td className="py-2 px-3 font-bold text-slate-900 border-r border-slate-200 tabular-nums">
                        {formatMoney(line.subtotal)}
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200">
                        <input
                          type="text"
                          placeholder="Item note / serials"
                          value={line.note}
                          onChange={(e) => handleLineNoteChange(idx, e.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-[11px] bg-white"
                        />
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors"
                          title="Remove Item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}

                {/* Total Summary Row */}
                <tr className="bg-[#f4f6f9] border-t border-slate-300 font-bold text-slate-900">
                  <td className="py-2.5 px-3 border-r border-slate-200">Total:</td>
                  <td className="py-2.5 px-3 border-r border-slate-200 text-slate-500 font-normal">
                    {purchaseLines.length > 0
                      ? `${purchaseLines.reduce((s, l) => s + l.quantity, 0)} unit(s)`
                      : ''}
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-200" />
                  <td className="py-2.5 px-3 border-r border-slate-200" />
                  <td className="py-2.5 px-3 border-r border-slate-200 font-extrabold text-slate-900 tabular-nums">
                    {subtotal.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-200 text-[11px] font-normal text-slate-600">
                    {discountAmount > 0 ? `Net Payable: ${formatMoney(netPayable)}` : ''}
                  </td>
                  <td className="py-2.5 px-3" />
                </tr>
              </tbody>
            </table>
          </div>

          {/* Crisp Horizontal Divider */}
          <hr className="border-t border-white/40" />

          {/* Bottom Supplier, Invoice, Payment, Note, Date & Submit */}
          <form onSubmit={handleSubmitPurchase} className="space-y-4">
            {/* Select Supplier + Green '+' */}
            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Select Supplier
              </label>
              <div className="flex items-center gap-2 max-w-md">
                <select
                  value={purchaseSupplierId}
                  onChange={(e) => {
                    setPurchaseSupplierId(e.target.value);
                    setPurchaseError('');
                  }}
                  className="flex-1 h-9 px-3 bg-white text-slate-900 rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                >
                  <option value="">-- Select Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.phone})
                      {s.dueAmount > 0 ? ` — Due: ${formatMoney(s.dueAmount)}` : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleOpenAddSupplier}
                  className="w-9 h-9 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-lg flex items-center justify-center shadow-xs transition-colors shrink-0"
                  title="Add New Supplier"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Row: Invoice Number, Discount, Payment, Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Invoice Number:
                </label>
                <input
                  type="text"
                  placeholder="Invoice Number"
                  value={invoiceNumberInput}
                  onChange={(e) => setInvoiceNumberInput(e.target.value)}
                  className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Discount:
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-white">
                    Payment:{' '}
                    {netPayable > 0 && (
                      <span className="font-normal text-blue-100">
                        (Net: {formatMoney(netPayable)})
                      </span>
                    )}
                  </label>
                  {netPayable > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentInput(netPayable.toFixed(2))}
                      className="text-[10px] font-bold bg-white/20 hover:bg-white/30 text-white px-1.5 py-0.5 rounded transition-colors"
                    >
                      Pay Full
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={paymentInput}
                  onChange={(e) => setPaymentInput(e.target.value)}
                  className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1">Note:</label>
                <input
                  type="text"
                  placeholder="Write note"
                  value={purchaseNotes}
                  onChange={(e) => setPurchaseNotes(e.target.value)}
                  className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                />
              </div>
            </div>

            {/* Bottom Row: Payment Mode + Due Indicator (left) | Date + Submit (right) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Payment Mode:
                </label>
                <select
                  value={purchasePaymentMethod}
                  onChange={(e) =>
                    setPurchasePaymentMethod(e.target.value as Purchase['paymentMethod'])
                  }
                  className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Card">Card</option>
                  <option value="Credit">Credit (Full Due)</option>
                </select>
              </div>

              <div className="flex items-center h-9">
                {netPayable > 0 && dueAmount > 0.01 && (
                  <span className="text-[11px] bg-amber-400 text-slate-950 font-bold px-2.5 py-1 rounded tabular-nums">
                    Due to Supplier: {formatMoney(dueAmount)}
                  </span>
                )}
                {netPayable > 0 && dueAmount <= 0.01 && (
                  <span className="text-[11px] bg-emerald-400 text-slate-950 font-bold px-2.5 py-1 rounded">
                    Fully Paid
                  </span>
                )}
              </div>

              <div className="lg:col-span-2 flex flex-wrap sm:flex-nowrap items-end gap-3 justify-end">
                <div className="flex-1 sm:max-w-[240px]">
                  <label className="block text-xs font-semibold text-white mb-1">Date:</label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                  />
                </div>

                <button
                  type="submit"
                  className="h-9 px-6 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold text-xs rounded shadow-sm transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Submit</span>
                </button>
              </div>
            </div>

            {purchaseError && (
              <div className="p-2.5 bg-rose-900/80 border border-rose-300/60 rounded text-xs text-rose-100 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{purchaseError}</span>
              </div>
            )}
          </form>
        </div>
      ) : (
        /* PURCHASE LIST & SUPPLIERS DIRECTORY VIEW */
        <div className="space-y-6">
          {/* Top Controls Banner */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Purchase List &amp; Supplier Management
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                View recorded stock purchases and track supplier accounts and payable dues
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setSubTab('invoices')}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    subTab === 'invoices'
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Purchase Orders ({purchases.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('suppliers')}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    subTab === 'suppliers'
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Suppliers ({suppliers.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setViewMode('new')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#235789] hover:bg-[#1a436b] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Purchase</span>
              </button>

              {subTab === 'suppliers' && (
                <button
                  type="button"
                  onClick={handleOpenAddSupplier}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Supplier</span>
                </button>
              )}
            </div>
          </div>

          {/* SUB-VIEW 1: PURCHASE INVOICES */}
          {subTab === 'invoices' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search invoice #, supplier, or product..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto text-xs">
                  <span className="text-slate-500 whitespace-nowrap">Filter Supplier:</span>
                  <select
                    value={supplierFilter}
                    onChange={(e) => setSupplierFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none"
                  >
                    <option value="all">All Suppliers</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Invoice No</th>
                      <th className="py-3 px-4 font-semibold">Date</th>
                      <th className="py-3 px-4 font-semibold">Supplier</th>
                      <th className="py-3 px-4 font-semibold">Items Purchased</th>
                      <th className="py-3 px-4 font-semibold text-right">Total Bill</th>
                      <th className="py-3 px-4 font-semibold text-right">Paid</th>
                      <th className="py-3 px-4 font-semibold text-right">Due Balance</th>
                      <th className="py-3 px-4 font-semibold text-center">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPurchases.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-400">
                          No purchase orders found.
                        </td>
                      </tr>
                    ) : (
                      filteredPurchases.map((purchase) => (
                        <tr key={purchase.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                            {purchase.invoiceNo}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {new Date(purchase.date).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {purchase.supplierName}
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                            {purchase.items
                              .map((i) => `${i.productName} (x${i.quantity})`)
                              .join(', ')}
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                            {formatMoney(purchase.totalAmount)}
                          </td>
                          <td className="py-3 px-4 text-right text-emerald-700 font-medium tabular-nums">
                            {formatMoney(purchase.paidAmount)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {purchase.dueAmount > 0 ? (
                              <span className="font-bold text-rose-600">
                                {formatMoney(purchase.dueAmount)}
                              </span>
                            ) : (
                              <span className="text-slate-400">0.00</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                                purchase.status === 'Received'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {purchase.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setViewingPurchase(purchase)}
                              className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded transition-colors inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-VIEW 2: SUPPLIERS DIRECTORY */}
          {subTab === 'suppliers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredSuppliers.map((sup) => {
                const goodsData = getSupplierGoodsData(sup);
                return (
                  <div
                    key={sup.id}
                    className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-bold text-sm text-slate-900">{sup.name}</h3>
                        <button
                          type="button"
                          onClick={() => handleOpenEditSupplier(sup)}
                          className="text-[11px] text-slate-500 hover:text-slate-800"
                        >
                          Edit
                        </button>
                      </div>

                      <div className="space-y-1 text-xs text-slate-600 mb-4">
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{sup.phone}</span>
                        </div>
                        {sup.email && (
                          <div className="text-[11px] text-slate-500 truncate">{sup.email}</div>
                        )}
                        <div className="text-[11px] text-slate-500 line-clamp-1">{sup.address}</div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Items Bought:</span>
                        <span className="font-semibold tabular-nums text-indigo-700">
                          {goodsData.uniqueItemsCount} items ({goodsData.totalUnitsBought} qty)
                        </span>
                      </div>

                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Total Purchased:</span>
                        <span className="font-semibold tabular-nums text-slate-900">
                          {formatMoney(sup.totalPurchased)}
                        </span>
                      </div>

                      <div className="flex justify-between text-xs items-center">
                        <span className="text-slate-500">Outstanding Due:</span>
                        <span
                          className={`font-bold tabular-nums ${
                            sup.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {formatMoney(sup.dueAmount)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setViewingSupplierGoods(sup);
                          setSupplierGoodsTab('summary');
                          setSupplierGoodsSearch('');
                        }}
                        className="w-full mt-2 py-1.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>View Purchased Items</span>
                      </button>

                      {sup.dueAmount > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPayingSupplier(sup);
                            setPayAmount(sup.dueAmount.toString());
                          }}
                          className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>Pay Due Balance</span>
                        </button>
                      ) : (
                        <div className="text-center py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 rounded">
                          Balance Settled
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quick Add Product Modal (No Supplier field) */}
      {isQuickProductOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Quick Add Product</h2>
              <button
                type="button"
                onClick={() => setIsQuickProductOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveQuickProduct} className="p-5 space-y-3 text-xs">
              {qpError && (
                <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-700 font-medium">
                  {qpError}
                </div>
              )}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Hikvision 2MP Bullet Camera"
                    value={qpName}
                    onChange={(e) => setQpName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Model</label>
                  <input
                    type="text"
                    placeholder="e.g. DS-2CE16D0T"
                    value={qpModel}
                    onChange={(e) => setQpModel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Buying Price</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    value={qpBuyPrice}
                    onChange={(e) => setQpBuyPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sales Price</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    value={qpSellPrice}
                    onChange={(e) => setQpSellPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Warranty</label>
                <select
                  value={qpWarranty}
                  onChange={(e) => setQpWarranty(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                >
                  {WARRANTY_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickProductOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold rounded-lg"
                >
                  Add &amp; Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add / Edit Supplier */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingSupplier ? 'Edit Supplier Details' : 'Add New Supplier'}
              </h2>
              <button
                type="button"
                onClick={() => setIsSupplierModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="p-6 space-y-3.5 text-xs">
              {supplierError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700 font-medium">
                  {supplierError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supplier Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Apex Global Distributors"
                  value={supplierFormName}
                  onChange={(e) => setSupplierFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                  <input
                    type="text"
                    placeholder="+880 17XX-XXXXXX"
                    value={supplierFormPhone}
                    onChange={(e) => setSupplierFormPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="supply@domain.com"
                    value={supplierFormEmail}
                    onChange={(e) => setSupplierFormEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Physical Address
                </label>
                <input
                  type="text"
                  placeholder="Warehouse location or office address"
                  value={supplierFormAddress}
                  onChange={(e) => setSupplierFormAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Current Due Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={supplierFormDue}
                  onChange={(e) => setSupplierFormDue(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  placeholder="Terms, contact person, or notes"
                  value={supplierFormNotes}
                  onChange={(e) => setSupplierFormNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold rounded-lg"
                >
                  Save Supplier
                </button>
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
              <button
                type="button"
                onClick={() => setPayingSupplier(null)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaySupplierSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="text-amber-900 font-bold">{payingSupplier.name}</div>
                <div className="text-amber-700 text-xs mt-0.5">
                  Current Due Balance:{' '}
                  <span className="font-bold tabular-nums">
                    {formatMoney(payingSupplier.dueAmount)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Amount</label>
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
                  <option value="Card">Card</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Reference Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Check #4410 settled"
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
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: View Purchase Order Breakdown */}
      {viewingPurchase && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Purchase Order {viewingPurchase.invoiceNo}
                </h2>
                <span className="text-[11px] text-slate-500">
                  {new Date(viewingPurchase.date).toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingPurchase(null)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-500 block text-[11px]">Supplier:</span>
                <span className="font-bold text-slate-900 text-sm">
                  {viewingPurchase.supplierName}
                </span>
              </div>

              <div>
                <h3 className="font-semibold text-slate-700 mb-2">Items Purchased:</h3>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Product</th>
                        <th className="py-2 px-3 text-center">Qty</th>
                        <th className="py-2 px-3 text-right">Unit Cost</th>
                        <th className="py-2 px-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingPurchase.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3">
                            <div className="font-semibold text-slate-900">{item.productName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{item.sku}</div>
                            {item.note && (
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                Note: {item.note}
                              </div>
                            )}
                            {item.serialNumbers && item.serialNumbers.length > 0 && (
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                <span className="text-[10px] font-semibold text-slate-600">
                                  Serials/IMEI:
                                </span>
                                {item.serialNumbers.map((sn, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono text-[9px] text-slate-700 font-medium"
                                  >
                                    {sn}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-3 text-center font-bold tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {formatMoney(item.unitCost)}
                          </td>
                          <td className="py-2 px-3 text-right font-bold tabular-nums">
                            {formatMoney(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                {viewingPurchase.discountAmount && viewingPurchase.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Discount:</span>
                    <span className="font-semibold tabular-nums">
                      -{formatMoney(viewingPurchase.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Purchase Value:</span>
                  <span className="font-bold tabular-nums">
                    {formatMoney(viewingPurchase.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Paid to Supplier:</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatMoney(viewingPurchase.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Due Recorded:</span>
                  <span className="font-bold text-rose-600 tabular-nums">
                    {formatMoney(viewingPurchase.dueAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Payment Method:</span>
                  <span className="font-medium">{viewingPurchase.paymentMethod}</span>
                </div>
                {viewingPurchase.notes && (
                  <div className="text-[11px] text-slate-500 pt-1">
                    Note: {viewingPurchase.notes}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setViewingPurchase(null)}
                  className="px-4 py-1.5 bg-slate-900 text-white font-medium rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: View All Purchased Goods from Supplier */}
      {viewingSupplierGoods && (() => {
        const goodsData = getSupplierGoodsData(viewingSupplierGoods);
        const q = supplierGoodsSearch.toLowerCase().trim();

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
            (entry.note && entry.note.toLowerCase().includes(q))
        );

        const filteredInvoices = goodsData.supplierPurchases.filter(
          (po) =>
            !q ||
            po.invoiceNo.toLowerCase().includes(q) ||
            po.items.some(
              (i) =>
                i.productName.toLowerCase().includes(q) ||
                i.sku.toLowerCase().includes(q)
            )
        );

        return (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    All Purchased Goods from: {viewingSupplierGoods.name}
                  </h2>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Phone: {viewingSupplierGoods.phone} · {goodsData.uniqueItemsCount} unique items ·{' '}
                    {goodsData.totalUnitsBought} total units bought · Total:{' '}
                    {formatMoney(viewingSupplierGoods.totalPurchased)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingSupplierGoods(null)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium w-fit">
                    <button
                      type="button"
                      onClick={() => setSupplierGoodsTab('summary')}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        supplierGoodsTab === 'summary'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All Items ({goodsData.summaryList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupplierGoodsTab('log')}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        supplierGoodsTab === 'log'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Purchase History ({goodsData.itemLog.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupplierGoodsTab('invoices')}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        supplierGoodsTab === 'invoices'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Invoices ({goodsData.supplierPurchases.length})
                    </button>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search item, SKU, invoice #..."
                      value={supplierGoodsSearch}
                      onChange={(e) => setSupplierGoodsSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {supplierGoodsTab === 'summary' && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    {filteredSummary.length === 0 ? (
                      <div className="py-8 text-center text-slate-400">
                        No items purchased from this supplier yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                              <th className="py-2.5 px-3 font-semibold">Product Name &amp; SKU</th>
                              <th className="py-2.5 px-3 font-semibold text-center">Qty Bought</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Last Unit Cost</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Total Cost</th>
                              <th className="py-2.5 px-3 font-semibold text-center">Stock Now</th>
                              <th className="py-2.5 px-3 font-semibold">Invoices</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredSummary.map((item) => (
                              <tr key={item.key} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-slate-900">
                                    {item.productName}
                                    {item.model && (
                                      <span className="ml-1.5 text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                        {item.model}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono">{item.sku}</div>
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold tabular-nums text-indigo-700">
                                  {item.totalQty}
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums">
                                  {formatMoney(item.lastUnitCost)}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold tabular-nums text-slate-900">
                                  {formatMoney(item.totalSpent)}
                                </td>
                                <td className="py-2.5 px-3 text-center tabular-nums">
                                  {item.currentStock !== undefined ? item.currentStock : '—'}
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="flex flex-wrap gap-1">
                                    {item.invoiceNos.map((inv) => (
                                      <span
                                        key={inv}
                                        className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-[9px] text-slate-600"
                                      >
                                        {inv}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {supplierGoodsTab === 'log' && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    {filteredLog.length === 0 ? (
                      <div className="py-8 text-center text-slate-400">
                        No purchase item entries found.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                              <th className="py-2.5 px-3 font-semibold">Date</th>
                              <th className="py-2.5 px-3 font-semibold">Invoice</th>
                              <th className="py-2.5 px-3 font-semibold">Product &amp; SKU</th>
                              <th className="py-2.5 px-3 font-semibold text-center">Qty</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Unit Cost</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Subtotal</th>
                              <th className="py-2.5 px-3 font-semibold">Note</th>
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
                                  <div className="font-semibold text-slate-900">{entry.productName}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">{entry.sku}</div>
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold tabular-nums">
                                  {entry.quantity}
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums">
                                  {formatMoney(entry.unitCost)}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold tabular-nums text-slate-900">
                                  {formatMoney(entry.subtotal)}
                                </td>
                                <td className="py-2.5 px-3 text-slate-500">{entry.note || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {supplierGoodsTab === 'invoices' && (
                  <div className="space-y-3">
                    {filteredInvoices.length === 0 ? (
                      <div className="py-8 text-center text-slate-400 border border-slate-200 rounded-xl">
                        No purchase invoices found.
                      </div>
                    ) : (
                      filteredInvoices.map((po) => (
                        <div
                          key={po.id}
                          className="border border-slate-200 rounded-xl overflow-hidden bg-white"
                        >
                          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <span className="font-mono font-bold text-indigo-700">
                                {po.invoiceNo}
                              </span>
                              <span className="text-slate-500">
                                {new Date(po.date).toLocaleDateString()}
                              </span>
                              <span className="text-[11px] text-slate-500">via {po.paymentMethod}</span>
                            </div>
                            <div className="flex items-center gap-3 tabular-nums">
                              <span>
                                Total: <strong>{formatMoney(po.totalAmount)}</strong>
                              </span>
                              <span className="text-emerald-700">
                                Paid: <strong>{formatMoney(po.paidAmount)}</strong>
                              </span>
                              {po.dueAmount > 0 && (
                                <span className="text-rose-600">
                                  Due: <strong>{formatMoney(po.dueAmount)}</strong>
                                </span>
                              )}
                            </div>
                          </div>
                          <table className="w-full text-left text-xs">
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
                                    x{item.quantity}
                                  </td>
                                  <td className="py-2 px-3 text-right tabular-nums text-slate-600">
                                    {formatMoney(item.unitCost)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-bold tabular-nums">
                                    {formatMoney(item.subtotal)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setViewingSupplierGoods(null)}
                  className="px-4 py-1.5 bg-slate-900 text-white font-medium rounded-lg text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
