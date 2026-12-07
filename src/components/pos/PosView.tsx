import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Barcode,
  Check,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentMethodType, Product, Role, SaleItem, SaleTransaction } from '../../types';
import { ReceiptModal } from './ReceiptModal';
import { ScannerModal } from '../common/ScannerModal';

interface CartItem extends SaleItem {
  availableStock: number;
}

const WARRANTY_OPTIONS = [
  'No Warranty',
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

export const PosView: React.FC = () => {
  const {
    products,
    categories,
    brands,
    customers,
    users,
    currentUser,
    settings,
    setActiveTab,
    recordSale,
    addProduct,
    addCustomer,
    addUser,
    formatMoney,
  } = useApp();

  // Top Barcode & Product Staging State
  const [barcodeInput, setBarcodeInput] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [stagedProduct, setStagedProduct] = useState<Product | null>(null);
  const [stagedQty, setStagedQty] = useState<number>(1);
  const [stagedPrice, setStagedPrice] = useState<string>('');
  const [stagedSerial, setStagedSerial] = useState<string>('');
  const [stagedWarranty, setStagedWarranty] = useState<string>('1 Year');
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

  // Cart Line Items
  const [cart, setCart] = useState<CartItem[]>([]);

  // Bottom Checkout Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('walk-in');
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [collectionInput, setCollectionInput] = useState<string>('');
  const [saleNote, setSaleNote] = useState<string>('');
  const [saleDate, setSaleDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [saleTime, setSaleTime] = useState<string>(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [selectedStaff, setSelectedStaff] = useState<string>(currentUser?.name || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('Cash');
  const [sendSms, setSendSms] = useState<boolean>(settings.smsSimulationEnabled ?? true);
  const [checkoutError, setCheckoutError] = useState<string>('');

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isQuickProductOpen, setIsQuickProductOpen] = useState(false);
  const [isQuickCustomerOpen, setIsQuickCustomerOpen] = useState(false);
  const [isQuickStaffOpen, setIsQuickStaffOpen] = useState(false);
  const [completedSale, setCompletedSale] = useState<SaleTransaction | null>(null);

  // Quick Add Product Form
  const [qpName, setQpName] = useState('');
  const [qpModel, setQpModel] = useState('');
  const [qpSku, setQpSku] = useState('');
  const [qpBuyPrice, setQpBuyPrice] = useState('');
  const [qpSellPrice, setQpSellPrice] = useState('');
  const [qpStock, setQpStock] = useState('10');
  const [qpWarranty, setQpWarranty] = useState('1 Year');
  const [qpError, setQpError] = useState('');

  // Quick Add Customer Form
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcAddress, setQcAddress] = useState('');
  const [qcEmail, setQcEmail] = useState('');
  const [qcError, setQcError] = useState('');

  // Quick Add Proprietor / Sales Staff Form
  const [qsName, setQsName] = useState('');
  const [qsRole, setQsRole] = useState<Role>('cashier');
  const [qsPhone, setQsPhone] = useState('');
  const [qsError, setQsError] = useState('');

  // Filtered products for the searchable dropdown
  const matchingProducts = useMemo(() => {
    const q = productSearch.toLowerCase().trim();
    if (!q) return products.slice(0, 12);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.model && p.model.toLowerCase().includes(q)) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [products, productSearch]);

  // Financial Calculations
  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.subtotal, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    const val = parseFloat(discountInput) || 0;
    return Math.min(subtotal, Math.max(0, val));
  }, [subtotal, discountInput]);

  const discountPercent = useMemo(() => {
    if (subtotal <= 0) return 0;
    return Number(((discountAmount / subtotal) * 100).toFixed(2));
  }, [subtotal, discountAmount]);

  const taxAmount = useMemo(() => {
    const taxable = Math.max(0, subtotal - discountAmount);
    return (taxable * (settings.taxRatePercent || 0)) / 100;
  }, [subtotal, discountAmount, settings.taxRatePercent]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subtotal - discountAmount + taxAmount);
  }, [subtotal, discountAmount, taxAmount]);

  const collectedAmount = useMemo(() => {
    if (collectionInput.trim() === '') return grandTotal;
    const val = parseFloat(collectionInput);
    return isNaN(val) ? 0 : Math.max(0, val);
  }, [collectionInput, grandTotal]);

  const dueAmount = useMemo(() => {
    return Math.max(0, grandTotal - collectedAmount);
  }, [grandTotal, collectedAmount]);

  // Select a product into the staging bar
  const handleSelectProduct = (product: Product) => {
    setStagedProduct(product);
    setProductSearch(product.name);
    setStagedQty(1);
    setStagedPrice(product.sellingPrice.toString());
    const firstSerial =
      product.serialNumbers && product.serialNumbers.length > 0
        ? product.serialNumbers[0]
        : '';
    setStagedSerial(firstSerial);
    setStagedWarranty(product.warrantyPeriod || '1 Year');
    setIsProductDropdownOpen(false);
    setStagingError('');
  };

  // Add staged item (or directly via barcode) to the cart table
  const addProductToCart = (
    product: Product,
    qty: number,
    unitPrice: number,
    serial: string,
    warranty: string
  ) => {
    if (product.stock <= 0) {
      setStagingError(`"${product.name}" is out of stock.`);
      return false;
    }

    const validQty = Math.max(1, Math.min(qty, product.stock));
    const validPrice = Math.max(0, unitPrice);

    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          item.productId === product.id &&
          (item.serialNumber || '') === serial.trim()
      );

      if (existing) {
        const nextQty = Math.min(existing.quantity + validQty, product.stock);
        return prev.map((item) =>
          item === existing
            ? {
                ...item,
                quantity: nextQty,
                unitPrice: validPrice,
                subtotal: nextQty * validPrice,
                warrantyPeriod: warranty,
              }
            : item
        );
      }

      const newItem: CartItem = {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        barcode: product.barcode,
        brandName: product.brandName,
        categoryName: product.categoryName,
        supplierId: product.supplierId,
        supplierName: product.supplierName,
        quantity: validQty,
        unitPrice: validPrice,
        unitCost: product.buyingPrice,
        subtotal: validQty * validPrice,
        warrantyPeriod: warranty || product.warrantyPeriod || '1 Year',
        availableStock: product.stock,
        serialNumber: serial.trim() || undefined,
        serialNumbers: serial.trim() ? [serial.trim()] : [],
      };
      return [...prev, newItem];
    });

    return true;
  };

  const handleAddStagedItem = () => {
    if (!stagedProduct) {
      setStagingError('Please select a product first.');
      return;
    }
    const parsedPrice = parseFloat(stagedPrice);
    const priceToUse = isNaN(parsedPrice) ? stagedProduct.sellingPrice : parsedPrice;

    const ok = addProductToCart(
      stagedProduct,
      stagedQty,
      priceToUse,
      stagedSerial,
      stagedWarranty
    );

    if (ok) {
      setStagedProduct(null);
      setProductSearch('');
      setStagedQty(1);
      setStagedPrice('');
      setStagedSerial('');
      setStagedWarranty('1 Year');
      setStagingError('');
    }
  };

  // Barcode Enter key lookup
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;

    const match = products.find(
      (p) =>
        p.barcode.toLowerCase() === code ||
        p.sku.toLowerCase() === code ||
        (p.serialNumbers && p.serialNumbers.some((sn) => sn.toLowerCase() === code))
    );

    if (match) {
      const matchedSerial =
        match.serialNumbers?.find((sn) => sn.toLowerCase() === code) ||
        match.serialNumbers?.[0] ||
        '';
      addProductToCart(
        match,
        1,
        match.sellingPrice,
        matchedSerial,
        match.warrantyPeriod || '1 Year'
      );
      setBarcodeInput('');
      setStagingError('');
    } else {
      setStagingError(`No product found matching barcode/SKU "${barcodeInput}".`);
    }
  };

  // Camera/Laser Scanner callback
  const handleScanProduct = (code: string, matchedProduct?: Product) => {
    const target =
      matchedProduct ||
      products.find(
        (p) =>
          p.barcode.toLowerCase() === code.toLowerCase() ||
          p.sku.toLowerCase() === code.toLowerCase() ||
          (p.serialNumbers && p.serialNumbers.some((sn) => sn.toLowerCase() === code.toLowerCase()))
      );

    if (target) {
      const matchedSerial =
        target.serialNumbers?.find((sn) => sn.toLowerCase() === code.toLowerCase()) ||
        target.serialNumbers?.[0] ||
        '';
      addProductToCart(
        target,
        1,
        target.sellingPrice,
        matchedSerial,
        target.warrantyPeriod || '1 Year'
      );
    }
  };

  // Table Row Inline Updates
  const handleRowPriceChange = (idx: number, val: string) => {
    const price = Math.max(0, parseFloat(val) || 0);
    setCart((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, unitPrice: price, subtotal: item.quantity * price }
          : item
      )
    );
  };

  const handleRowQtyChange = (idx: number, val: string) => {
    const raw = parseInt(val, 10);
    if (isNaN(raw) || raw <= 0) return;
    setCart((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const clamped = Math.min(raw, item.availableStock);
        return {
          ...item,
          quantity: clamped,
          subtotal: clamped * item.unitPrice,
        };
      })
    );
  };

  const handleRowSerialChange = (idx: number, serial: string) => {
    setCart((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              serialNumber: serial,
              serialNumbers: serial.trim() ? [serial.trim()] : [],
            }
          : item
      )
    );
  };

  const handleRowWarrantyChange = (idx: number, warranty: string) => {
    setCart((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, warrantyPeriod: warranty } : item))
    );
  };

  const handleRemoveRow = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleResetAll = () => {
    setCart([]);
    setStagedProduct(null);
    setProductSearch('');
    setStagedQty(1);
    setStagedPrice('');
    setStagedSerial('');
    setDiscountInput('0');
    setCollectionInput('');
    setSaleNote('');
    setStagingError('');
    setCheckoutError('');
  };

  // Quick Add Product Submit
  const handleSaveQuickProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qpName.trim()) {
      setQpError('Product name is required.');
      return;
    }
    const buy = parseFloat(qpBuyPrice) || 0;
    const sell = parseFloat(qpSellPrice) || 0;
    const stk = parseInt(qpStock, 10) || 1;
    if (sell <= 0) {
      setQpError('Selling price must be greater than 0.');
      return;
    }

    const defaultCat = categories[0] || { id: 'cat-1', name: 'Accessories' };
    const defaultBrand = brands[0] || { id: 'br-1', name: 'Generic' };

    const created = addProduct({
      name: qpName.trim(),
      model: qpModel.trim() || undefined,
      sku: qpSku.trim() || `SKU-${Date.now().toString().slice(-5)}`,
      barcode: `${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      brandId: defaultBrand.id,
      brandName: defaultBrand.name,
      categoryId: defaultCat.id,
      categoryName: defaultCat.name,
      supplierId: '',
      supplierName: '',
      buyingPrice: buy,
      sellingPrice: sell,
      stock: stk,
      minStockAlert: 3,
      warrantyPeriod: qpWarranty,
    });

    handleSelectProduct(created);
    setIsQuickProductOpen(false);
    setQpName('');
    setQpModel('');
    setQpSku('');
    setQpBuyPrice('');
    setQpSellPrice('');
    setQpStock('10');
    setQpError('');
  };

  // Quick Add Customer Submit
  const handleSaveQuickCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcName.trim()) {
      setQcError('Customer name is required.');
      return;
    }
    if (!qcPhone.trim()) {
      setQcError('Customer phone is required.');
      return;
    }

    const created = addCustomer({
      name: qcName.trim(),
      phone: qcPhone.trim(),
      address: qcAddress.trim() || undefined,
      email: qcEmail.trim() || undefined,
    });

    setSelectedCustomerId(created.id);
    setIsQuickCustomerOpen(false);
    setQcName('');
    setQcPhone('');
    setQcAddress('');
    setQcEmail('');
    setQcError('');
  };

  // Quick Add Proprietor / Sales Staff Submit
  const handleSaveQuickStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qsName.trim()) {
      setQsError('Name is required.');
      return;
    }

    const created = addUser({
      name: qsName.trim(),
      role: qsRole,
      phone: qsPhone.trim() || undefined,
      pin: '0000',
    });

    setSelectedStaff(created.name);
    setIsQuickStaffOpen(false);
    setQsName('');
    setQsRole('cashier');
    setQsPhone('');
    setQsError('');
  };

  // Final Checkout Submit
  const handleSubmitSale = (e: React.FormEvent) => {
    e.preventDefault();

    if (cart.length === 0) {
      setCheckoutError('Please add at least one product item before submitting.');
      return;
    }

    const chosenCustomer =
      selectedCustomerId === 'walk-in'
        ? null
        : customers.find((c) => c.id === selectedCustomerId) || null;

    const finalCustomerName = chosenCustomer ? chosenCustomer.name : 'Walk-in Customer';
    const finalCustomerPhone = chosenCustomer ? chosenCustomer.phone : 'N/A';

    if (dueAmount > 0.01 && !chosenCustomer) {
      setCheckoutError('Please select or add a registered customer when recording a partial/due sale.');
      return;
    }

    setCheckoutError('');

    const saleItems: SaleItem[] = cart.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      barcode: item.barcode,
      brandName: item.brandName,
      categoryName: item.categoryName,
      supplierId: item.supplierId,
      supplierName: item.supplierName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      unitCost: item.unitCost,
      subtotal: item.subtotal,
      warrantyPeriod: item.warrantyPeriod,
      serialNumber: item.serialNumber?.trim() || undefined,
      serialNumbers: item.serialNumber?.trim()
        ? [item.serialNumber.trim()]
        : item.serialNumbers,
    }));

    // Construct ISO timestamp from selected Date & Time
    let combinedIso = new Date().toISOString();
    if (saleDate) {
      const timePart = saleTime || '12:00';
      const parsed = new Date(`${saleDate}T${timePart}:00`);
      if (!isNaN(parsed.getTime())) {
        combinedIso = parsed.toISOString();
      }
    }

    const newSale = recordSale({
      customerName: finalCustomerName,
      customerPhone: finalCustomerPhone,
      customerEmail: chosenCustomer?.email,
      items: saleItems,
      subtotal,
      discountAmount,
      discountPercent,
      taxAmount,
      grandTotal,
      paidAmount: collectedAmount,
      dueAmount,
      paymentMethod,
      cashierNote: saleNote.trim() || undefined,
      date: combinedIso,
      soldBy: selectedStaff || currentUser?.name || 'Admin',
      sendSms,
    });

    setCompletedSale(newSale);
    handleResetAll();
  };

  return (
    <div className="pb-10">
      {/* Classic Blue POS Workspace Container */}
      <div className="bg-[#235789] text-white rounded-xl shadow-md border border-[#1a436b] p-4 sm:p-6 space-y-5">
        {/* Top Row: Home / Sales List / Clear + Centered Barcode Pill */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Left Quick Buttons */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded shadow-xs transition-colors"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sell_list')}
              className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded shadow-xs transition-colors"
            >
              Sales List
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-white text-slate-700 text-xs font-semibold rounded shadow-xs transition-colors"
              title="Reset New Sale Form"
            >
              Clear
            </button>
          </div>

          {/* Centered Green-Bordered Barcode Box */}
          <form
            onSubmit={handleBarcodeSubmit}
            className="bg-white border-2 border-[#6cc644] rounded-2xl px-3 py-1.5 flex items-center gap-2 shadow-sm"
          >
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Barcode"
              className="w-44 sm:w-52 px-2.5 py-1 text-xs text-slate-900 bg-white border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-[#6cc644]/50 font-mono"
            />
            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="p-1 text-slate-800 hover:text-indigo-700 rounded hover:bg-slate-100 transition-colors"
              title="Open Barcode / QR Camera Scanner"
            >
              <Barcode className="w-6 h-6" />
            </button>
          </form>

          {/* Right Spacer on Desktop for True Center Alignment */}
          <div className="hidden md:flex items-center justify-end text-xs text-blue-100 font-medium min-w-[180px]">
            <span>Active Items: <strong className="text-white tabular-nums">{cart.length}</strong></span>
          </div>
        </div>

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

              {/* Searchable Product Dropdown */}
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
                        disabled={p.stock <= 0}
                        onClick={() => handleSelectProduct(p)}
                        className={`w-full text-left px-4 py-2.5 flex items-center justify-between text-xs hover:bg-indigo-50 transition-colors ${
                          p.stock <= 0 ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <div className="font-bold text-slate-900 truncate">{p.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            SKU: {p.sku} · {p.brandName} · Warranty: {p.warrantyPeriod}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-indigo-700 tabular-nums">
                            {formatMoney(p.sellingPrice)}
                          </div>
                          <div
                            className={`text-[10px] font-semibold tabular-nums ${
                              p.stock > p.minStockAlert
                                ? 'text-emerald-700'
                                : p.stock > 0
                                ? 'text-amber-700'
                                : 'text-rose-600'
                            }`}
                          >
                            {p.stock > 0 ? `Stock: ${p.stock}` : 'Out of Stock'}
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

        {/* Centered Quantity, Price, Serial/Warranty & + Add Item Controls */}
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
                max={stagedProduct?.stock || 999}
                value={stagedQty}
                onChange={(e) => setStagedQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-14 h-9 bg-white text-slate-900 text-center text-sm font-bold tabular-nums focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setStagedQty((q) =>
                    stagedProduct ? Math.min(stagedProduct.stock, q + 1) : q + 1
                  )
                }
                className="w-8 h-9 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-r flex items-center justify-center transition-colors"
                title="Increase Quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Price Input */}
          <div>
            <label className="block text-xs font-semibold text-white text-center mb-1">
              Price:
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Price"
              value={stagedPrice}
              onChange={(e) => setStagedPrice(e.target.value)}
              className="w-36 h-9 px-3 bg-white text-slate-900 rounded text-xs sm:text-sm font-semibold tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
            />
          </div>

          {/* Serial / IMEI Input (when product selected or typing) */}
          <div>
            <label className="block text-xs font-semibold text-white text-center mb-1">
              Serial / IMEI:
            </label>
            <input
              type="text"
              list="staged-serial-options"
              placeholder="Optional S/N"
              value={stagedSerial}
              onChange={(e) => setStagedSerial(e.target.value)}
              className="w-36 h-9 px-3 bg-white text-slate-900 rounded text-xs font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
            />
            {stagedProduct?.serialNumbers && stagedProduct.serialNumbers.length > 0 && (
              <datalist id="staged-serial-options">
                {stagedProduct.serialNumbers.map((sn) => (
                  <option key={sn} value={sn} />
                ))}
              </datalist>
            )}
          </div>

          {/* Warranty Selector */}
          <div>
            <label className="block text-xs font-semibold text-white text-center mb-1">
              Warranty:
            </label>
            <select
              value={stagedWarranty}
              onChange={(e) => setStagedWarranty(e.target.value)}
              className="h-9 px-2.5 bg-white text-slate-900 rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
            >
              {WARRANTY_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          {/* + Add Item Button */}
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

        {/* Full-Width Cart Line-Items Table (#, Name, Price, Quantity, Total, Note, ###) */}
        <div className="bg-[#f4f6f9] text-slate-900 rounded border border-slate-300 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#eef1f5] border-b border-slate-300 text-slate-800 font-bold">
                <th className="py-2.5 px-3 w-12 border-r border-slate-200">#</th>
                <th className="py-2.5 px-3 border-r border-slate-200 min-w-[200px]">Name</th>
                <th className="py-2.5 px-3 w-28 border-r border-slate-200">Price</th>
                <th className="py-2.5 px-3 w-24 border-r border-slate-200">Quantity</th>
                <th className="py-2.5 px-3 w-32 border-r border-slate-200">Total</th>
                <th className="py-2.5 px-3 min-w-[220px] border-r border-slate-200">
                  Note (Serial / Warranty)
                </th>
                <th className="py-2.5 px-3 w-16 text-center">###</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {cart.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-4 px-3 text-center text-slate-400 text-xs">
                    Select a product above or scan a barcode and click &quot;Add Item&quot;
                  </td>
                </tr>
              ) : (
                cart.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-bold text-slate-600 border-r border-slate-200 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-200">
                      <div className="font-bold text-slate-900">{item.productName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {item.sku} · {item.brandName} · Stock: {item.availableStock}
                      </div>
                    </td>
                    <td className="py-2 px-3 border-r border-slate-200">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) => handleRowPriceChange(idx, e.target.value)}
                        className="w-24 px-2 py-1 border border-slate-300 rounded text-xs font-semibold tabular-nums bg-white"
                      />
                    </td>
                    <td className="py-2 px-3 border-r border-slate-200">
                      <input
                        type="number"
                        min="1"
                        max={item.availableStock}
                        value={item.quantity}
                        onChange={(e) => handleRowQtyChange(idx, e.target.value)}
                        className="w-16 px-2 py-1 border border-slate-300 rounded text-xs font-bold text-center tabular-nums bg-white"
                      />
                    </td>
                    <td className="py-2 px-3 font-bold text-slate-900 border-r border-slate-200 tabular-nums">
                      {formatMoney(item.subtotal)}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-200">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="Serial / IMEI"
                          value={item.serialNumber || ''}
                          onChange={(e) => handleRowSerialChange(idx, e.target.value)}
                          className="w-32 px-2 py-1 border border-slate-300 rounded text-[11px] font-mono bg-white"
                        />
                        <select
                          value={item.warrantyPeriod}
                          onChange={(e) => handleRowWarrantyChange(idx, e.target.value)}
                          className="px-1.5 py-1 border border-slate-300 rounded text-[11px] bg-white"
                        >
                          {WARRANTY_OPTIONS.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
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
                  {cart.length > 0 ? `${cart.reduce((s, i) => s + i.quantity, 0)} unit(s)` : ''}
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200" />
                <td className="py-2.5 px-3 border-r border-slate-200" />
                <td className="py-2.5 px-3 border-r border-slate-200 font-extrabold text-slate-900 tabular-nums">
                  {subtotal.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 text-[11px] font-normal text-slate-600">
                  {discountAmount > 0 ? `After Discount: ${formatMoney(grandTotal)}` : ''}
                </td>
                <td className="py-2.5 px-3" />
              </tr>
            </tbody>
          </table>
        </div>

        {/* Crisp Horizontal Divider */}
        <hr className="border-t border-white/40" />

        {/* Bottom Checkout & Customer Grid */}
        <form onSubmit={handleSubmitSale} className="space-y-4">
          {/* Customer Selection Row */}
          <div>
            <label className="block text-xs font-semibold text-white mb-1">
              Select Customer
            </label>
            <div className="flex items-center gap-2 max-w-md">
              <select
                value={selectedCustomerId}
                onChange={(e) => {
                  setSelectedCustomerId(e.target.value);
                  setCheckoutError('');
                }}
                className="flex-1 h-9 px-3 bg-white text-slate-900 rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              >
                <option value="walk-in">Walk-in Customer (Cash Sale)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone}){c.dueAmount > 0 ? ` — Due: ${formatMoney(c.dueAmount)}` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setIsQuickCustomerOpen(true)}
                className="w-9 h-9 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-lg flex items-center justify-center shadow-xs transition-colors shrink-0"
                title="Add New Customer"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Row 2: Discount, Collection, Note, Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <label className="block text-xs font-semibold text-white mb-1">
                Collection: <span className="font-normal text-blue-100">(Payable: {formatMoney(grandTotal)})</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder={grandTotal > 0 ? grandTotal.toFixed(0) : '0'}
                value={collectionInput}
                onChange={(e) => setCollectionInput(e.target.value)}
                className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-semibold tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Note:
              </label>
              <input
                type="text"
                placeholder="Write note"
                value={saleNote}
                onChange={(e) => setSaleNote(e.target.value)}
                className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Date:
              </label>
              <input
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              />
            </div>
          </div>

          {/* Row 3: Time, Staff, Payment Method, SMS + Submit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Time:
              </label>
              <input
                type="time"
                value={saleTime}
                onChange={(e) => setSaleTime(e.target.value)}
                className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Staff:
              </label>
              <div className="flex items-stretch gap-1">
                <select
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                  className="flex-1 min-w-0 h-9 px-3 bg-white text-slate-900 rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
                >
                  <option value="">Please Select</option>
                  {users.map((u) => {
                    const roleTag = u.role === 'admin' ? 'Proprietor' : 'Sales Staff';
                    const alreadyTagged =
                      u.name.toLowerCase().includes('proprietor') ||
                      u.name.toLowerCase().includes('sales');
                    return (
                      <option key={u.id} value={u.name}>
                        {alreadyTagged ? u.name : `${u.name} (${roleTag})`}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setQsError('');
                    setIsQuickStaffOpen(true);
                  }}
                  title="Add New Proprietor or Sales Staff"
                  className="h-9 px-2.5 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded flex items-center justify-center shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Payment Mode:
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodType)}
                className="w-full h-9 px-3 bg-white text-slate-900 rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5cb85c]"
              >
                <option value="Cash">Cash</option>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>

            <div className="flex items-center h-9 gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sendSms}
                  onChange={(e) => setSendSms(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-500"
                />
                <span>SMS</span>
              </label>
              {dueAmount > 0.01 && (
                <span className="text-[11px] bg-amber-400 text-slate-950 font-bold px-2 py-0.5 rounded tabular-nums">
                  Due: {formatMoney(dueAmount)}
                </span>
              )}
            </div>

            <div className="flex items-center justify-start lg:justify-end">
              <button
                type="submit"
                className="h-9 px-6 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold text-xs rounded shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Submit</span>
              </button>
            </div>
          </div>

          {checkoutError && (
            <div className="p-2.5 bg-rose-900/80 border border-rose-300/60 rounded text-xs text-rose-100 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{checkoutError}</span>
            </div>
          )}
        </form>
      </div>

      {/* Quick Add Product Modal */}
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
                    placeholder="e.g. Logitech M185 Wireless Mouse"
                    value={qpName}
                    onChange={(e) => setQpName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Model</label>
                  <input
                    type="text"
                    placeholder="e.g. M185"
                    value={qpModel}
                    onChange={(e) => setQpModel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SKU / Code</label>
                  <input
                    type="text"
                    placeholder="Auto if empty"
                    value={qpSku}
                    onChange={(e) => setQpSku(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initial Stock</label>
                  <input
                    type="number"
                    min="1"
                    value={qpStock}
                    onChange={(e) => setQpStock(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs tabular-nums"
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
                  <label className="block font-semibold text-slate-700 mb-1">Selling Price *</label>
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

      {/* Quick Add Customer Modal */}
      {isQuickCustomerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Add New Customer</h2>
              <button
                type="button"
                onClick={() => setIsQuickCustomerOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveQuickCustomer} className="p-5 space-y-3 text-xs">
              {qcError && (
                <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-700 font-medium">
                  {qcError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer Name *</label>
                <input
                  type="text"
                  placeholder="Full name or company"
                  value={qcName}
                  onChange={(e) => setQcName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="text"
                  placeholder="+880 17XX-XXXXXX"
                  value={qcPhone}
                  onChange={(e) => setQcPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  placeholder="Address / Area"
                  value={qcAddress}
                  onChange={(e) => setQcAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@email.com"
                  value={qcEmail}
                  onChange={(e) => setQcEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickCustomerOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white font-bold rounded-lg"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Add Proprietor / Sales Staff Modal */}
      {isQuickStaffOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Add Proprietor / Sales Staff</h2>
              <button
                type="button"
                onClick={() => setIsQuickStaffOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveQuickStaff} className="p-5 space-y-3 text-xs">
              {qsError && (
                <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-700 font-medium">
                  {qsError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Role / Type *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQsRole('admin')}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs transition-colors ${
                      qsRole === 'admin'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Proprietor
                  </button>
                  <button
                    type="button"
                    onClick={() => setQsRole('cashier')}
                    className={`py-2 px-3 rounded-lg border font-bold text-xs transition-colors ${
                      qsRole === 'cashier'
                        ? 'bg-[#5cb85c] text-white border-[#5cb85c]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Sales Staff
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  placeholder={qsRole === 'admin' ? 'e.g. Tanvir Ahmed' : 'e.g. Rakib Hasan'}
                  value={qsName}
                  onChange={(e) => setQsName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number (Optional)</label>
                <input
                  type="text"
                  placeholder="+880 17XX-XXXXXX"
                  value={qsPhone}
                  onChange={(e) => setQsPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickStaffOpen(false)}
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

      {/* Barcode & IMEI Camera / Laser Scanner Modal */}
      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleScanProduct}
        title="Scan Barcode / SKU / IMEI to Add to Sale"
      />

      {/* Completed Sale Invoice / A4 Cash Memo Modal */}
      {completedSale && (
        <ReceiptModal
          sale={completedSale}
          onClose={() => setCompletedSale(null)}
        />
      )}
    </div>
  );
};
