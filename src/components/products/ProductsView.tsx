import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Boxes,
  Check,
  Edit2,
  Filter,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Brand, Category, Product } from '../../types';
import { BarcodeModal } from '../common/BarcodeModal';
import { ScannerModal } from '../common/ScannerModal';

export const ProductsView: React.FC = () => {
  const {
    products,
    categories,
    brands,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    addCategory,
    deleteCategory,
    addBrand,
    deleteBrand,
    formatMoney,
  } = useApp();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [adjustingStockProduct, setAdjustingStockProduct] = useState<Product | null>(null);
  const [stockDelta, setStockDelta] = useState<number>(0);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Form State
  const [formName, setFormName] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formBrandId, setFormBrandId] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formBuyingPrice, setFormBuyingPrice] = useState('');
  const [formSellingPrice, setFormSellingPrice] = useState('');
  const [formStock, setFormStock] = useState('10');
  const [formWarranty, setFormWarranty] = useState('1 Year');
  const [formError, setFormError] = useState('');

  // Quick Inline Category / Brand add
  const [newCatName, setNewCatName] = useState('');
  const [newBrandName, setNewBrandName] = useState('');

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.model && p.model.toLowerCase().includes(q)) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q);

      const matchesCategory = categoryFilter === 'all' || p.categoryId === categoryFilter;
      const matchesBrand = brandFilter === 'all' || p.brandId === brandFilter;

      let matchesStock = true;
      if (stockFilter === 'low') {
        matchesStock = p.stock <= p.minStockAlert;
      } else if (stockFilter === 'out') {
        matchesStock = p.stock <= 0;
      }

      return matchesSearch && matchesCategory && matchesBrand && matchesStock;
    });
  }, [products, searchQuery, categoryFilter, brandFilter, stockFilter]);

  // Open Add Product Modal
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setFormName('');
    setFormModel('');
    setFormBrandId(brands[0]?.id || '');
    setFormCategoryId(categories[0]?.id || '');
    setFormBuyingPrice('');
    setFormSellingPrice('');
    setFormStock('10');
    setFormWarranty('1 Year');
    setFormError('');
    setIsProductModalOpen(true);
  };

  // Open Edit Product Modal
  const handleOpenEditProduct = (product: Product) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormModel(product.model || '');
    setFormBrandId(product.brandId);
    setFormCategoryId(product.categoryId);
    setFormBuyingPrice(product.buyingPrice.toString());
    setFormSellingPrice(product.sellingPrice.toString());
    setFormStock(product.stock.toString());
    setFormWarranty(product.warrantyPeriod);
    setFormError('');
    setIsProductModalOpen(true);
  };

  // Save Product (Create or Update)
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Product Name is required');
      return;
    }
    const buyPrice = parseFloat(formBuyingPrice);
    const sellPrice = parseFloat(formSellingPrice);
    if (isNaN(buyPrice) || buyPrice < 0) {
      setFormError('Please enter a valid buying price');
      return;
    }
    if (isNaN(sellPrice) || sellPrice < 0) {
      setFormError('Please enter a valid selling price');
      return;
    }

    const selectedBrand = brands.find((b) => b.id === formBrandId);
    const selectedCat = categories.find((c) => c.id === formCategoryId);

    const payload = {
      name: formName.trim(),
      model: formModel.trim() || undefined,
      sku: editingProduct?.sku || `SKU-${Math.floor(10000 + Math.random() * 90000)}`,
      barcode:
        editingProduct?.barcode ||
        `${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      brandId: formBrandId,
      brandName: selectedBrand ? selectedBrand.name : 'Generic',
      categoryId: formCategoryId,
      categoryName: selectedCat ? selectedCat.name : 'General',
      buyingPrice: buyPrice,
      sellingPrice: sellPrice,
      stock: parseInt(formStock, 10) || 0,
      minStockAlert: editingProduct?.minStockAlert ?? 3,
      warrantyPeriod: formWarranty,
      supplierId: editingProduct?.supplierId || '',
      supplierName: editingProduct?.supplierName || '',
      description: editingProduct?.description,
    };

    if (editingProduct) {
      updateProduct(editingProduct.id, payload);
    } else {
      addProduct(payload);
    }

    setIsProductModalOpen(false);
  };

  // Stock Adjustment Submit
  const handleStockAdjustmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingStockProduct || stockDelta === 0) return;
    adjustStock(adjustingStockProduct.id, stockDelta);
    setAdjustingStockProduct(null);
    setStockDelta(0);
  };

  // Quick Add Brand
  const handleAddBrandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    const added = addBrand(newBrandName.trim());
    setFormBrandId(added.id);
    setNewBrandName('');
  };

  // Quick Add Category
  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const added = addCategory(newCatName.trim());
    setFormCategoryId(added.id);
    setNewCatName('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Products &amp; Inventory Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage product catalog, warranty specifications, prices, brands, and categories
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsBrandModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Manage Brands ({brands.length})</span>
          </button>
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Manage Categories ({categories.length})</span>
          </button>
          <button
            onClick={handleOpenAddProduct}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Filters and Search Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search product name, SKU, or barcode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-colors shrink-0"
              title="Scan Barcode to Find Product"
            >
              <Barcode className="w-3.5 h-3.5 text-indigo-600" />
              <span>Scan</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Brand Filter */}
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
            >
              <option value="all">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            {/* Stock status filter */}
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as any)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
            >
              <option value="all">All Stock Levels</option>
              <option value="low">Low Stock Only</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* Products Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Product Name &amp; SKU</th>
                <th className="py-3 px-4 font-semibold">Brand / Category</th>
                <th className="py-3 px-4 font-semibold text-right">Buying Price</th>
                <th className="py-3 px-4 font-semibold text-right">Selling Price</th>
                <th className="py-3 px-4 font-semibold text-center">Margin</th>
                <th className="py-3 px-4 font-semibold text-center">Current Stock</th>
                <th className="py-3 px-4 font-semibold">Warranty Period</th>
                <th className="py-3 px-4 font-semibold">Supplier Mapped</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No products found matching filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const marginPercent =
                    p.sellingPrice > 0
                      ? (((p.sellingPrice - p.buyingPrice) / p.sellingPrice) * 100).toFixed(0)
                      : '0';
                  const isOutOfStock = p.stock <= 0;
                  const isLowStock = p.stock > 0 && p.stock <= p.minStockAlert;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 line-clamp-1 max-w-[200px]">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {p.model ? <span className="text-indigo-700 font-sans font-semibold mr-1.5">Model: {p.model} ·</span> : null}
                          {p.sku} {p.barcode ? `· ${p.barcode}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <span className="font-medium text-slate-800">{p.brandName}</span>
                        <span className="text-slate-400"> / </span>
                        <span>{p.categoryName}</span>
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 tabular-nums">
                        {formatMoney(p.buyingPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatMoney(p.sellingPrice)}
                      </td>
                      <td className="py-3 px-4 text-center tabular-nums">
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          +{marginPercent}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <span
                            className={`font-bold tabular-nums px-2 py-0.5 rounded text-xs ${
                              isOutOfStock
                                ? 'bg-rose-100 text-rose-800'
                                : isLowStock
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {p.stock}
                          </span>
                          <button
                            onClick={() => {
                              setAdjustingStockProduct(p);
                              setStockDelta(0);
                            }}
                            title="Adjust Stock Quantity"
                            className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-200"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>{p.warrantyPeriod || 'None'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-[140px] truncate">
                        {p.supplierName || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setBarcodeProduct(p)}
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-indigo-50"
                            title="Generate & Print Barcode / QR Label"
                          >
                            <Barcode className="w-3.5 h-3.5 text-indigo-600" />
                          </button>
                          <button
                            onClick={() => handleOpenEditProduct(p)}
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-slate-100"
                            title="Edit Product"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete ${p.name}?`)) {
                                deleteProduct(p.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Add / Edit Product */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingProduct ? 'Edit Product Catalog Item' : 'Add New Product to Inventory'}
              </h2>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              {/* Product Name & Model */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hikvision 2MP Bullet Camera"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Model
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DS-2CE16D0T"
                    value={formModel}
                    onChange={(e) => setFormModel(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {/* Brand & Category with quick add inline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Brand Name *</label>
                    <button
                      type="button"
                      onClick={() => setIsBrandModalOpen(true)}
                      className="text-[11px] text-indigo-600 hover:underline"
                    >
                      + Add Brand
                    </button>
                  </div>
                  <select
                    value={formBrandId}
                    onChange={(e) => setFormBrandId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Category Name *</label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(true)}
                      className="text-[11px] text-indigo-600 hover:underline"
                    >
                      + Add Category
                    </button>
                  </div>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Buying Price & Selling Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Buying Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 150.00"
                    value={formBuyingPrice}
                    onChange={(e) => setFormBuyingPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Selling Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 199.99"
                    value={formSellingPrice}
                    onChange={(e) => setFormSellingPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold tabular-nums"
                  />
                </div>
              </div>

              {/* Current Stock Quantity & Warranty Period */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Current Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Warranty Period *
                  </label>
                  <select
                    value={formWarranty}
                    onChange={(e) => setFormWarranty(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="None">None / No Warranty</option>
                    <option value="3 Months">3 Months</option>
                    <option value="6 Months">6 Months</option>
                    <option value="1 Year">1 Year (12 Months)</option>
                    <option value="18 Months">18 Months</option>
                    <option value="2 Years">2 Years (24 Months)</option>
                    <option value="3 Years">3 Years</option>
                    <option value="Lifetime">Lifetime Replacement</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Stock Adjustment */}
      {adjustingStockProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Adjust Physical Stock</h2>
              <button onClick={() => setAdjustingStockProduct(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStockAdjustmentSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <div className="font-bold text-slate-900">{adjustingStockProduct.name}</div>
                <div className="text-slate-500 text-[11px]">
                  Current Stock: <span className="font-bold text-slate-800">{adjustingStockProduct.stock} units</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Stock Adjustment Delta (+ or -)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={stockDelta}
                    onChange={(e) => setStockDelta(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold tabular-nums"
                  />
                  <div className="text-xs text-slate-500 whitespace-nowrap">
                    New total: <span className="font-bold text-indigo-700">{Math.max(0, adjustingStockProduct.stock + stockDelta)}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustingStockProduct(null)}
                  className="px-3 py-2 bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg"
                >
                  Confirm Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Manage Categories */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Manage Product Categories</h2>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <form onSubmit={handleAddCategorySubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="New category name (e.g. Smart Wearables)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-slate-900 text-white font-semibold rounded-lg shrink-0"
                >
                  Add
                </button>
              </form>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-60 overflow-y-auto">
                {categories.map((cat) => (
                  <div key={cat.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">{cat.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {products.filter((p) => p.categoryId === cat.id).length} products attached
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-1.5 bg-slate-100 text-slate-700 font-medium rounded-lg"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Manage Brands */}
      {isBrandModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Manage Product Brands</h2>
              <button onClick={() => setIsBrandModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <form onSubmit={handleAddBrandSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="New brand name (e.g. Sony, Anker)"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-slate-900 text-white font-semibold rounded-lg shrink-0"
                >
                  Add
                </button>
              </form>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-60 overflow-y-auto">
                {brands.map((br) => (
                  <div key={br.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">{br.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {products.filter((p) => p.brandId === br.id).length} products attached
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteBrand(br.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setIsBrandModalOpen(false)}
                  className="px-4 py-1.5 bg-slate-100 text-slate-700 font-medium rounded-lg"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Barcode & QR Generator Label Modal */}
      {barcodeProduct && (
        <BarcodeModal
          isOpen={!!barcodeProduct}
          onClose={() => setBarcodeProduct(null)}
          product={barcodeProduct}
        />
      )}

      {/* Barcode Camera & Gun Scanner Modal */}
      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(code) => {
          setSearchQuery(code);
          setIsScannerOpen(false);
        }}
        title="Scan Barcode to Locate Product"
      />
    </div>
  );
};
