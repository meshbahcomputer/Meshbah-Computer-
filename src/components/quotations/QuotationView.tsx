import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Copy,
  Edit2,
  Eye,
  Monitor,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  Quotation,
  QuotationCategory,
  QuotationItem,
  SaleItem,
} from '../../types';
import { A4QuotationSheet } from './A4QuotationSheet';

interface QuotationPreset {
  id: string;
  category: QuotationCategory;
  shortLabel: string;
  title: string;
  summary: string;
  installationCharge: number;
  notes: string;
  terms: string;
  items: {
    itemName: string;
    specification: string;
    brandName: string;
    warrantyPeriod: string;
    quantity: number;
    unitPrice: number;
  }[];
}

const QUOTATION_PRESETS: QuotationPreset[] = [
  {
    id: 'cctv-2cam',
    category: 'CCTV Camera',
    shortLabel: '2-Cam Shop CCTV',
    title: '2-Camera Hikvision 2MP HD CCTV Starter Package',
    summary: '2x 2MP Camera · 4CH DVR · 1TB HDD · Cable & Fitting',
    installationCharge: 1200,
    notes: 'Ideal for small shops & offices. Mobile live view setup included.',
    terms:
      '1. Quotation valid for 15 days.\n2. 50% advance upon order confirmation, balance after installation.\n3. Official warranty excludes physical, water, or lightning damage.',
    items: [
      {
        itemName: 'Hikvision DS-2CE16D0T-ITPF 2MP Outdoor Bullet Camera',
        specification: '1080p Full HD, IP67 Weatherproof, 20m Smart IR Night Vision',
        brandName: 'Hikvision',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 1850,
      },
      {
        itemName: 'Hikvision DS-2CE56D0T-IPF 2MP Indoor Dome Camera',
        specification: '1080p Full HD, 20m IR Indoor Surveillance',
        brandName: 'Hikvision',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 1750,
      },
      {
        itemName: 'Hikvision / Dahua 4-Channel 1080p DVR / XVR Recorder',
        specification: 'H.265+ Video Compression, HDMI/VGA, Mobile App View',
        brandName: 'Hikvision',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 4500,
      },
      {
        itemName: 'WD Purple 1TB Surveillance Hard Disk Drive',
        specification: '24/7 Continuous CCTV Storage',
        brandName: 'Western Digital',
        warrantyPeriod: '2 Years',
        quantity: 1,
        unitPrice: 4800,
      },
      {
        itemName: '12V 2A Power Adapter + BNC & DC Video Connectors (2 Sets)',
        specification: 'Regulated Adapter & Pure Copper Connectors',
        brandName: 'Standard',
        warrantyPeriod: '6 Months',
        quantity: 2,
        unitPrice: 350,
      },
      {
        itemName: 'Coaxial RG-59 + Power Combo Cable (50 Meter)',
        specification: 'Pure Copper Shielded Surveillance Cable',
        brandName: 'Hikvision',
        warrantyPeriod: 'None',
        quantity: 1,
        unitPrice: 1250,
      },
    ],
  },
  {
    id: 'cctv-4cam',
    category: 'CCTV Camera',
    shortLabel: '4-Cam Hikvision HD',
    title: '4-Camera Hikvision 2MP HD CCTV Complete Package',
    summary: '4x 2MP Camera · 4CH DVR · 2TB HDD · 100m Cable',
    installationCharge: 2000,
    notes: 'Complete 4-camera solution with mobile remote viewing.',
    terms:
      '1. Quotation valid for 15 days.\n2. 50% advance upon confirmation, 50% on handover.\n3. Extra cable beyond 100m billed at actual meter rate.',
    items: [
      {
        itemName: 'Hikvision DS-2CE16D0T-ITPF 2MP Outdoor Bullet Camera',
        specification: '1080p Full HD, IP67 Weatherproof, 20m IR',
        brandName: 'Hikvision',
        warrantyPeriod: '1 Year',
        quantity: 2,
        unitPrice: 1850,
      },
      {
        itemName: 'Hikvision DS-2CE56D0T-IPF 2MP Indoor Dome Camera',
        specification: '1080p Full HD, Indoor 20m Smart IR',
        brandName: 'Hikvision',
        warrantyPeriod: '1 Year',
        quantity: 2,
        unitPrice: 1750,
      },
      {
        itemName: 'Dahua / Hikvision 4-Channel 1080p XVR Recorder',
        specification: 'AI Motion Detection, Mobile App Live View',
        brandName: 'Dahua',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 4500,
      },
      {
        itemName: 'WD Purple 2TB Surveillance Hard Disk Drive',
        specification: '24/7 AllFrame CCTV Recording (Up to ~30 Days)',
        brandName: 'Western Digital',
        warrantyPeriod: '2 Years',
        quantity: 1,
        unitPrice: 6600,
      },
      {
        itemName: '12V 2A Power Supply + BNC & DC Connectors Set',
        specification: '4x Adapter + 8x BNC + 4x DC Pin',
        brandName: 'Standard',
        warrantyPeriod: '6 Months',
        quantity: 4,
        unitPrice: 350,
      },
      {
        itemName: 'RG-59 / Cat-6 Outdoor Surveillance Cable (100 Meter)',
        specification: 'Heavy-Duty Shielded Copper Cable Roll',
        brandName: 'Hikvision',
        warrantyPeriod: 'None',
        quantity: 1,
        unitPrice: 2200,
      },
    ],
  },
  {
    id: 'cctv-8cam',
    category: 'CCTV Camera',
    shortLabel: '8-Cam ColorVu Night',
    title: '8-Camera ColorVu Audio & Night Vision CCTV Package',
    summary: '8x Color Audio Camera · 8CH XVR · 2TB HDD · Setup',
    installationCharge: 3500,
    notes: '24/7 Full-Color Night Vision + Built-in Microphone Audio Recording.',
    terms:
      '1. Quotation valid for 15 days.\n2. Site survey & cable routing finalized before fitting.\n3. Official 1-year hardware warranty applies.',
    items: [
      {
        itemName: 'Hikvision 2MP ColorVu Audio Bullet Camera (Outdoor)',
        specification: 'Full-Color Night Vision 20m, Built-in Mic, IP67',
        brandName: 'Hikvision',
        warrantyPeriod: '1 Year',
        quantity: 4,
        unitPrice: 2450,
      },
      {
        itemName: 'Hikvision 2MP ColorVu Audio Dome Camera (Indoor)',
        specification: 'Full-Color Night Vision, Built-in Mic Audio',
        brandName: 'Hikvision',
        warrantyPeriod: '1 Year',
        quantity: 4,
        unitPrice: 2350,
      },
      {
        itemName: 'Dahua / Hikvision 8-Channel 1080p Audio-over-Coax XVR',
        specification: '8CH 1080p Support, HDMI/VGA, Mobile Cloud P2P',
        brandName: 'Dahua',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 7200,
      },
      {
        itemName: 'WD Purple 2TB Surveillance Hard Disk Drive',
        specification: 'AllFrame 24/7 Surveillance Storage',
        brandName: 'Western Digital',
        warrantyPeriod: '2 Years',
        quantity: 1,
        unitPrice: 6600,
      },
      {
        itemName: '12V 10A Central Metal Box Power Supply + BNC/DC Set',
        specification: '9-Port Regulated CCTV Power Distribution Box',
        brandName: 'Standard',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 2200,
      },
      {
        itemName: 'Cat-6 Outdoor / RG-59 Cable (200 Meter) + PVC Pipe/Clips',
        specification: 'Full Cabling & Conduit Accessories',
        brandName: 'Hikvision',
        warrantyPeriod: 'None',
        quantity: 1,
        unitPrice: 4400,
      },
    ],
  },
  {
    id: 'pc-office-i3',
    category: 'Computer',
    shortLabel: 'Office PC (Core i3)',
    title: 'Intel Core i3 12th Gen Office & Student Desktop PC Package',
    summary: 'Core i3-12100 · 8GB RAM · 256GB NVMe · 19" Monitor',
    installationCharge: 0,
    notes: 'Ready-to-use desktop build with OS & MS Office setup.',
    terms:
      '1. Quotation valid for 10 days; prices subject to market updates.\n2. Brand warranty applies component-wise as listed.',
    items: [
      {
        itemName: 'Intel Core i3-12100 12th Gen Desktop Processor',
        specification: '4 Cores, 8 Threads, Up to 4.30 GHz, UHD Graphics 730',
        brandName: 'Intel',
        warrantyPeriod: '3 Years Official',
        quantity: 1,
        unitPrice: 12800,
      },
      {
        itemName: 'Gigabyte / Asus H610M DDR4 LGA1700 Motherboard',
        specification: 'M.2 NVMe Slot, HDMI + VGA, USB 3.2',
        brandName: 'Asus',
        warrantyPeriod: '3 Years Official',
        quantity: 1,
        unitPrice: 9800,
      },
      {
        itemName: 'Kingston / Corsair 8GB DDR4 3200MHz Desktop RAM',
        specification: 'High-Speed DDR4 Memory Module',
        brandName: 'Kingston',
        warrantyPeriod: 'Lifetime',
        quantity: 1,
        unitPrice: 2450,
      },
      {
        itemName: 'Kingston NV2 256GB PCIe NVMe M.2 SSD',
        specification: 'Fast OS Boot & Application Loading',
        brandName: 'Kingston',
        warrantyPeriod: '3 Years',
        quantity: 1,
        unitPrice: 2950,
      },
      {
        itemName: 'Standard ATX Casing with 450W Power Supply',
        specification: 'Sleek Office Chassis + Power Cord',
        brandName: 'Standard',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 2800,
      },
      {
        itemName: 'HP / Dell 19-Inch HD LED Monitor',
        specification: 'Crisp Office Display with HDMI/VGA Support',
        brandName: 'HP',
        warrantyPeriod: '3 Years Official',
        quantity: 1,
        unitPrice: 8900,
      },
      {
        itemName: 'A4Tech Keyboard & Mouse Combo',
        specification: 'USB Wired Bangla/English Keyboard + Optical Mouse',
        brandName: 'A4Tech',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 1050,
      },
    ],
  },
  {
    id: 'pc-pro-i5',
    category: 'Computer',
    shortLabel: 'Pro PC (Core i5 12th)',
    title: 'Intel Core i5 12th Gen Pro Office & Graphic Desktop PC',
    summary: 'Core i5-12400 · 16GB RAM · 512GB NVMe · 22" IPS · UPS',
    installationCharge: 0,
    notes: 'Ideal for accounting, Photoshop/Illustrator, and heavy multitasking.',
    terms:
      '1. Quotation valid for 15 days.\n2. 100% authentic sealed components with official warranty card.',
    items: [
      {
        itemName: 'Intel Core i5-12400 12th Gen Desktop Processor',
        specification: '6 Cores, 12 Threads, Up to 4.40 GHz, UHD 730',
        brandName: 'Intel',
        warrantyPeriod: '3 Years Official',
        quantity: 1,
        unitPrice: 17500,
      },
      {
        itemName: 'Asus / Gigabyte H610M-K DDR4 Motherboard',
        specification: 'LGA1700 Socket, NVMe M.2, Gigabit LAN',
        brandName: 'Asus',
        warrantyPeriod: '3 Years Official',
        quantity: 1,
        unitPrice: 10200,
      },
      {
        itemName: 'Kingston Fury Beast 16GB DDR4 3200MHz RAM',
        specification: 'Single 16GB Heatsink Module',
        brandName: 'Kingston',
        warrantyPeriod: 'Lifetime',
        quantity: 1,
        unitPrice: 4400,
      },
      {
        itemName: 'Kingston NV2 512GB PCIe 4.0 NVMe M.2 SSD',
        specification: 'Up to 3500MB/s High-Speed NVMe Storage',
        brandName: 'Kingston',
        warrantyPeriod: '3 Years',
        quantity: 1,
        unitPrice: 4950,
      },
      {
        itemName: 'Mid-Tower ATX Casing with 500W PSU',
        specification: 'Cooling Fan & Front USB 3.0 Panel',
        brandName: 'Standard',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 3200,
      },
      {
        itemName: 'Dell 22-Inch FHD IPS Borderless Monitor',
        specification: '1920x1080 Full HD IPS Panel, HDMI + VGA',
        brandName: 'Dell',
        warrantyPeriod: '3 Years Official',
        quantity: 1,
        unitPrice: 11800,
      },
      {
        itemName: 'A4Tech Keyboard & Mouse + Prolink 650VA UPS',
        specification: 'Complete Desktop Peripherals & Power Backup',
        brandName: 'Prolink / A4Tech',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 4650,
      },
    ],
  },
  {
    id: 'pc-laptop-office',
    category: 'Computer',
    shortLabel: 'Laptop + Printer Bundle',
    title: 'Dell / HP Core i5 Laptop + Epson EcoTank Printer Office Bundle',
    summary: 'Core i5 Laptop · Epson L3210 Color Printer · Mouse & Bag',
    installationCharge: 0,
    notes: 'Complete portable office workstation with color print/scan/copy.',
    terms:
      '1. Official distributor warranty applies.\n2. Original Epson ink bottles included inside box.',
    items: [
      {
        itemName: 'Dell Inspiron 15 3520 (Intel Core i5 12th Gen, 8GB, 512GB SSD)',
        specification: '15.6" FHD 120Hz Display, Intel Iris Xe Graphics, Genuine Bag',
        brandName: 'Dell',
        warrantyPeriod: '2 Years Official',
        quantity: 1,
        unitPrice: 68500,
      },
      {
        itemName: 'Epson EcoTank L3210 All-in-One Color Printer',
        specification: 'Print, Scan, Copy with High-Yield Ink Tank System',
        brandName: 'Epson',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 21500,
      },
      {
        itemName: 'Wireless Optical Mouse + Laptop Cooling Stand',
        specification: 'Ergonomic Accessories Set',
        brandName: 'A4Tech',
        warrantyPeriod: '6 Months',
        quantity: 1,
        unitPrice: 1350,
      },
    ],
  },
];

const WARRANTY_OPTIONS = [
  'None',
  '6 Months',
  '1 Year',
  '2 Years',
  '2 Years Official',
  '3 Years',
  '3 Years Official',
  '5 Years',
  'Lifetime',
];

export const QuotationView: React.FC = () => {
  const {
    quotations,
    products,
    customers,
    users,
    currentUser,
    addQuotation,
    updateQuotation,
    deleteQuotation,
    recordSale,
    setActiveTab,
    formatMoney,
  } = useApp();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | QuotationCategory>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingQuotationId, setEditingQuotationId] = useState<string | null>(null);
  const [viewingQuotation, setViewingQuotation] = useState<Quotation | null>(null);
  const [quotationToDelete, setQuotationToDelete] = useState<Quotation | null>(null);
  const [convertingQuotation, setConvertingQuotation] = useState<Quotation | null>(null);
  const [convertNotice, setConvertNotice] = useState<string>('');

  // Builder Form State
  const [formCategory, setFormCategory] = useState<QuotationCategory>('CCTV Camera');
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formValidUntil, setFormValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split('T')[0];
  });
  const [formCustomerId, setFormCustomerId] = useState<string>('custom');
  const [formCustomerName, setFormCustomerName] = useState('');
  const [formCustomerPhone, setFormCustomerPhone] = useState('');
  const [formCustomerAddress, setFormCustomerAddress] = useState('');
  const [formAttentionTo, setFormAttentionTo] = useState('');
  const [formPreparedBy, setFormPreparedBy] = useState(currentUser?.name || '');
  const [formStatus, setFormStatus] = useState<Quotation['status']>('Sent');
  const [formItems, setFormItems] = useState<QuotationItem[]>([]);
  const [formDiscount, setFormDiscount] = useState('0');
  const [formInstallation, setFormInstallation] = useState('0');
  const [formNotes, setFormNotes] = useState('');
  const [formTerms, setFormTerms] = useState(
    '1. Quotation valid for 15 days from issue date.\n2. Official brand warranty applies to all genuine hardware.'
  );
  const [formError, setFormError] = useState('');

  // Store product picker inside Builder
  const [productPickerId, setProductPickerId] = useState('');

  // Computed totals for Builder
  const builderSubtotal = useMemo(() => {
    return formItems.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
  }, [formItems]);

  const builderInstallation = useMemo(() => {
    const v = parseFloat(formInstallation);
    return isNaN(v) ? 0 : Math.max(0, v);
  }, [formInstallation]);

  const builderDiscount = useMemo(() => {
    const v = parseFloat(formDiscount);
    return isNaN(v) ? 0 : Math.max(0, v);
  }, [formDiscount]);

  const builderGrandTotal = useMemo(() => {
    return Math.max(0, builderSubtotal + builderInstallation - builderDiscount);
  }, [builderSubtotal, builderInstallation, builderDiscount]);

  // Filtered Quotations List
  const filteredQuotations = useMemo(() => {
    return quotations.filter((qtn) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        qtn.quotationNo.toLowerCase().includes(q) ||
        qtn.title.toLowerCase().includes(q) ||
        qtn.customerName.toLowerCase().includes(q) ||
        qtn.customerPhone.toLowerCase().includes(q) ||
        qtn.items.some((i) => i.itemName.toLowerCase().includes(q));

      const matchesCategory = categoryFilter === 'all' || qtn.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || qtn.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [quotations, searchQuery, categoryFilter, statusFilter]);

  const cctvCount = useMemo(
    () => quotations.filter((q) => q.category === 'CCTV Camera').length,
    [quotations]
  );
  const computerCount = useMemo(
    () => quotations.filter((q) => q.category === 'Computer').length,
    [quotations]
  );
  const totalQuotedValue = useMemo(
    () => quotations.reduce((acc, q) => acc + q.grandTotal, 0),
    [quotations]
  );

  // Open new quotation from preset or blank category
  const openNewFromPreset = (preset: QuotationPreset) => {
    const today = new Date().toISOString().split('T')[0];
    const valid = new Date();
    valid.setDate(valid.getDate() + 15);

    setEditingQuotationId(null);
    setFormCategory(preset.category);
    setFormTitle(preset.title);
    setFormDate(today);
    setFormValidUntil(valid.toISOString().split('T')[0]);
    setFormCustomerId('custom');
    setFormCustomerName('');
    setFormCustomerPhone('');
    setFormCustomerAddress('');
    setFormAttentionTo('');
    setFormPreparedBy(currentUser?.name || '');
    setFormStatus('Sent');
    setFormDiscount('0');
    setFormInstallation(preset.installationCharge.toString());
    setFormNotes(preset.notes);
    setFormTerms(preset.terms);
    setFormError('');
    setProductPickerId('');
    setFormItems(
      preset.items.map((item, idx) => ({
        id: `qi-${Date.now()}-${idx}`,
        itemName: item.itemName,
        specification: item.specification,
        brandName: item.brandName,
        warrantyPeriod: item.warrantyPeriod,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.quantity * item.unitPrice,
      }))
    );
    setIsBuilderOpen(true);
  };

  const openBlankQuotation = (category: QuotationCategory) => {
    const today = new Date().toISOString().split('T')[0];
    const valid = new Date();
    valid.setDate(valid.getDate() + 15);

    setEditingQuotationId(null);
    setFormCategory(category);
    setFormTitle(
      category === 'CCTV Camera'
        ? 'CCTV Camera Surveillance Package Quotation'
        : category === 'Computer'
          ? 'Desktop Computer / Laptop Quotation'
          : 'Equipment & IT Solution Quotation'
    );
    setFormDate(today);
    setFormValidUntil(valid.toISOString().split('T')[0]);
    setFormCustomerId('custom');
    setFormCustomerName('');
    setFormCustomerPhone('');
    setFormCustomerAddress('');
    setFormAttentionTo('');
    setFormPreparedBy(currentUser?.name || '');
    setFormStatus('Draft');
    setFormDiscount('0');
    setFormInstallation(category === 'CCTV Camera' ? '1500' : '0');
    setFormNotes('');
    setFormTerms(
      '1. Quotation valid for 15 days from issue date.\n2. Official brand warranty applies to all genuine hardware.'
    );
    setFormError('');
    setProductPickerId('');
    setFormItems([
      {
        id: `qi-${Date.now()}`,
        itemName: '',
        specification: '',
        brandName: '',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 0,
        subtotal: 0,
      },
    ]);
    setIsBuilderOpen(true);
  };

  const openEditQuotation = (qtn: Quotation) => {
    setEditingQuotationId(qtn.id);
    setFormCategory(qtn.category);
    setFormTitle(qtn.title);
    setFormDate(qtn.date.split('T')[0]);
    setFormValidUntil(qtn.validUntil.split('T')[0]);
    setFormCustomerId('custom');
    setFormCustomerName(qtn.customerName);
    setFormCustomerPhone(qtn.customerPhone);
    setFormCustomerAddress(qtn.customerAddress || '');
    setFormAttentionTo(qtn.attentionTo || '');
    setFormPreparedBy(qtn.preparedBy || currentUser?.name || '');
    setFormStatus(qtn.status);
    setFormDiscount((qtn.discountAmount || 0).toString());
    setFormInstallation((qtn.installationCharge || 0).toString());
    setFormNotes(qtn.notes || '');
    setFormTerms(qtn.termsAndConditions || '');
    setFormError('');
    setProductPickerId('');
    setFormItems(qtn.items.map((item) => ({ ...item })));
    setIsBuilderOpen(true);
  };

  const handleSelectCustomer = (customerId: string) => {
    setFormCustomerId(customerId);
    if (customerId === 'custom') return;
    const found = customers.find((c) => c.id === customerId);
    if (found) {
      setFormCustomerName(found.name);
      setFormCustomerPhone(found.phone);
      setFormCustomerAddress(found.address || '');
      setFormAttentionTo(found.name);
    }
  };

  const handleAddProductFromInventory = (prodId: string) => {
    setProductPickerId(prodId);
    if (!prodId) return;
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;

    const newItem: QuotationItem = {
      id: `qi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: prod.id,
      itemName: prod.name,
      specification: [prod.model ? `Model: ${prod.model}` : '', prod.description || '']
        .filter(Boolean)
        .join(' · ')
        .slice(0, 120),
      brandName: prod.brandName,
      warrantyPeriod: prod.warrantyPeriod || '1 Year',
      quantity: 1,
      unitPrice: prod.sellingPrice,
      subtotal: prod.sellingPrice,
    };

    setFormItems((prev) => {
      // If there's only 1 blank starter row, replace it cleanly
      if (prev.length === 1 && !prev[0].itemName.trim() && prev[0].unitPrice === 0) {
        return [newItem];
      }
      return [...prev, newItem];
    });
    setProductPickerId('');
  };

  const handleAddBlankRow = () => {
    setFormItems((prev) => [
      ...prev,
      {
        id: `qi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemName: '',
        specification: '',
        brandName: '',
        warrantyPeriod: '1 Year',
        quantity: 1,
        unitPrice: 0,
        subtotal: 0,
      },
    ]);
  };

  const handleUpdateRow = (
    idx: number,
    field: keyof QuotationItem,
    value: string | number
  ) => {
    setFormItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, [field]: value };
        const qty = Math.max(1, Number(updated.quantity) || 1);
        const price = Math.max(0, Number(updated.unitPrice) || 0);
        updated.quantity = qty;
        updated.unitPrice = price;
        updated.subtotal = qty * price;
        return updated;
      })
    );
  };

  const handleRemoveRow = (idx: number) => {
    setFormItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Quotation title / subject is required.');
      return;
    }
    if (!formCustomerName.trim()) {
      setFormError('Customer / client name is required.');
      return;
    }
    const validItems = formItems.filter((item) => item.itemName.trim() !== '');
    if (validItems.length === 0) {
      setFormError('Please add at least one item to the quotation.');
      return;
    }

    const normalizedItems = validItems.map((item) => ({
      ...item,
      subtotal: item.quantity * item.unitPrice,
    }));

    const subtotal = normalizedItems.reduce((acc, i) => acc + i.subtotal, 0);
    const grandTotal = Math.max(0, subtotal + builderInstallation - builderDiscount);

    if (editingQuotationId) {
      updateQuotation(editingQuotationId, {
        category: formCategory,
        title: formTitle.trim(),
        date: formDate ? new Date(`${formDate}T12:00:00`).toISOString() : new Date().toISOString(),
        validUntil: formValidUntil,
        customerName: formCustomerName.trim(),
        customerPhone: formCustomerPhone.trim() || 'N/A',
        customerAddress: formCustomerAddress.trim() || undefined,
        attentionTo: formAttentionTo.trim() || undefined,
        items: normalizedItems,
        subtotal,
        discountAmount: builderDiscount,
        installationCharge: builderInstallation,
        grandTotal,
        status: formStatus,
        notes: formNotes.trim() || undefined,
        termsAndConditions: formTerms.trim() || undefined,
        preparedBy: formPreparedBy.trim() || currentUser?.name,
      });
    } else {
      const created = addQuotation({
        category: formCategory,
        title: formTitle.trim(),
        date: formDate ? new Date(`${formDate}T12:00:00`).toISOString() : new Date().toISOString(),
        validUntil: formValidUntil,
        customerName: formCustomerName.trim(),
        customerPhone: formCustomerPhone.trim() || 'N/A',
        customerAddress: formCustomerAddress.trim() || undefined,
        attentionTo: formAttentionTo.trim() || undefined,
        items: normalizedItems,
        subtotal,
        discountAmount: builderDiscount,
        installationCharge: builderInstallation,
        grandTotal,
        status: formStatus,
        notes: formNotes.trim() || undefined,
        termsAndConditions: formTerms.trim() || undefined,
        preparedBy: formPreparedBy.trim() || currentUser?.name,
      });
      setViewingQuotation(created);
    }

    setIsBuilderOpen(false);
  };

  const handleDuplicateQuotation = (qtn: Quotation) => {
    const valid = new Date();
    valid.setDate(valid.getDate() + 15);
    const cloned = addQuotation({
      category: qtn.category,
      title: qtn.title,
      date: new Date().toISOString(),
      validUntil: valid.toISOString().split('T')[0],
      customerName: `${qtn.customerName} (Copy)`,
      customerPhone: qtn.customerPhone,
      customerAddress: qtn.customerAddress,
      attentionTo: qtn.attentionTo,
      items: qtn.items.map((item, idx) => ({
        ...item,
        id: `qi-${Date.now()}-${idx}`,
      })),
      subtotal: qtn.subtotal,
      discountAmount: qtn.discountAmount,
      installationCharge: qtn.installationCharge,
      grandTotal: qtn.grandTotal,
      status: 'Draft',
      notes: qtn.notes,
      termsAndConditions: qtn.termsAndConditions,
      preparedBy: currentUser?.name || qtn.preparedBy,
    });
    openEditQuotation(cloned);
  };

  const handleConfirmConvertToSale = () => {
    if (!convertingQuotation) return;
    const saleItems: SaleItem[] = convertingQuotation.items.map((item) => {
      const matchedProd = item.productId
        ? products.find((p) => p.id === item.productId)
        : products.find((p) => p.name.toLowerCase() === item.itemName.toLowerCase());

      return {
        productId: matchedProd?.id || item.productId || `custom-${item.id}`,
        productName: item.itemName,
        sku: matchedProd?.sku || 'QUOTED-ITEM',
        barcode: matchedProd?.barcode || '',
        brandName: item.brandName || matchedProd?.brandName || 'Standard',
        categoryName: matchedProd?.categoryName || convertingQuotation.category,
        supplierId: matchedProd?.supplierId || '',
        supplierName: matchedProd?.supplierName || '',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        unitCost: matchedProd?.buyingPrice ?? Math.round(item.unitPrice * 0.8),
        subtotal: item.subtotal,
        warrantyPeriod: item.warrantyPeriod || '1 Year',
      };
    });

    if (convertingQuotation.installationCharge > 0) {
      saleItems.push({
        productId: `install-${Date.now()}`,
        productName: 'CCTV / System Installation & Configuration Charge',
        sku: 'SVC-INSTALL',
        barcode: '',
        brandName: 'Service',
        categoryName: convertingQuotation.category,
        supplierId: '',
        supplierName: '',
        quantity: 1,
        unitPrice: convertingQuotation.installationCharge,
        unitCost: 0,
        subtotal: convertingQuotation.installationCharge,
        warrantyPeriod: 'None',
      });
    }

    const subtotalWithInstall =
      convertingQuotation.subtotal + convertingQuotation.installationCharge;
    const grandTotal = convertingQuotation.grandTotal;
    const discountPct =
      subtotalWithInstall > 0
        ? Number(((convertingQuotation.discountAmount / subtotalWithInstall) * 100).toFixed(2))
        : 0;

    const createdSale = recordSale({
      customerName: convertingQuotation.customerName,
      customerPhone: convertingQuotation.customerPhone || 'N/A',
      items: saleItems,
      subtotal: subtotalWithInstall,
      discountAmount: convertingQuotation.discountAmount,
      discountPercent: discountPct,
      taxAmount: 0,
      grandTotal,
      paidAmount: grandTotal,
      dueAmount: 0,
      paymentMethod: 'Cash',
      cashierNote: `Converted from Quotation ${convertingQuotation.quotationNo}`,
      soldBy: convertingQuotation.preparedBy || currentUser?.name,
      sendSms: false,
    });

    updateQuotation(convertingQuotation.id, {
      status: 'Converted',
      convertedInvoiceNo: createdSale.invoiceNo,
    });
    setConvertingQuotation(null);
    setConvertNotice(
      `Quotation ${convertingQuotation.quotationNo} converted to Sale Invoice ${createdSale.invoiceNo}.`
    );
  };

  const cctvPresets = QUOTATION_PRESETS.filter((p) => p.category === 'CCTV Camera');
  const computerPresets = QUOTATION_PRESETS.filter((p) => p.category === 'Computer');

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Quotations — CCTV Camera &amp; Computer Estimates
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, edit, print A4 price quotations for CCTV surveillance systems, Desktop PCs, Laptops &amp; IT bundles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openBlankQuotation('CCTV Camera')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>New CCTV Quotation</span>
          </button>
          <button
            type="button"
            onClick={() => openBlankQuotation('Computer')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>New Computer Quotation</span>
          </button>
          <button
            type="button"
            onClick={() => openBlankQuotation('Custom')}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Custom</span>
          </button>
        </div>
      </div>

      {/* Conversion confirmation banner */}
      {convertNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{convertNotice}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('sell_list')}
              className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-md transition-colors"
            >
              Open Sell List
            </button>
            <button
              type="button"
              onClick={() => setConvertNotice('')}
              className="p-1 text-emerald-700 hover:text-emerald-950"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Quotations</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {quotations.length}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Saved estimates &amp; proposals
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">CCTV Camera Quotations</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {cctvCount}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            2CH / 4CH / 8CH surveillance quotes
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Computer Quotations</span>
          <div className="text-2xl font-bold text-indigo-700 tabular-nums mt-1">
            {computerCount}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Desktop PC builds &amp; laptop bundles
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">Total Quoted Value</span>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatMoney(totalQuotedValue)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Combined estimate pipeline
          </span>
        </div>
      </div>

      {/* Quick CCTV Camera & Computer Package Templates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* CCTV Templates */}
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-slate-800" />
              <h2 className="text-sm font-bold text-slate-900">
                Ready CCTV Camera Quotation Templates
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">1-Click Load &amp; Customize</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {cctvPresets.map((preset) => {
              const estTotal =
                preset.items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0) +
                preset.installationCharge;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => openNewFromPreset(preset)}
                  className="text-left p-3 rounded-lg border border-slate-200 hover:border-slate-900 hover:bg-slate-50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-xs text-slate-900">{preset.shortLabel}</div>
                    <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {preset.summary}
                    </div>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatMoney(estTotal)}
                    </span>
                    <span className="text-indigo-700 font-semibold">Use →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Computer Templates */}
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-indigo-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Ready Computer &amp; Laptop Quotation Templates
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">1-Click Load &amp; Customize</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {computerPresets.map((preset) => {
              const estTotal =
                preset.items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0) +
                preset.installationCharge;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => openNewFromPreset(preset)}
                  className="text-left p-3 rounded-lg border border-slate-200 hover:border-indigo-600 hover:bg-indigo-50/40 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-xs text-slate-900">{preset.shortLabel}</div>
                    <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {preset.summary}
                    </div>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="font-bold text-indigo-700 tabular-nums">
                      {formatMoney(estTotal)}
                    </span>
                    <span className="text-indigo-700 font-semibold">Use →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Saved Quotations Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium">
              {(['all', 'CCTV Camera', 'Computer', 'Networking & IT', 'Custom'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat === 'all' ? 'All Categories' : cat}
                  </button>
                )
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Approved">Approved</option>
              <option value="Converted">Converted</option>
              <option value="Expired">Expired</option>
            </select>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search quotation #, customer, title, item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Quotation # &amp; Date</th>
                <th className="py-3 px-4 font-semibold">Category &amp; Subject</th>
                <th className="py-3 px-4 font-semibold">Client / Customer</th>
                <th className="py-3 px-4 font-semibold text-center">Items</th>
                <th className="py-3 px-4 font-semibold text-right">Quoted Total</th>
                <th className="py-3 px-4 font-semibold text-center">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredQuotations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No quotations match your filter. Use a template above or create a new quotation.
                  </td>
                </tr>
              ) : (
                filteredQuotations.map((qtn) => (
                  <tr key={qtn.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-indigo-700 tabular-nums">
                        {qtn.quotationNo}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(qtn.date).toLocaleDateString()} · Valid{' '}
                        {new Date(qtn.validUntil).toLocaleDateString()}
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="text-[11px] font-semibold text-slate-500">
                        {qtn.category}
                      </div>
                      <div className="font-semibold text-slate-900 leading-snug">
                        {qtn.title}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{qtn.customerName}</div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {qtn.customerPhone}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center font-semibold tabular-nums text-slate-700">
                      {qtn.items.length}
                    </td>

                    <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                      {formatMoney(qtn.grandTotal)}
                      {qtn.installationCharge > 0 && (
                        <div className="text-[10px] font-normal text-slate-500">
                          incl. {formatMoney(qtn.installationCharge)} setup
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                          qtn.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : qtn.status === 'Converted'
                              ? 'bg-indigo-100 text-indigo-800'
                              : qtn.status === 'Sent'
                                ? 'bg-blue-100 text-blue-800'
                                : qtn.status === 'Expired'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {qtn.status}
                      </span>
                      {qtn.convertedInvoiceNo && (
                        <div className="text-[10px] font-mono text-indigo-700 mt-0.5">
                          {qtn.convertedInvoiceNo}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingQuotation(qtn)}
                          title="View & Print A4 Quotation"
                          className="px-2 py-1 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View / Print</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditQuotation(qtn)}
                          title="Edit Quotation"
                          className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDuplicateQuotation(qtn)}
                          title="Duplicate Quotation"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {qtn.status !== 'Converted' && (
                          <button
                            type="button"
                            onClick={() => setConvertingQuotation(qtn)}
                            title="Convert to Sale Invoice"
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setQuotationToDelete(qtn)}
                          title="Delete Quotation"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Create / Edit Quotation Builder */}
      {isBuilderOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {editingQuotationId ? 'Edit Quotation' : 'Create New Quotation'} ({formCategory})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Add products from store inventory or enter custom CCTV Camera / Computer parts &amp; specs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBuilderOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveQuotation}
              className="p-5 space-y-4 text-xs overflow-y-auto flex-1"
            >
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              {/* Row 1: Category, Subject Title, Status */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Quotation Category *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as QuotationCategory)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="CCTV Camera">CCTV Camera</option>
                    <option value="Computer">Computer</option>
                    <option value="Networking & IT">Networking &amp; IT</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>

                <div className="sm:col-span-6">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Quotation Subject / Package Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 4-Camera Hikvision 2MP CCTV Package / Core i5 PC Build"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as Quotation['status'])}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Approved">Approved</option>
                    <option value="Expired">Expired</option>
                    {formStatus === 'Converted' && <option value="Converted">Converted</option>}
                  </select>
                </div>
              </div>

              {/* Row 2: Customer & Dates */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Select Existing Customer (Optional)
                    </label>
                    <select
                      value={formCustomerId}
                      onChange={(e) => handleSelectCustomer(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                    >
                      <option value="custom">-- Type New / Custom Client --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Client / Customer Name *
                    </label>
                    <input
                      type="text"
                      placeholder="Client, School, Office, or Customer Name"
                      value={formCustomerName}
                      onChange={(e) => setFormCustomerName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      placeholder="017XX-XXXXXX"
                      value={formCustomerPhone}
                      onChange={(e) => setFormCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Client Address
                    </label>
                    <input
                      type="text"
                      placeholder="Shop / Office / Village Address"
                      value={formCustomerAddress}
                      onChange={(e) => setFormCustomerAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Attention To
                    </label>
                    <input
                      type="text"
                      placeholder="Contact person"
                      value={formAttentionTo}
                      onChange={(e) => setFormAttentionTo(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Issue Date</label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">Valid Until</label>
                    <input
                      type="date"
                      value={formValidUntil}
                      onChange={(e) => setFormValidUntil(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Add Item from Store Inventory + Add Custom Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2 flex-1">
                  <select
                    value={productPickerId}
                    onChange={(e) => handleAddProductFromInventory(e.target.value)}
                    className="flex-1 max-w-md px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                  >
                    <option value="">+ Pick Item from Store Inventory (Auto Price &amp; Warranty)...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatMoney(p.sellingPrice)} (Stock: {p.stock})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAddBlankRow}
                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs inline-flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Item Line</span>
                </button>
              </div>

              {/* Row 4: Line Items Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2 px-2.5 w-8 text-center">SL</th>
                        <th className="py-2 px-2.5 min-w-[210px]">Item Name &amp; Brand</th>
                        <th className="py-2 px-2.5 min-w-[200px]">Specification / Model</th>
                        <th className="py-2 px-2.5 w-32">Warranty</th>
                        <th className="py-2 px-2 w-16 text-center">Qty</th>
                        <th className="py-2 px-2.5 w-28 text-right">Unit Price</th>
                        <th className="py-2 px-2.5 w-28 text-right">Subtotal</th>
                        <th className="py-2 px-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {formItems.map((row, idx) => (
                        <tr key={row.id} className="align-top">
                          <td className="py-2 px-2.5 text-center font-bold text-slate-400 tabular-nums pt-3">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-2 space-y-1">
                            <input
                              type="text"
                              placeholder="Item name (e.g. Hikvision 2MP Camera)"
                              value={row.itemName}
                              onChange={(e) => handleUpdateRow(idx, 'itemName', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs font-semibold"
                            />
                            <input
                              type="text"
                              placeholder="Brand (e.g. Hikvision, Intel, Dell)"
                              value={row.brandName || ''}
                              onChange={(e) => handleUpdateRow(idx, 'brandName', e.target.value)}
                              className="w-full px-2.5 py-1 border border-slate-200 rounded text-[11px] text-slate-600"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <textarea
                              rows={2}
                              placeholder="Specs, resolution, capacity, model..."
                              value={row.specification || ''}
                              onChange={(e) =>
                                handleUpdateRow(idx, 'specification', e.target.value)
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[11px]"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={row.warrantyPeriod}
                              onChange={(e) =>
                                handleUpdateRow(idx, 'warrantyPeriod', e.target.value)
                              }
                              className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs"
                            >
                              {WARRANTY_OPTIONS.map((w) => (
                                <option key={w} value={w}>
                                  {w}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(e) =>
                                handleUpdateRow(idx, 'quantity', parseInt(e.target.value, 10) || 1)
                              }
                              className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs text-center font-bold tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={row.unitPrice}
                              onChange={(e) =>
                                handleUpdateRow(idx, 'unitPrice', parseFloat(e.target.value) || 0)
                              }
                              className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs text-right font-semibold tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-slate-900 tabular-nums pt-3">
                            {formatMoney(row.quantity * row.unitPrice)}
                          </td>
                          <td className="py-2 px-1 text-center pt-2.5">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(idx)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                              title="Remove row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Row 5: Notes, Terms, & Financial Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Prepared By (Staff / Proprietor)
                      </label>
                      <select
                        value={formPreparedBy}
                        onChange={(e) => setFormPreparedBy(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                      >
                        {users.map((u) => (
                          <option key={u.id} value={u.name}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Quotation Note
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Free software & mobile app setup included"
                        value={formNotes}
                        onChange={(e) => setFormNotes(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Terms &amp; Conditions
                    </label>
                    <textarea
                      rows={3}
                      value={formTerms}
                      onChange={(e) => setFormTerms(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 font-medium">Equipment Subtotal:</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatMoney(builderSubtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-3 text-xs">
                    <label className="text-slate-600 font-medium">
                      Installation / Cabling Fee:
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formInstallation}
                      onChange={(e) => setFormInstallation(e.target.value)}
                      className="w-28 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-right font-semibold tabular-nums"
                    />
                  </div>

                  <div className="flex justify-between items-center gap-3 text-xs">
                    <label className="text-slate-600 font-medium">Discount Amount:</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formDiscount}
                      onChange={(e) => setFormDiscount(e.target.value)}
                      className="w-28 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-right font-semibold tabular-nums"
                    />
                  </div>

                  <div className="pt-2.5 border-t border-slate-300 flex justify-between items-center text-sm font-extrabold text-slate-900">
                    <span>Estimated Grand Total:</span>
                    <span className="text-lg text-indigo-700 tabular-nums">
                      {formatMoney(builderGrandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsBuilderOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-xs"
                >
                  {editingQuotationId ? 'Save Changes' : 'Save & Preview A4 Quotation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: View & Print A4 Quotation (Portal isolated for single-page A4 print) */}
      {viewingQuotation &&
        createPortal(
          <div className="a4-print-root print-a4-mode fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs print:backdrop-blur-none flex items-center justify-center p-2 sm:p-4 print:static print:inset-auto print:p-0 print:bg-white print:block print:overflow-visible">
            <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] print:block print:w-full print:max-w-none print:max-h-none print:overflow-visible print:shadow-none print:border-none print:rounded-none">
              <div className="no-print p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-bold text-slate-900 block">
                    {viewingQuotation.title}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {viewingQuotation.quotationNo} · {viewingQuotation.category}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingQuotation;
                      setViewingQuotation(null);
                      openEditQuotation(target);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  {viewingQuotation.status !== 'Converted' && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewingQuotation;
                        setViewingQuotation(null);
                        setConvertingQuotation(target);
                      }}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Convert to Sale</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print A4 Quotation</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewingQuotation(null)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div
                id="printable-receipt"
                className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100 print:p-0 print:bg-white print:overflow-visible"
              >
                <div className="w-full flex justify-center py-2 print:py-0 print:block">
                  <A4QuotationSheet quotation={viewingQuotation} />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL: Convert Quotation to Sale Invoice Confirmation */}
      {convertingQuotation && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden p-5 text-xs space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Convert Quotation to Sale Invoice?
            </h3>
            <p className="text-slate-600">
              This will generate a new Sales Invoice in <strong>Sell List</strong> for{' '}
              <strong>{convertingQuotation.customerName}</strong> totaling{' '}
              <strong className="tabular-nums">
                {formatMoney(convertingQuotation.grandTotal)}
              </strong>{' '}
              and mark <strong>{convertingQuotation.quotationNo}</strong> as Converted.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConvertingQuotation(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmConvertToSale}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg"
              >
                Yes, Create Sale Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Delete Quotation Confirmation */}
      {quotationToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">Delete Quotation?</h3>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to delete{' '}
              <strong className="text-slate-800">{quotationToDelete.quotationNo}</strong> (
              {quotationToDelete.title})?
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setQuotationToDelete(null)}
                className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteQuotation(quotationToDelete.id);
                  setQuotationToDelete(null);
                }}
                className="flex-1 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-xs"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
