'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  GripVertical,
  HelpCircle,
  Image as ImageIcon,
  Mail,
  MessageSquare,
  Package,
  Play,
  Plus,
  Printer,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useWorkspace,
  type InventoryAdjustmentLine,
  type ProductCategoryRecord,
  type ProductServiceRecord,
  type SalesOrderRecord,
} from '@/components/WorkspaceContext';

export type ProductsViewId =
  | 'landing'
  | 'categories'
  | 'detail'
  | 'adjust'
  | 'orders'
  | 'order-detail';

interface ProductsServicesWorkflowProps {
  initialView?: ProductsViewId;
  openNewOnMount?: boolean;
  defaultItemType?: 'Service' | 'Inventory' | 'Non-inventory';
}

interface ProductFormDraft {
  id?: string;
  name: string;
  itemType: 'Service' | 'Inventory' | 'Non-inventory';
  sku: string;
  category: string;
  salesDescription: string;
  price: string;
  cost: string;
  incomeAccount: string;
  purchaseFromVendor: boolean;
  purchaseDescription: string;
  expenseAccount: string;
  preferredVendor: string;
  qtyOnHand: string;
  asOfDate: string;
  reorderPoint: string;
  inventoryAssetAccount: string;
  imageUrl?: string;
  status: 'Active' | 'Inactive';
}

function makeBlankProductDraft(
  defaultType: 'Service' | 'Inventory' | 'Non-inventory' = 'Inventory'
): ProductFormDraft {
  return {
    name: '',
    itemType: defaultType,
    sku: '',
    category: 'Uncategorized',
    salesDescription: '',
    price: '0',
    cost: '0',
    incomeAccount: 'Services',
    purchaseFromVendor: false,
    purchaseDescription: '',
    expenseAccount: 'Cost of Goods Sold',
    preferredVendor: '',
    qtyOnHand: '0',
    asOfDate: '12/13/2026',
    reorderPoint: '0',
    inventoryAssetAccount: 'Inventory Asset',
    status: 'Active',
  };
}

function flattenCategories(
  categories: ProductCategoryRecord[],
  parentId: string | null = null,
  depth = 0
): { cat: ProductCategoryRecord; depth: number }[] {
  const result: { cat: ProductCategoryRecord; depth: number }[] = [];
  for (const cat of categories) {
    if (cat.parentId === parentId) {
      result.push({ cat, depth });
      result.push(...flattenCategories(categories, cat.id, depth + 1));
    }
  }
  return result;
}

let adjLineSeq = 100;

export default function ProductsServicesWorkflow({
  initialView = 'landing',
  openNewOnMount = false,
  defaultItemType = 'Inventory',
}: ProductsServicesWorkflowProps) {
  const router = useRouter();
  const {
    products,
    productCategories,
    vendors,
    inventoryAdjustmentLines,
    inventoryAdjustments,
    salesOrders,
    saveProductService,
    toggleProductServiceStatus,
    saveProductCategory,
    deleteProductCategory,
    saveInventoryAdjustment,
    saveSalesOrder,
    recordInvoice,
    showToast,
  } = useWorkspace();

  const [activeView, setActiveView] = useState<ProductsViewId>(initialView);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.id || 'prod-services'
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    salesOrders[0]?.id || 'so-100'
  );

  // Landing filters & selection
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Service' | 'Inventory' | 'Non-inventory'>('All');
  const [statusFilter, setStatusFilter] = useState<'Active' | 'Inactive' | 'All'>('Active');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedRowIds, setSelectedRowIds] = useState<Record<string, boolean>>({});
  const [rowsPerPage, setRowsPerPage] = useState<10 | 25>(10);
  const [sortByName, setSortByName] = useState(false);
  const [inlineEditing, setInlineEditing] = useState(false);
  const [groupByCategory, setGroupByCategory] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Popovers & Drawers
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [detailMoreOpen, setDetailMoreOpen] = useState(false);
  const [filtersPopoverOpen, setFiltersPopoverOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [accOpen, setAccOpen] = useState({
    sort: false,
    rows: false,
    columns: false,
    filters: true,
  });
  const [visibleCols, setVisibleCols] = useState({
    name: true,
    salesDescription: true,
    category: true,
    sku: true,
    type: true,
    price: true,
    cost: true,
  });
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [openCatMenuId, setOpenCatMenuId] = useState<string | null>(null);

  // Product Drawer
  const [productDrawerOpen, setProductDrawerOpen] = useState(openNewOnMount);
  const [productDraft, setProductDraft] = useState<ProductFormDraft>(() =>
    makeBlankProductDraft(defaultItemType)
  );
  const [sectionCollapsed, setSectionCollapsed] = useState({
    basic: false,
    sales: false,
    purchasing: false,
    inventory: false,
  });
  const [productError, setProductError] = useState('');

  // Categories Modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState<{
    id?: string;
    name: string;
    parentId: string | null;
  }>({ name: '', parentId: null });

  // Inventory Adjustment State
  const [adjDate, setAdjDate] = useState('11/15/2023');
  const [adjRefNo, setAdjRefNo] = useState(() => String(87 + inventoryAdjustments.length));
  const [adjStore, setAdjStore] = useState('Main Store');
  const [adjReason, setAdjReason] = useState('Damaged Goods');
  const [adjAccount, setAdjAccount] = useState('Inventory Shrinkage');
  const [adjLines, setAdjLines] = useState<InventoryAdjustmentLine[]>(() =>
    inventoryAdjustmentLines.map((l) => ({ ...l }))
  );
  const [newVariantModalOpen, setNewVariantModalOpen] = useState(false);
  const [newVariantDraft, setNewVariantDraft] = useState({
    variantName: '',
    sku: '',
    qtyOnHand: '0',
    newQty: '0',
  });

  // Modals for Report, Audit, Help, Feedback, New Order, Print Preview
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [newOrderModalOpen, setNewOrderModalOpen] = useState(false);
  const [newOrderDraft, setNewOrderDraft] = useState({
    customerName: 'The Coffee Store',
    email: 'orders@thecoffeestore.com',
    channel: 'Shopify' as 'Shopify' | 'eBay' | 'Direct',
    itemName: 'Smart Coffee Grinder',
    qty: '2',
    price: '149.00',
  });
  const [orderPrintModalOpen, setOrderPrintModalOpen] = useState(false);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0],
    [products, selectedProductId]
  );

  const selectedOrderIndex = useMemo(() => {
    const idx = salesOrders.findIndex((o) => o.id === selectedOrderId);
    return idx >= 0 ? idx : 0;
  }, [salesOrders, selectedOrderId]);
  const selectedOrder: SalesOrderRecord | undefined = salesOrders[selectedOrderIndex];

  const orderedCategories = useMemo(() => {
    const flat = flattenCategories(productCategories, null, 0);
    // Include any orphaned categories just in case
    const seen = new Set(flat.map((f) => f.cat.id));
    for (const c of productCategories) {
      if (!seen.has(c.id)) flat.push({ cat: c, depth: 0 });
    }
    return flat;
  }, [productCategories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (typeFilter !== 'All' && p.itemType !== typeFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.salesDescription.toLowerCase().includes(q)
      );
    });
    if (sortByName) {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [products, searchQuery, typeFilter, statusFilter, categoryFilter, sortByName]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredProducts.slice(start, start + rowsPerPage);
  }, [filteredProducts, safePage, rowsPerPage]);

  const openNewProductDrawer = (
    type: 'Service' | 'Inventory' | 'Non-inventory' = 'Inventory'
  ) => {
    setProductDraft(makeBlankProductDraft(type));
    setProductError('');
    setProductDrawerOpen(true);
  };

  const openEditProductDrawer = (item: ProductServiceRecord) => {
    setProductDraft({
      id: item.id,
      name: item.name,
      itemType: item.itemType,
      sku: item.sku,
      category: item.category,
      salesDescription: item.salesDescription,
      price: String(item.price),
      cost: String(item.cost),
      incomeAccount: item.incomeAccount,
      purchaseFromVendor: item.purchaseFromVendor,
      purchaseDescription: item.purchaseDescription,
      expenseAccount: item.expenseAccount,
      preferredVendor: item.preferredVendor,
      qtyOnHand: String(item.qtyOnHand),
      asOfDate: item.asOfDate,
      reorderPoint: String(item.reorderPoint),
      inventoryAssetAccount: item.inventoryAssetAccount,
      imageUrl: item.imageUrl,
      status: item.status,
    });
    setProductError('');
    setProductDrawerOpen(true);
  };

  const handleSaveProduct = (mode: 'close' | 'new') => {
    if (!productDraft.name.trim()) {
      setProductError('Product or service name is required.');
      return;
    }
    const saved = saveProductService({
      id: productDraft.id,
      name: productDraft.name.trim(),
      itemType: productDraft.itemType,
      sku: productDraft.sku.trim(),
      category: productDraft.category || 'Uncategorized',
      salesDescription: productDraft.salesDescription.trim(),
      price: Number(productDraft.price) || 0,
      cost: Number(productDraft.cost) || 0,
      incomeAccount: productDraft.incomeAccount || 'Services',
      purchaseFromVendor: productDraft.purchaseFromVendor,
      purchaseDescription: productDraft.purchaseDescription.trim(),
      expenseAccount: productDraft.expenseAccount || 'Cost of Goods Sold',
      preferredVendor: productDraft.preferredVendor,
      qtyOnHand: Number(productDraft.qtyOnHand) || 0,
      asOfDate: productDraft.asOfDate || '12/13/2026',
      reorderPoint: Number(productDraft.reorderPoint) || 0,
      inventoryAssetAccount: productDraft.inventoryAssetAccount || 'Inventory Asset',
      imageUrl: productDraft.imageUrl,
      status: productDraft.status,
    });
    setSelectedProductId(saved.id);
    if (mode === 'new') {
      setProductDraft(makeBlankProductDraft(productDraft.itemType));
      setProductError('');
    } else {
      setProductDrawerOpen(false);
    }
  };

  const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProductDraft((p) => ({ ...p, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveAdjustment = (closeAfter: boolean) => {
    saveInventoryAdjustment({
      refNo: adjRefNo,
      adjustmentDate: adjDate,
      store: adjStore,
      reason: adjReason,
      adjustmentAccount: adjAccount,
      lines: adjLines,
    });
    setAdjLines((prev) => prev.map((l) => ({ ...l, qtyOnHand: l.newQty })));
    if (closeAfter) {
      setActiveView('landing');
    }
  };

  const handleCloneOrder = (order: SalesOrderRecord) => {
    const nextNum = 100 + salesOrders.length;
    const cloned = saveSalesOrder({
      ...order,
      id: undefined,
      orderNo: `#SO${nextNum}`,
      status: 'Draft',
      invoicedAmount: 0,
      paidAmount: 0,
      fulfilledUnits: 0,
    });
    setSelectedOrderId(cloned.id);
  };

  const handleCreateNewOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, Number(newOrderDraft.qty) || 1);
    const price = Math.max(0, Number(newOrderDraft.price) || 0);
    const subtotal = qty * price;
    const taxAmount = Number((subtotal * 0.07).toFixed(2));
    const total = Number((subtotal + taxAmount).toFixed(2));
    const nextNum = 100 + salesOrders.length;
    const created = saveSalesOrder({
      orderNo: `#SO${nextNum}`,
      issueDate: 'December 13 2026',
      shipmentDate: 'December 20 2026',
      customerName: newOrderDraft.customerName.trim() || 'Sample Customer',
      email: newOrderDraft.email.trim(),
      billTo: newOrderDraft.customerName.trim() || 'Sample Customer',
      shipTo: newOrderDraft.customerName.trim() || 'Sample Customer',
      shipFrom: 'Primary Warehouse',
      channel: newOrderDraft.channel,
      channelTag: 'B2B eCommerce',
      currency: 'United States Dollar',
      totalsAre: 'Tax Exclusive',
      lines: [
        {
          id: `sol-${Date.now()}`,
          itemName: newOrderDraft.itemName.trim() || 'Services',
          variant: 'Standard',
          qty,
          available: qty + 5,
          price,
          discountPct: 0,
          taxPct: 7,
          total: subtotal,
        },
      ],
      subtotal,
      taxAmount,
      total,
      invoicedAmount: 0,
      paidAmount: 0,
      fulfilledUnits: 0,
      status: 'Finalized',
    });
    setSelectedOrderId(created.id);
    setNewOrderModalOpen(false);
    setActiveView('order-detail');
  };

  const handleInvoiceAllOrder = (order: SalesOrderRecord) => {
    recordInvoice({
      invoiceNo: order.orderNo.replace('#', ''),
      customerName: order.customerName,
      email: order.email,
      terms: 'Net 30',
      invoiceDate: '12/13/2026',
      dueDate: '01/12/2027',
      total: order.total,
      depositAmount: 0,
      balanceDue: order.total,
      status: 'sent',
    });
    saveSalesOrder({
      ...order,
      invoicedAmount: order.total,
      status: 'Invoiced',
    });
  };

  const handlePackAllOrder = (order: SalesOrderRecord) => {
    const totalUnits = order.lines.reduce((s, l) => s + l.qty, 0);
    saveSalesOrder({
      ...order,
      fulfilledUnits: totalUnits,
    });
    showToast(`Packed all ${totalUnits} units for ${order.orderNo}`);
  };

  const startIdx = filteredProducts.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1;
  const endIdx = Math.min(safePage * rowsPerPage, filteredProducts.length);

  return (
    <div className="min-h-full bg-white text-neutral-900">
      {/* =========================================
          VIEW 1: LANDING VIEW (Products & services)
         ========================================= */}
      {activeView === 'landing' && (
        <div className="mx-auto w-full max-w-[1440px] space-y-5 bg-white px-4 py-6 sm:px-8">
          {/* Unified Breadcrumb & Aligned Header */}
          <div className="space-y-2 border-b border-neutral-200 pb-4">
            <div className="flex items-center gap-1.5 text-[12px] text-neutral-500">
              <span>Catalog</span>
              <span>/</span>
              <span className="font-medium text-neutral-900">Products &amp; services</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Products &amp; services
              </h1>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
                  <span>Give feedback</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(true)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
                  aria-label="Help"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((o) => !o)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
                  >
                    <span>More</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {moreMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setMoreMenuOpen(false)}
                      />
                      <div className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setActiveView('categories');
                          }}
                          className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                        >
                          Manage categories
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setReportModalOpen(true);
                          }}
                          className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                        >
                          Run reports
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setActiveView('orders');
                          }}
                          className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                        >
                          Orders
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setActiveView('adjust');
                          }}
                          className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                        >
                          Adjust
                        </button>
                      </div>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openNewProductDrawer('Inventory')}
                  className="inline-flex h-9 items-center rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  New product/service
                </button>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search by name, SKU or category"
                    className="h-9 w-64 rounded-md border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter by product type"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(
                      e.target.value as 'All' | 'Service' | 'Inventory' | 'Non-inventory'
                    );
                    setCurrentPage(1);
                  }}
                  className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="All">All</option>
                  <option value="Service">Service</option>
                  <option value="Inventory">Inventory</option>
                  <option value="Non-inventory">Non-inventory</option>
                </select>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as 'Active' | 'Inactive' | 'All');
                    setCurrentPage(1);
                  }}
                  className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="All">All statuses</option>
                </select>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setFiltersPopoverOpen((o) => !o)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-[#0056b3] hover:bg-neutral-50"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Filters</span>
                  </button>
                  {filtersPopoverOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setFiltersPopoverOpen(false)}
                      />
                      <div className="absolute left-0 top-10 z-30 w-72 rounded-lg border border-neutral-200 bg-white p-4 shadow-xl">
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-[13px] font-semibold">Filters</span>
                          <button
                            type="button"
                            onClick={() => setFiltersPopoverOpen(false)}
                            className="text-neutral-500 hover:text-neutral-900"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <label className="mb-1 block text-[11.5px] text-neutral-600">
                              Category
                            </label>
                            <select
                              value={categoryFilter}
                              onChange={(e) => setCategoryFilter(e.target.value)}
                              className="h-8 w-full rounded border border-neutral-300 bg-white px-2.5 text-[12.5px]"
                            >
                              <option value="All">All categories</option>
                              {orderedCategories.map(({ cat }) => (
                                <option key={cat.id} value={cat.name}>
                                  {cat.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11.5px] text-neutral-600">
                              Type
                            </label>
                            <select
                              value={typeFilter}
                              onChange={(e) =>
                                setTypeFilter(
                                  e.target.value as
                                    | 'All'
                                    | 'Service'
                                    | 'Inventory'
                                    | 'Non-inventory'
                                )
                              }
                              className="h-8 w-full rounded border border-neutral-300 bg-white px-2.5 text-[12.5px]"
                            >
                              <option value="All">All Types</option>
                              <option value="Service">Service</option>
                              <option value="Inventory">Inventory</option>
                              <option value="Non-inventory">Non-inventory</option>
                            </select>
                          </div>
                        </div>
                        <div className="mt-4 flex justify-between">
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setTypeFilter('All');
                              setStatusFilter('Active');
                              setCategoryFilter('All');
                              setFiltersPopoverOpen(false);
                            }}
                            className="h-8 rounded border border-neutral-300 bg-white px-3 text-[12.5px]"
                          >
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => setFiltersPopoverOpen(false)}
                            className="h-8 rounded bg-emerald-800 px-3 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-700 hover:text-neutral-950"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Customize</span>
              </button>
            </div>

            {/* Table Container */}
            <div className="overflow-visible rounded-lg border border-neutral-200 bg-white">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all products"
                        checked={
                          paginatedProducts.length > 0 &&
                          paginatedProducts.every((p) => selectedRowIds[p.id])
                        }
                        onChange={(e) => {
                          const checked = e.target.checked;
                          const next: Record<string, boolean> = {};
                          if (checked) {
                            for (const p of paginatedProducts) next[p.id] = true;
                          }
                          setSelectedRowIds(next);
                        }}
                        className="h-4 w-4 accent-emerald-800"
                      />
                    </th>
                    {visibleCols.name && <th className="px-4 py-3">Name</th>}
                    {visibleCols.salesDescription && (
                      <th className="px-4 py-3">Sales Description</th>
                    )}
                    {visibleCols.category && <th className="px-4 py-3">Category</th>}
                    {visibleCols.sku && <th className="px-4 py-3">SKU</th>}
                    {visibleCols.type && <th className="px-4 py-3">Type</th>}
                    {visibleCols.price && <th className="px-4 py-3 text-right">Price</th>}
                    {visibleCols.cost && <th className="px-4 py-3 text-right">Cost</th>}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[13px]">
                  {paginatedProducts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-10 text-center text-[13px] text-neutral-500"
                      >
                        No products or services found.
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((item, idx) => {
                      const prevCat =
                        idx > 0 ? paginatedProducts[idx - 1].category : null;
                      const showGroupHeader =
                        groupByCategory && item.category !== prevCat;
                      const rowMenuOpen = openRowMenuId === item.id;
                      return (
                        <React.Fragment key={item.id}>
                          {showGroupHeader && (
                            <tr className="bg-neutral-50/70">
                              <td
                                colSpan={9}
                                className="px-4 py-2 text-[11.5px] font-semibold uppercase tracking-wide text-neutral-600"
                              >
                                {item.category || 'Uncategorized'}
                              </td>
                            </tr>
                          )}
                          <tr className="transition-colors hover:bg-neutral-50/70">
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={!!selectedRowIds[item.id]}
                                onChange={(e) =>
                                  setSelectedRowIds((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 accent-emerald-800"
                              />
                            </td>
                            {visibleCols.name && (
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-neutral-200 bg-white text-neutral-400">
                                    {item.imageUrl ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={item.imageUrl}
                                        alt={item.name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <ImageIcon className="h-4 w-4" />
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedProductId(item.id);
                                      setActiveView('detail');
                                    }}
                                    className="font-medium text-[#0056b3] hover:underline"
                                  >
                                    {item.name}
                                  </button>
                                </div>
                              </td>
                            )}
                            {visibleCols.salesDescription && (
                              <td className="px-4 py-3 text-neutral-700">
                                {item.salesDescription}
                              </td>
                            )}
                            {visibleCols.category && (
                              <td className="px-4 py-3 text-neutral-700">
                                {item.category || 'Uncategorized'}
                              </td>
                            )}
                            {visibleCols.sku && (
                              <td className="px-4 py-3 text-neutral-700">{item.sku}</td>
                            )}
                            {visibleCols.type && (
                              <td className="px-4 py-3 text-neutral-700">{item.itemType}</td>
                            )}
                            {visibleCols.price && (
                              <td className="px-4 py-3 text-right tabular-nums">
                                {inlineEditing ? (
                                  <input
                                    type="number"
                                    defaultValue={item.price}
                                    onBlur={(e) => {
                                      const next = Number(e.target.value) || 0;
                                      if (next !== item.price) {
                                        saveProductService({ ...item, price: next });
                                      }
                                    }}
                                    className="w-20 rounded border border-neutral-300 bg-white px-2 py-0.5 text-right text-[12.5px]"
                                  />
                                ) : (
                                  item.price
                                )}
                              </td>
                            )}
                            {visibleCols.cost && (
                              <td className="px-4 py-3 text-right tabular-nums">
                                {inlineEditing ? (
                                  <input
                                    type="number"
                                    defaultValue={item.cost}
                                    onBlur={(e) => {
                                      const next = Number(e.target.value) || 0;
                                      if (next !== item.cost) {
                                        saveProductService({ ...item, cost: next });
                                      }
                                    }}
                                    className="w-20 rounded border border-neutral-300 bg-white px-2 py-0.5 text-right text-[12.5px]"
                                  />
                                ) : (
                                  item.cost
                                )}
                              </td>
                            )}
                            <td className="relative px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenRowMenuId(rowMenuOpen ? null : item.id)
                                }
                                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0056b3] hover:underline"
                              >
                                <span>Edit</span>
                                <ChevronDown className="h-3 w-3" />
                              </button>
                              {rowMenuOpen && (
                                <>
                                  <div
                                    className="fixed inset-0 z-20"
                                    onClick={() => setOpenRowMenuId(null)}
                                  />
                                  <div className="absolute right-4 top-10 z-30 w-40 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-lg">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null);
                                        openEditProductDrawer(item);
                                      }}
                                      className="block w-full px-3 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                    >
                                      Edit item
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null);
                                        setSelectedProductId(item.id);
                                        setActiveView('detail');
                                      }}
                                      className="block w-full px-3 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                    >
                                      View details
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null);
                                        toggleProductServiceStatus(item.id);
                                      }}
                                      className="block w-full px-3 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                    >
                                      {item.status === 'Active'
                                        ? 'Make inactive'
                                        : 'Make active'}
                                    </button>
                                  </div>
                                </>
                              )}
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>

              <div className="flex items-center justify-end gap-4 border-t border-neutral-200 bg-white px-4 py-3 text-[12.5px] text-neutral-600">
                <span>
                  {startIdx} - {endIdx} of {filteredProducts.length} items
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-100 disabled:text-neutral-300"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span>
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                    className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-100 disabled:text-neutral-300"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
        </div>
      )}

      {/* =========================================
          VIEW 2: PRODUCT CATEGORIES VIEW
         ========================================= */}
      {activeView === 'categories' && (
        <div className="mx-auto w-full max-w-[1440px] space-y-6 bg-white px-4 py-6 sm:px-8">
          <div className="space-y-2 border-b border-neutral-200 pb-4">
            <button
              type="button"
              onClick={() => setActiveView('landing')}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0056b3] hover:underline"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Products and Services</span>
            </button>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Product Categories
              </h1>
              <button
                type="button"
                onClick={() => {
                  setCategoryDraft({ name: '', parentId: null });
                  setCategoryModalOpen(true);
                }}
                className="inline-flex h-9 items-center rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
              >
                New category
              </button>
            </div>
          </div>

          <div className="overflow-visible rounded-lg border border-neutral-200 bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                  <th className="w-3/5 px-4 py-3">Name</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-[13px]">
                {orderedCategories.map(({ cat, depth }) => {
                  const menuOpen = openCatMenuId === cat.id;
                  const indentPad =
                    depth === 0 ? 16 : depth === 1 ? 36 : depth === 2 ? 64 : 92;
                  return (
                    <tr key={cat.id} className="hover:bg-neutral-50/70">
                      <td
                        className="py-3 pr-4 text-neutral-900"
                        style={{ paddingLeft: `${indentPad}px` }}
                      >
                        {cat.name}
                      </td>
                      <td className="relative px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setOpenCatMenuId(menuOpen ? null : cat.id)}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0056b3] hover:underline"
                        >
                          <span>Edit</span>
                          <ChevronDown className="h-3 w-3" />
                        </button>
                        {menuOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-20"
                              onClick={() => setOpenCatMenuId(null)}
                            />
                            <div className="absolute right-4 top-10 z-30 w-36 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-lg">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCatMenuId(null);
                                  setCategoryDraft({
                                    id: cat.id,
                                    name: cat.name,
                                    parentId: cat.parentId,
                                  });
                                  setCategoryModalOpen(true);
                                }}
                                className="block w-full px-3 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Rename
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCatMenuId(null);
                                  deleteProductCategory(cat.id);
                                }}
                                className="block w-full px-3 py-1.5 text-[12.5px] text-red-600 hover:bg-red-50"
                              >
                                Remove
                              </button>
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================
          VIEW 3: SERVICE / PRODUCT DETAIL VIEW
         ========================================= */}
      {activeView === 'detail' && selectedProduct && (
        <div className="mx-auto w-full max-w-[1440px] space-y-6 bg-white px-6 py-6 sm:px-8">
          <button
            type="button"
            onClick={() => setActiveView('landing')}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-800 hover:text-neutral-950"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back to Product &amp; Services</span>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-white text-neutral-400">
                {selectedProduct.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-7 w-7" />
                )}
              </div>
              <div>
                <h1 className="text-[24px] font-normal text-neutral-950">
                  {selectedProduct.name}
                </h1>
                <span className="text-[12px] text-neutral-500">
                  {selectedProduct.status}
                </span>
              </div>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setDetailMoreOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
              >
                <span>More actions</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {detailMoreOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setDetailMoreOpen(false)}
                  />
                  <div className="absolute right-0 top-10 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setDetailMoreOpen(false);
                        setReportModalOpen(true);
                      }}
                      className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      Run report
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDetailMoreOpen(false);
                        setAuditModalOpen(true);
                      }}
                      className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      View audit log
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDetailMoreOpen(false);
                        toggleProductServiceStatus(selectedProduct.id);
                      }}
                      className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      {selectedProduct.status === 'Active'
                        ? 'Make inactive'
                        : 'Make active'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="border-b border-neutral-200">
            <span className="inline-block border-b-2 border-emerald-800 pb-3 text-[13px] font-medium text-neutral-950">
              Details
            </span>
          </div>

          <div className="space-y-4">
            {/* Basic info Card */}
            <div className="rounded-xl border border-neutral-200 bg-white p-6">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-[16px] font-medium text-neutral-950">Basic info</h3>
                <button
                  type="button"
                  onClick={() => openEditProductDrawer(selectedProduct)}
                  className="text-[13px] font-medium text-[#0056b3] hover:underline"
                >
                  Edit
                </button>
              </div>
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                    Name
                  </div>
                  <div className="mt-1 text-[13px] font-medium text-neutral-900">
                    {selectedProduct.name}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                    Item type
                  </div>
                  <div className="mt-1 text-[13px] font-medium text-neutral-900">
                    {selectedProduct.itemType}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                    SKU
                  </div>
                  <div className="mt-1 text-[13px] text-neutral-700">
                    {selectedProduct.sku || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                    Category
                  </div>
                  <div className="mt-1 text-[13px] text-neutral-700">
                    {selectedProduct.category || '-'}
                  </div>
                </div>
              </div>
            </div>

            {/* Sales Card */}
            <div className="rounded-xl border border-neutral-200 bg-white p-6">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-[16px] font-medium text-neutral-950">Sales</h3>
                <button
                  type="button"
                  onClick={() => openEditProductDrawer(selectedProduct)}
                  className="text-[13px] font-medium text-[#0056b3] hover:underline"
                >
                  Edit
                </button>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                    Description
                  </div>
                  <div className="mt-1 text-[13px] text-neutral-700">
                    {selectedProduct.salesDescription || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                    Price/rate
                  </div>
                  <div className="mt-1 text-[13px] font-medium text-neutral-900 tabular-nums">
                    ${selectedProduct.price.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                    Income account
                  </div>
                  <div className="mt-1 text-[13px] font-medium text-neutral-900">
                    {selectedProduct.incomeAccount}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          VIEW 4: INVENTORY QUANTITY ADJUSTMENT
         ========================================= */}
      {activeView === 'adjust' && (
        <div className="flex min-h-[calc(100vh-112px)] flex-col bg-white">
          {/* Pure-white header */}
          <div className="border-b border-neutral-200 bg-white px-6 py-5 sm:px-8">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h1 className="text-[20px] font-normal text-neutral-950">
                  Inventory Quantity Adjustment #{adjRefNo}
                </h1>
                <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                  BETA
                </span>
              </div>
              <div className="flex items-center gap-2 text-neutral-500">
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(true)}
                  className="rounded p-1.5 hover:bg-neutral-100 hover:text-neutral-900"
                  aria-label="Help"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('landing')}
                  className="rounded p-1.5 hover:bg-neutral-100 hover:text-neutral-900"
                  aria-label="Close inventory adjustment"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-neutral-600">
                  Adjustment date
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={adjDate}
                    onChange={(e) => setAdjDate(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white pl-3 pr-9 text-[13px] focus:border-emerald-700 focus:outline-none"
                  />
                  <Calendar className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-neutral-400" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-neutral-600">
                  Reference number
                </label>
                <input
                  type="text"
                  value={adjRefNo}
                  onChange={(e) => setAdjRefNo(e.target.value)}
                  className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-neutral-600">
                  Store
                </label>
                <select
                  value={adjStore}
                  onChange={(e) => setAdjStore(e.target.value)}
                  className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                >
                  <option value="">Select...</option>
                  <option value="Main Store">Main Store</option>
                  <option value="Primary Warehouse">Primary Warehouse</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-neutral-600">
                  Adjustment Reason
                </label>
                <select
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                >
                  <option>Damaged Goods</option>
                  <option>Theft</option>
                  <option>Inventory Count</option>
                  <option>Stock Restock</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-neutral-600">
                  Inventory Adjustment Account
                </label>
                <select
                  value={adjAccount}
                  onChange={(e) => setAdjAccount(e.target.value)}
                  className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                >
                  <option>Inventory Shrinkage</option>
                  <option>Cost of Goods Sold</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                  <th className="w-8 px-3 py-3" />
                  <th className="w-10 px-2 py-3">#</th>
                  <th className="px-4 py-3">Variant Name</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3 text-right">Qty on Hand</th>
                  <th className="w-36 px-4 py-3 text-right">New Qty</th>
                  <th className="px-4 py-3 text-right">Change in Qty</th>
                  <th className="w-12 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-[13px]">
                {adjLines.map((line, idx) => {
                  const delta = line.newQty - line.qtyOnHand;
                  return (
                    <tr key={line.id} className="hover:bg-neutral-50/70">
                      <td className="px-3 py-3 text-center text-neutral-400">
                        <GripVertical className="inline h-4 w-4" />
                      </td>
                      <td className="px-2 py-3 text-neutral-500">{idx + 1}</td>
                      <td className="px-4 py-3 font-medium text-neutral-900">
                        {line.variantName}
                      </td>
                      <td className="px-4 py-3 text-neutral-600">{line.sku}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-neutral-700">
                        {line.qtyOnHand}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <input
                          type="number"
                          value={line.newQty}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setAdjLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, newQty: val } : l
                              )
                            );
                          }}
                          className="h-8 w-24 rounded border border-neutral-300 bg-white px-2.5 text-right text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
                        />
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-medium tabular-nums ${
                          delta > 0
                            ? 'text-emerald-700'
                            : delta < 0
                              ? 'text-red-600'
                              : 'text-neutral-600'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setAdjLines((prev) => prev.filter((l) => l.id !== line.id))
                          }
                          className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                          aria-label={`Remove ${line.variantName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="border-t border-neutral-100 px-6 py-3">
              <button
                type="button"
                onClick={() => setNewVariantModalOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add item row</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-3.5 sm:px-8">
            <button
              type="button"
              onClick={() => setActiveView('landing')}
              className="text-[13px] font-medium text-[#0056b3] hover:underline"
            >
              Cancel
            </button>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSaveAdjustment(false)}
                className="h-9 rounded-md border border-emerald-800 bg-white px-5 text-[13px] font-medium text-emerald-800 hover:bg-emerald-50"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => handleSaveAdjustment(true)}
                className="h-9 rounded-md bg-emerald-800 px-5 text-[13px] font-medium text-white hover:bg-emerald-900"
              >
                Save and close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          VIEW 5: ORDERS TABLE VIEW
         ========================================= */}
      {activeView === 'orders' && (
        <div className="mx-auto w-full max-w-[1440px] space-y-5 bg-white px-4 py-6 sm:px-8">
          <div className="space-y-2 border-b border-neutral-200 pb-4">
            <button
              type="button"
              onClick={() => setActiveView('landing')}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-neutral-600 hover:text-neutral-950"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Products &amp; services</span>
            </button>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Orders
              </h1>
              <button
                type="button"
                onClick={() => setNewOrderModalOpen(true)}
                className="inline-flex h-9 items-center rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
              >
                New sales order
              </button>
            </div>
          </div>

            <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Channels</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[13px]">
                  {salesOrders.map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => {
                        setSelectedOrderId(ord.id);
                        setActiveView('order-detail');
                      }}
                      className="cursor-pointer transition-colors hover:bg-neutral-50/70"
                    >
                      <td className="px-4 py-3 font-medium text-[#0056b3]">
                        {ord.orderNo}
                      </td>
                      <td className="px-4 py-3 text-neutral-700">{ord.issueDate}</td>
                      <td className="px-4 py-3 text-neutral-900">{ord.customerName}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                              ord.channel === 'Shopify'
                                ? 'bg-emerald-50 text-emerald-800'
                                : ord.channel === 'eBay'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {ord.channel[0]}
                          </span>
                          <span>{ord.channel}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums">
                        ${ord.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            ord.status === 'Finalized' || ord.status === 'Invoiced'
                              ? 'bg-emerald-50 text-emerald-800'
                              : ord.status === 'Void'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrderId(ord.id);
                          setActiveView('order-detail');
                        }}
                      >
                        <span className="inline-flex items-center gap-1 font-medium text-[#0056b3] hover:underline">
                          <span>View</span>
                          <ChevronDown className="h-3.5 w-3.5" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex items-center justify-end gap-4 border-t border-neutral-200 bg-white px-4 py-3 text-[12.5px] text-neutral-600">
                <span>
                  1 - {salesOrders.length} of {salesOrders.length} items
                </span>
                <span>Page 1 of 1</span>
              </div>
            </div>
        </div>
      )}

      {/* =========================================
          VIEW 6: ORDER DETAIL VIEW (#SO100)
         ========================================= */}
      {activeView === 'order-detail' && selectedOrder && (
        <div className="flex min-h-[calc(100vh-112px)] flex-col bg-white">
          <div className="mx-auto w-full max-w-[1440px] px-4 pt-6 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[12px] text-neutral-500">
                  <button
                    type="button"
                    onClick={() => setActiveView('landing')}
                    className="hover:text-neutral-900 hover:underline"
                  >
                    Products &amp; services
                  </button>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={() => setActiveView('orders')}
                    className="hover:text-neutral-900 hover:underline"
                  >
                    Orders
                  </button>
                  <span>/</span>
                  <span className="font-medium text-neutral-900">{selectedOrder.orderNo}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveView('orders')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
                    aria-label="Back to orders"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                    Order {selectedOrder.orderNo}
                  </h1>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCloneOrder(selectedOrder)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Clone sales order</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewOrderModalOpen(true)}
                  className="inline-flex h-9 items-center rounded-md bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  New sales order
                </button>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(true)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                  aria-label="Help"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-6 bg-white p-6 lg:grid-cols-12">
            {/* Main Order Content */}
            <div className="rounded-xl border border-neutral-200 bg-white p-6 lg:col-span-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-[21px] font-medium text-neutral-950">
                    {selectedOrder.customerName}
                  </h2>
                  <span className="rounded bg-emerald-50 px-2 py-1 text-[11.5px] font-semibold text-emerald-800">
                    {selectedOrder.status}
                  </span>
                  {selectedOrder.channelTag && (
                    <span className="rounded bg-teal-50 px-2 py-1 text-[11.5px] font-semibold text-teal-800">
                      {selectedOrder.channelTag}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded border border-neutral-200 bg-white px-2 py-1 text-[11.5px] font-medium text-neutral-700">
                    <span className="font-bold text-emerald-700">
                      {selectedOrder.channel[0]}
                    </span>
                    <span>{selectedOrder.channel}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        `Order ${selectedOrder.orderNo} emailed to ${selectedOrder.email || selectedOrder.customerName}`
                      )
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium hover:bg-neutral-50"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderPrintModalOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium hover:bg-neutral-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveSalesOrder({
                        ...selectedOrder,
                        status:
                          selectedOrder.status === 'Draft' ? 'Finalized' : 'Finalized',
                      });
                    }}
                    className="inline-flex h-8 items-center rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium hover:bg-neutral-50"
                  >
                    Finalize
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      saveSalesOrder({ ...selectedOrder, status: 'Void' })
                    }
                    className="inline-flex h-8 items-center rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium text-red-600 hover:bg-red-50"
                  >
                    Void
                  </button>
                </div>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-4 border-b border-neutral-200 pb-6 sm:grid-cols-3">
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">Bill To</div>
                    <div className="text-[13px] font-medium">{selectedOrder.billTo}</div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">Ship To</div>
                    <div className="text-[13px] font-medium">{selectedOrder.shipTo}</div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">Ship From</div>
                    <div className="text-[13px] font-medium">{selectedOrder.shipFrom}</div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">Issue Date</div>
                    <div className="text-[13px] font-medium">{selectedOrder.issueDate}</div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">
                      Shipment Date
                    </div>
                    <div className="text-[13px] font-medium">
                      {selectedOrder.shipmentDate}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">Email</div>
                    <div className="text-[13px] font-medium">{selectedOrder.email}</div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">Currency</div>
                    <div className="text-[13px] font-medium">{selectedOrder.currency}</div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-neutral-500">Totals Are</div>
                    <div className="text-[13px] font-medium">{selectedOrder.totalsAre}</div>
                  </div>
                </div>
              </div>

              <table className="mb-6 w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-neutral-200 text-[11px] font-semibold uppercase text-neutral-500">
                    <th className="py-2.5 pr-3">Item Name</th>
                    <th className="py-2.5 px-2 text-right">Quantity</th>
                    <th className="py-2.5 px-2 text-right">Available</th>
                    <th className="py-2.5 px-2 text-right">Price ($)</th>
                    <th className="py-2.5 px-2 text-right">Discount</th>
                    <th className="py-2.5 px-2 text-right">Tax</th>
                    <th className="py-2.5 pl-2 text-right">Total ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[13px]">
                  {selectedOrder.lines.map((line) => (
                    <tr key={line.id}>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-500">
                            <Package className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-medium text-neutral-900">
                              {line.itemName}
                            </div>
                            <div className="text-[11.5px] text-neutral-500">
                              {line.variant}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums">{line.qty}</td>
                      <td className="py-3 px-2 text-right tabular-nums">{line.available}</td>
                      <td className="py-3 px-2 text-right tabular-nums">
                        {line.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums">
                        {line.discountPct}%
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums">{line.taxPct}%</td>
                      <td className="py-3 pl-2 text-right font-medium tabular-nums">
                        {line.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex flex-col items-end gap-2 text-[13px]">
                <div className="flex w-64 justify-between">
                  <span className="text-neutral-600">Total Units</span>
                  <span className="tabular-nums">
                    {selectedOrder.lines.reduce((s, l) => s + l.qty, 0)}
                  </span>
                </div>
                <div className="flex w-64 justify-between">
                  <span className="text-neutral-600">Subtotal</span>
                  <span className="tabular-nums">
                    ${selectedOrder.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex w-64 justify-between">
                  <span className="text-neutral-600">Plus Tax (7%)</span>
                  <span className="tabular-nums">${selectedOrder.taxAmount.toFixed(2)}</span>
                </div>
                <div className="mt-1 flex w-64 justify-between border-t border-neutral-200 pt-2 text-[14px] font-semibold">
                  <span>Total (USD)</span>
                  <span className="tabular-nums">
                    ${selectedOrder.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Order Sidebar */}
            <div className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6 lg:col-span-4">
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <h3 className="text-[14px] font-semibold">Order {selectedOrder.orderNo}</h3>
                <span className="text-[12px] font-semibold text-emerald-800">
                  {selectedOrder.status}
                </span>
              </div>

              <div className="space-y-3 border-b border-neutral-200 pb-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold">Invoices</h3>
                  <span className="text-[12px] font-medium text-red-600">
                    ${Math.max(0, selectedOrder.total - selectedOrder.invoicedAmount).toFixed(2)} to
                    invoice
                  </span>
                </div>
                <p className="text-[12.5px] text-neutral-600">
                  Create a manual invoice or automatically convert all items in this order.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => router.push('/create-invoice')}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded border border-neutral-300 bg-white text-[12.5px] font-medium hover:bg-neutral-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Manual</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInvoiceAllOrder(selectedOrder)}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded bg-emerald-800 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    <Play className="h-3 w-3" />
                    <span>Invoice all</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 border-b border-neutral-200 pb-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold">Payments</h3>
                  <span className="text-[12px] font-medium text-red-600">
                    ${Math.max(0, selectedOrder.total - selectedOrder.paidAmount).toFixed(2)} to pay
                  </span>
                </div>
                <p className="text-[12.5px] text-neutral-600">
                  {selectedOrder.invoicedAmount > 0
                    ? 'Invoice created — ready to record customer payment.'
                    : 'Create an invoice first before making a payment.'}
                </p>
                {selectedOrder.invoicedAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => router.push('/record-payment')}
                    className="inline-flex h-8 items-center rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium text-[#0056b3] hover:bg-neutral-50"
                  >
                    Record payment
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold">Shipments</h3>
                  <span className="text-[12px] font-medium text-emerald-800">
                    {Math.max(
                      0,
                      selectedOrder.lines.reduce((s, l) => s + l.qty, 0) -
                        selectedOrder.fulfilledUnits
                    )}{' '}
                    to fulfill
                  </span>
                </div>
                <div className="space-y-1.5 text-[12.5px] text-neutral-600">
                  <div className="flex items-center gap-2">
                    <Truck className="h-3.5 w-3.5 text-neutral-500" />
                    <span>Create a partial shipment or pack all products in this order.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Fulfilling updates stock levels and delivery status.</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handlePackAllOrder(selectedOrder)}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded border border-neutral-300 bg-white text-[12.5px] font-medium hover:bg-neutral-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Manual</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePackAllOrder(selectedOrder)}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded bg-emerald-800 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    <Play className="h-3 w-3" />
                    <span>Pack All</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Pure-white pagination footer */}
          <div className="flex items-center justify-center gap-3 border-t border-neutral-200 bg-white px-6 py-2.5 text-[12.5px] text-neutral-700">
            <span>
              Showing Order {selectedOrderIndex + 1} of {salesOrders.length}
            </span>
            <button
              type="button"
              disabled={selectedOrderIndex <= 0}
              onClick={() =>
                setSelectedOrderId(salesOrders[Math.max(0, selectedOrderIndex - 1)].id)
              }
              className="rounded border border-neutral-300 bg-white px-3 py-1 text-[12px] font-medium hover:bg-neutral-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={selectedOrderIndex >= salesOrders.length - 1}
              onClick={() =>
                setSelectedOrderId(
                  salesOrders[Math.min(salesOrders.length - 1, selectedOrderIndex + 1)].id
                )
              }
              className="rounded border border-neutral-300 bg-white px-3 py-1 text-[12px] font-medium hover:bg-neutral-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* =========================================
          DRAWER: CUSTOMIZE TABLE
         ========================================= */}
      <AnimatePresence>
        {customizeOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCustomizeOpen(false)}
              className="fixed inset-0 bg-black/25"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-96 max-w-full flex-col border-l border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <h2 className="text-[16px] font-medium text-neutral-950">Customize</h2>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-neutral-200">
                <div>
                  <button
                    type="button"
                    onClick={() => setAccOpen((p) => ({ ...p, sort: !p.sort }))}
                    className="flex w-full items-center justify-between px-6 py-4 text-[13px] font-medium hover:bg-neutral-50"
                  >
                    <span>Sort</span>
                    <ChevronRight
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        accOpen.sort ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {accOpen.sort && (
                    <div className="px-6 pb-4">
                      <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                        <input
                          type="checkbox"
                          checked={sortByName}
                          onChange={() => setSortByName((s) => !s)}
                          className="h-4 w-4 accent-emerald-800"
                        />
                        <span>Sort by Name (A-Z)</span>
                      </label>
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setAccOpen((p) => ({ ...p, rows: !p.rows }))}
                    className="flex w-full items-center justify-between px-6 py-4 text-[13px] font-medium hover:bg-neutral-50"
                  >
                    <span>Rows</span>
                    <ChevronRight
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        accOpen.rows ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {accOpen.rows && (
                    <div className="space-y-2 px-6 pb-4">
                      {([10, 25] as const).map((n) => (
                        <label
                          key={n}
                          className="flex cursor-pointer items-center gap-2 text-[13px]"
                        >
                          <input
                            type="radio"
                            name="prodRows"
                            checked={rowsPerPage === n}
                            onChange={() => {
                              setRowsPerPage(n);
                              setCurrentPage(1);
                            }}
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>Show {n} rows</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setAccOpen((p) => ({ ...p, columns: !p.columns }))}
                    className="flex w-full items-center justify-between px-6 py-4 text-[13px] font-medium hover:bg-neutral-50"
                  >
                    <span>Columns</span>
                    <ChevronRight
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        accOpen.columns ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {accOpen.columns && (
                    <div className="space-y-2 px-6 pb-4">
                      {(
                        [
                          { key: 'name', label: 'Name' },
                          { key: 'salesDescription', label: 'Sales Description' },
                          { key: 'category', label: 'Category' },
                          { key: 'sku', label: 'SKU' },
                          { key: 'type', label: 'Type' },
                          { key: 'price', label: 'Price' },
                          { key: 'cost', label: 'Cost' },
                        ] as { key: keyof typeof visibleCols; label: string }[]
                      ).map((col) => (
                        <label
                          key={col.key}
                          className="flex cursor-pointer items-center gap-2 text-[13px]"
                        >
                          <input
                            type="checkbox"
                            checked={visibleCols[col.key]}
                            onChange={() =>
                              setVisibleCols((prev) => ({
                                ...prev,
                                [col.key]: !prev[col.key],
                              }))
                            }
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>{col.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setAccOpen((p) => ({ ...p, filters: !p.filters }))}
                    className="flex w-full items-center justify-between px-6 py-4 text-[13px] font-medium hover:bg-neutral-50"
                  >
                    <span>Filters</span>
                    <ChevronRight
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        accOpen.filters ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {accOpen.filters && (
                    <div className="space-y-2 px-6 pb-4">
                      <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                        <input
                          type="checkbox"
                          checked={inlineEditing}
                          onChange={() => setInlineEditing((v) => !v)}
                          className="h-4 w-4 accent-emerald-800"
                        />
                        <span>Enable inline editing</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                        <input
                          type="checkbox"
                          checked={groupByCategory}
                          onChange={() => setGroupByCategory((v) => !v)}
                          className="h-4 w-4 accent-emerald-800"
                        />
                        <span>Group by category</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================
          DRAWER: NEW / EDIT PRODUCT OR SERVICE
         ========================================= */}
      <AnimatePresence>
        {productDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProductDrawerOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-[480px] max-w-full flex-col border-l border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <h2 className="text-[16px] font-medium text-neutral-950">
                  {productDraft.id ? `Edit ${productDraft.name}` : 'Add a new product'}
                </h2>
                <button
                  type="button"
                  onClick={() => setProductDrawerOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-neutral-200">
                {productError && (
                  <div className="mx-6 mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                    {productError}
                  </div>
                )}

                {/* Section 1: Basic Info */}
                <div className="p-6">
                  <button
                    type="button"
                    onClick={() =>
                      setSectionCollapsed((p) => ({ ...p, basic: !p.basic }))
                    }
                    className="mb-4 flex w-full items-center justify-between text-left"
                  >
                    <h3 className="text-[14px] font-semibold text-neutral-950">
                      Basic info
                    </h3>
                    <ChevronDown
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        sectionCollapsed.basic ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {!sectionCollapsed.basic && (
                    <div className="flex gap-4">
                      <div className="flex-1 space-y-3">
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Name*
                          </label>
                          <input
                            type="text"
                            placeholder="Hooded Sweatshirt"
                            value={productDraft.name}
                            onChange={(e) =>
                              setProductDraft((p) => ({ ...p, name: e.target.value }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Item type
                          </label>
                          <select
                            value={productDraft.itemType}
                            onChange={(e) =>
                              setProductDraft((p) => ({
                                ...p,
                                itemType: e.target.value as
                                  | 'Service'
                                  | 'Inventory'
                                  | 'Non-inventory',
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                          >
                            <option value="Inventory">Inventory item</option>
                            <option value="Service">Service</option>
                            <option value="Non-inventory">Non-inventory item</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            SKU
                          </label>
                          <input
                            type="text"
                            value={productDraft.sku}
                            onChange={(e) =>
                              setProductDraft((p) => ({ ...p, sku: e.target.value }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Category
                          </label>
                          <select
                            value={productDraft.category}
                            onChange={(e) =>
                              setProductDraft((p) => ({ ...p, category: e.target.value }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                          >
                            <option value="Athletic Clothing">Athletic Clothing</option>
                            {orderedCategories.map(({ cat }) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <label className="flex h-28 w-28 shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded border border-dashed border-neutral-300 bg-white text-[12px] text-[#0056b3] hover:bg-neutral-50">
                        {productDraft.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={productDraft.imageUrl}
                            alt="Product preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <>
                            <ImageIcon className="h-6 w-6" />
                            <span>Add an image</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProductImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* Section 2: Sales */}
                <div className="p-6">
                  <button
                    type="button"
                    onClick={() =>
                      setSectionCollapsed((p) => ({ ...p, sales: !p.sales }))
                    }
                    className="mb-4 flex w-full items-center justify-between text-left"
                  >
                    <h3 className="text-[14px] font-semibold text-neutral-950">Sales</h3>
                    <ChevronDown
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        sectionCollapsed.sales ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {!sectionCollapsed.sales && (
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-[12px] text-neutral-600">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={productDraft.salesDescription}
                          onChange={(e) =>
                            setProductDraft((p) => ({
                              ...p,
                              salesDescription: e.target.value,
                            }))
                          }
                          className="w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px] focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Price/rate
                          </label>
                          <input
                            type="text"
                            value={productDraft.price}
                            onChange={(e) =>
                              setProductDraft((p) => ({ ...p, price: e.target.value }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Income account*
                          </label>
                          <select
                            value={productDraft.incomeAccount}
                            onChange={(e) =>
                              setProductDraft((p) => ({
                                ...p,
                                incomeAccount: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                          >
                            <option>Services</option>
                            <option>Sales of Product Income</option>
                            <option>Consulting Income</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 3: Purchasing */}
                <div className="p-6">
                  <button
                    type="button"
                    onClick={() =>
                      setSectionCollapsed((p) => ({ ...p, purchasing: !p.purchasing }))
                    }
                    className="mb-4 flex w-full items-center justify-between text-left"
                  >
                    <h3 className="text-[14px] font-semibold text-neutral-950">
                      Purchasing
                    </h3>
                    <ChevronDown
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        sectionCollapsed.purchasing ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {!sectionCollapsed.purchasing && (
                    <div className="space-y-3">
                      <label className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-800">
                        <input
                          type="checkbox"
                          checked={productDraft.purchaseFromVendor}
                          onChange={(e) =>
                            setProductDraft((p) => ({
                              ...p,
                              purchaseFromVendor: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-emerald-800"
                        />
                        <span>I purchase this product/service from a vendor.</span>
                      </label>
                      {productDraft.purchaseFromVendor && (
                        <div className="space-y-3 pt-1">
                          <div>
                            <label className="mb-1 block text-[12px] text-neutral-600">
                              Purchasing description
                            </label>
                            <input
                              type="text"
                              value={productDraft.purchaseDescription}
                              onChange={(e) =>
                                setProductDraft((p) => ({
                                  ...p,
                                  purchaseDescription: e.target.value,
                                }))
                              }
                              className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-[12px] text-neutral-600">
                                Cost
                              </label>
                              <input
                                type="text"
                                value={productDraft.cost}
                                onChange={(e) =>
                                  setProductDraft((p) => ({ ...p, cost: e.target.value }))
                                }
                                className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[12px] text-neutral-600">
                                Preferred vendor
                              </label>
                              <select
                                value={productDraft.preferredVendor}
                                onChange={(e) =>
                                  setProductDraft((p) => ({
                                    ...p,
                                    preferredVendor: e.target.value,
                                  }))
                                }
                                className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                              >
                                <option value="">Select vendor</option>
                                {vendors.map((v) => (
                                  <option key={v.id} value={v.displayName}>
                                    {v.displayName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 4: Inventory */}
                <div className="p-6">
                  <button
                    type="button"
                    onClick={() =>
                      setSectionCollapsed((p) => ({ ...p, inventory: !p.inventory }))
                    }
                    className="mb-4 flex w-full items-center justify-between text-left"
                  >
                    <h3 className="text-[14px] font-semibold text-neutral-950">
                      Inventory
                    </h3>
                    <ChevronDown
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        sectionCollapsed.inventory ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {!sectionCollapsed.inventory && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Initial quantity on hand*
                          </label>
                          <input
                            type="text"
                            placeholder="0"
                            value={productDraft.qtyOnHand}
                            onChange={(e) =>
                              setProductDraft((p) => ({
                                ...p,
                                qtyOnHand: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            As of date*
                          </label>
                          <input
                            type="text"
                            placeholder="MM/DD/YYYY"
                            value={productDraft.asOfDate}
                            onChange={(e) =>
                              setProductDraft((p) => ({
                                ...p,
                                asOfDate: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Reorder point
                          </label>
                          <input
                            type="text"
                            placeholder="0"
                            value={productDraft.reorderPoint}
                            onChange={(e) =>
                              setProductDraft((p) => ({
                                ...p,
                                reorderPoint: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] text-neutral-600">
                            Inventory asset account*
                          </label>
                          <select
                            value={productDraft.inventoryAssetAccount}
                            onChange={(e) =>
                              setProductDraft((p) => ({
                                ...p,
                                inventoryAssetAccount: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                          >
                            <option>Inventory Asset</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-4">
                <button
                  type="button"
                  onClick={() => setProductDrawerOpen(false)}
                  className="text-[13px] font-medium text-[#0056b3] hover:underline"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSaveProduct('new')}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
                  >
                    Save and new
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveProduct('close')}
                    className="h-9 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save and close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================
          MODAL: NEW / EDIT CATEGORY
         ========================================= */}
      <AnimatePresence>
        {categoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCategoryModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">
                  {categoryDraft.id ? 'Edit category' : 'New category'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!categoryDraft.name.trim()) return;
                  saveProductCategory({
                    id: categoryDraft.id,
                    name: categoryDraft.name.trim(),
                    parentId: categoryDraft.parentId,
                  });
                  setCategoryModalOpen(false);
                }}
                className="space-y-3"
              >
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">Name*</label>
                  <input
                    type="text"
                    required
                    value={categoryDraft.name}
                    onChange={(e) =>
                      setCategoryDraft((p) => ({ ...p, name: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">
                    Sub-category of (optional)
                  </label>
                  <select
                    value={categoryDraft.parentId || ''}
                    onChange={(e) =>
                      setCategoryDraft((p) => ({
                        ...p,
                        parentId: e.target.value || null,
                      }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                  >
                    <option value="">Top-level category</option>
                    {orderedCategories
                      .filter(({ cat }) => cat.id !== categoryDraft.id)
                      .map(({ cat, depth }) => (
                        <option key={cat.id} value={cat.id}>
                          {'— '.repeat(depth)}
                          {cat.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCategoryModalOpen(false)}
                    className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================
          MODAL: ADD VARIANT ROW TO ADJUSTMENT
         ========================================= */}
      <AnimatePresence>
        {newVariantModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNewVariantModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Add inventory variant row</h3>
                <button
                  type="button"
                  onClick={() => setNewVariantModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newVariantDraft.variantName.trim()) return;
                  adjLineSeq += 1;
                  setAdjLines((prev) => [
                    ...prev,
                    {
                      id: `adj-custom-${adjLineSeq}`,
                      variantName: newVariantDraft.variantName.trim(),
                      sku: newVariantDraft.sku.trim() || `SKU-${adjLineSeq}`,
                      qtyOnHand: Number(newVariantDraft.qtyOnHand) || 0,
                      newQty: Number(newVariantDraft.newQty) || 0,
                    },
                  ]);
                  setNewVariantDraft({
                    variantName: '',
                    sku: '',
                    qtyOnHand: '0',
                    newQty: '0',
                  });
                  setNewVariantModalOpen(false);
                }}
                className="space-y-3"
              >
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">
                    Variant Name*
                  </label>
                  <input
                    type="text"
                    required
                    value={newVariantDraft.variantName}
                    onChange={(e) =>
                      setNewVariantDraft((p) => ({ ...p, variantName: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">SKU</label>
                  <input
                    type="text"
                    value={newVariantDraft.sku}
                    onChange={(e) =>
                      setNewVariantDraft((p) => ({ ...p, sku: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      Current Qty
                    </label>
                    <input
                      type="number"
                      value={newVariantDraft.qtyOnHand}
                      onChange={(e) =>
                        setNewVariantDraft((p) => ({ ...p, qtyOnHand: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      New Qty
                    </label>
                    <input
                      type="number"
                      value={newVariantDraft.newQty}
                      onChange={(e) =>
                        setNewVariantDraft((p) => ({ ...p, newQty: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setNewVariantModalOpen(false)}
                    className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Add row
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================
          MODAL: NEW SALES ORDER
         ========================================= */}
      <AnimatePresence>
        {newOrderModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNewOrderModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">New sales order</h3>
                <button
                  type="button"
                  onClick={() => setNewOrderModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateNewOrder} className="space-y-3">
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">
                    Customer Name*
                  </label>
                  <input
                    type="text"
                    required
                    value={newOrderDraft.customerName}
                    onChange={(e) =>
                      setNewOrderDraft((p) => ({ ...p, customerName: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      Email
                    </label>
                    <input
                      type="email"
                      value={newOrderDraft.email}
                      onChange={(e) =>
                        setNewOrderDraft((p) => ({ ...p, email: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      Channel
                    </label>
                    <select
                      value={newOrderDraft.channel}
                      onChange={(e) =>
                        setNewOrderDraft((p) => ({
                          ...p,
                          channel: e.target.value as 'Shopify' | 'eBay' | 'Direct',
                        }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                    >
                      <option value="Shopify">Shopify</option>
                      <option value="eBay">eBay</option>
                      <option value="Direct">Direct</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">
                    Item Name*
                  </label>
                  <input
                    type="text"
                    required
                    value={newOrderDraft.itemName}
                    onChange={(e) =>
                      setNewOrderDraft((p) => ({ ...p, itemName: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">Qty</label>
                    <input
                      type="number"
                      min="1"
                      value={newOrderDraft.qty}
                      onChange={(e) =>
                        setNewOrderDraft((p) => ({ ...p, qty: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      Unit Price ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newOrderDraft.price}
                      onChange={(e) =>
                        setNewOrderDraft((p) => ({ ...p, price: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setNewOrderModalOpen(false)}
                    className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Create order
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================
          AUXILIARY MODALS (Report, Audit, Print, Help, Feedback)
         ========================================= */}
      <AnimatePresence>
        {reportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReportModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-[16px] font-semibold">
                    Product &amp; Service Valuation Report
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 text-[13px]">
                <div className="flex justify-between border-b border-neutral-100 py-2">
                  <span className="text-neutral-600">Total active catalog items</span>
                  <span className="font-semibold">
                    {products.filter((p) => p.status === 'Active').length}
                  </span>
                </div>
                <div className="flex justify-between border-b border-neutral-100 py-2">
                  <span className="text-neutral-600">Total categories</span>
                  <span className="font-semibold">{productCategories.length}</span>
                </div>
                <div className="flex justify-between border-b border-neutral-100 py-2">
                  <span className="text-neutral-600">Inventory units tracked</span>
                  <span className="font-semibold">
                    {inventoryAdjustmentLines.reduce((s, l) => s + l.qtyOnHand, 0)}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-neutral-600">Adjustments logged</span>
                  <span className="font-semibold">{inventoryAdjustments.length}</span>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {auditModalOpen && selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAuditModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">
                  Audit Log · {selectedProduct.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setAuditModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 text-[12.5px]">
                <div className="rounded border border-neutral-200 p-3">
                  <div className="font-medium text-neutral-900">Item record active</div>
                  <div className="text-neutral-500">
                    Type: {selectedProduct.itemType} · Created{' '}
                    {selectedProduct.createdAt.slice(0, 10)}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setAuditModalOpen(false)}
                  className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {orderPrintModalOpen && selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOrderPrintModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">
                  Print Packing Slip · {selectedOrder.orderNo}
                </h3>
                <button
                  type="button"
                  onClick={() => setOrderPrintModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="rounded border border-neutral-200 p-4 text-[12.5px]">
                <div className="mb-2 flex justify-between font-semibold">
                  <span>{selectedOrder.customerName}</span>
                  <span>{selectedOrder.issueDate}</span>
                </div>
                {selectedOrder.lines.map((l) => (
                  <div key={l.id} className="flex justify-between py-1">
                    <span>
                      {l.qty} × {l.itemName}
                    </span>
                    <span>${l.total.toFixed(2)}</span>
                  </div>
                ))}
                <div className="mt-2 flex justify-between border-t border-neutral-200 pt-2 font-semibold">
                  <span>Total</span>
                  <span>${selectedOrder.total.toFixed(2)}</span>
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOrderPrintModalOpen(false)}
                  className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrderPrintModalOpen(false);
                    showToast(`Sent ${selectedOrder.orderNo} to print queue`);
                  }}
                  className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  Print now
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {helpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHelpModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Catalog &amp; Inventory Help</h3>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="list-disc space-y-2 pl-4 text-[13px] text-neutral-600">
                <li>
                  Use <strong>New product/service</strong> to add Inventory, Service, or
                  Non-inventory items with purchasing and asset tracking.
                </li>
                <li>
                  Open <strong>More → Manage categories</strong> to build multi-level
                  category trees.
                </li>
                <li>
                  Open <strong>More → Adjust</strong> to record stock counts and shrinkage.
                </li>
              </ul>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {feedbackModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFeedbackModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Share feedback</h3>
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedbackModalOpen(false);
                  setFeedbackText('');
                  showToast('Feedback received — thank you!');
                }}
                className="space-y-3"
              >
                <textarea
                  rows={3}
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share suggestions for Products & Services..."
                  className="w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackModalOpen(false)}
                    className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Submit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
