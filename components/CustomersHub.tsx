'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  Filter,
  SlidersHorizontal,
  Printer,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  GripVertical,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace, type CustomerRecord } from '@/components/WorkspaceContext';
import CustomerDrawer, { type CustomerDrawerSection } from '@/components/CustomerDrawer';

type ColumnId =
  | 'name'
  | 'companyName'
  | 'phone'
  | 'billingAddress'
  | 'openBalance'
  | 'shippingAddress'
  | 'createDate'
  | 'email'
  | 'billingCity'
  | 'billingState'
  | 'billingZip'
  | 'shippingState'
  | 'shippingCity'
  | 'shippingZip'
  | 'displayName'
  | 'status';

interface ColumnDef {
  id: ColumnId;
  label: string;
  defaultVisible: boolean;
}

const INITIAL_COLUMNS: ColumnDef[] = [
  { id: 'name', label: 'Name', defaultVisible: true },
  { id: 'companyName', label: 'Company Name', defaultVisible: true },
  { id: 'phone', label: 'Phone', defaultVisible: true },
  { id: 'billingAddress', label: 'Billing Address', defaultVisible: true },
  { id: 'openBalance', label: 'Open Balance', defaultVisible: true },
  { id: 'shippingAddress', label: 'Shipping Address', defaultVisible: false },
  { id: 'createDate', label: 'Create Date', defaultVisible: false },
  { id: 'email', label: 'Email', defaultVisible: false },
  { id: 'billingCity', label: 'Billing City', defaultVisible: false },
  { id: 'billingState', label: 'Billing State', defaultVisible: false },
  { id: 'billingZip', label: 'Billing Zipcode', defaultVisible: false },
  { id: 'shippingState', label: 'Shipping State', defaultVisible: false },
  { id: 'shippingCity', label: 'Shipping City', defaultVisible: false },
  { id: 'shippingZip', label: 'Shipping Zipcode', defaultVisible: false },
  { id: 'displayName', label: 'Display Name', defaultVisible: false },
  { id: 'status', label: 'Customer Status', defaultVisible: false },
];

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function CustomersHub({
  initialOpenNew = false,
}: {
  initialOpenNew?: boolean;
}) {
  const router = useRouter();
  const { customers, saveCustomer, toggleCustomerStatus, showToast } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Active' | 'Inactive' | 'All'>('Active');
  const [companyFilter, setCompanyFilter] = useState('');
  const [billingCityFilter, setBillingCityFilter] = useState('');

  // Advanced Filter Popover
  const [filterOpen, setFilterOpen] = useState(false);
  const [billingStateFilter, setBillingStateFilter] = useState('');
  const [billingZipFilter, setBillingZipFilter] = useState('');
  const [shippingStateFilter, setShippingStateFilter] = useState('');

  // Customize Drawer
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'companyName' | 'openBalance'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [rowsPerPage, setRowsPerPage] = useState<number>(50);
  const [rowHeight, setRowHeight] = useState<'Comfortable' | 'Compact'>('Comfortable');
  const [alternateRows, setAlternateRows] = useState(false);
  const [columns, setColumns] = useState<ColumnDef[]>(INITIAL_COLUMNS);
  const [visibleColumns, setVisibleColumns] = useState<Record<ColumnId, boolean>>(() =>
    Object.fromEntries(INITIAL_COLUMNS.map((c) => [c.id, c.defaultVisible])) as Record<
      ColumnId,
      boolean
    >
  );

  // Table selection & pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [openRowDropdownId, setOpenRowDropdownId] = useState<string | null>(null);
  const [newCustomerMenuOpen, setNewCustomerMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  // Customer Drawer state
  const [customerDrawerOpen, setCustomerDrawerOpen] = useState(initialOpenNew);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const [drawerSection, setDrawerSection] = useState<CustomerDrawerSection>('contact');

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const comp = companyFilter.trim().toLowerCase();
    const city = billingCityFilter.trim().toLowerCase();
    const bState = billingStateFilter.trim().toLowerCase();
    const bZip = billingZipFilter.trim().toLowerCase();
    const sState = shippingStateFilter.trim().toLowerCase();

    const list = customers.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (q) {
        const haystack = [c.displayName, c.companyName, c.email, c.phone, c.billingCity]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (comp && !c.companyName.toLowerCase().includes(comp)) return false;
      if (city && !c.billingCity.toLowerCase().includes(city)) return false;
      if (bState && !c.billingState.toLowerCase().includes(bState)) return false;
      if (bZip && !c.billingZip.toLowerCase().includes(bZip)) return false;
      if (sState && !c.shippingState.toLowerCase().includes(sState)) return false;
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'openBalance') {
        cmp = a.openBalance - b.openBalance;
      } else if (sortBy === 'companyName') {
        cmp = a.companyName.localeCompare(b.companyName);
      } else {
        cmp = a.displayName.localeCompare(b.displayName);
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [
    customers,
    statusFilter,
    searchQuery,
    companyFilter,
    billingCityFilter,
    billingStateFilter,
    billingZipFilter,
    shippingStateFilter,
    sortBy,
    sortDirection,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const pagedCustomers = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredCustomers.slice(start, start + rowsPerPage);
  }, [filteredCustomers, safePage, rowsPerPage]);

  const activeColumns = useMemo(
    () => columns.filter((col) => visibleColumns[col.id]),
    [columns, visibleColumns]
  );

  const openNewCustomer = () => {
    setEditingCustomer(null);
    setDrawerSection('contact');
    setCustomerDrawerOpen(true);
  };

  const openEditCustomer = (c: CustomerRecord, sec: CustomerDrawerSection = 'contact') => {
    setEditingCustomer(c);
    setDrawerSection(sec);
    setCustomerDrawerOpen(true);
  };

  const moveColumn = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= columns.length) return;
    setColumns((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const renderCellValue = (c: CustomerRecord, colId: ColumnId) => {
    if (colId === 'name') {
      return (
        <button
          type="button"
          onClick={() => router.push(`/customers/${c.id}`)}
          className="text-left font-medium text-blue-700 hover:underline"
        >
          {c.displayName}
        </button>
      );
    }
    if (colId === 'companyName') return c.companyName || '';
    if (colId === 'phone') return c.phone || '';
    if (colId === 'billingAddress') {
      return [c.billingStreet1, c.billingCity, c.billingState, c.billingZip]
        .filter(Boolean)
        .join(', ');
    }
    if (colId === 'openBalance') {
      return <span className="tabular-nums font-medium">{formatMoney(c.openBalance)}</span>;
    }
    if (colId === 'shippingAddress') {
      return [c.shippingStreet1, c.shippingCity, c.shippingState, c.shippingZip]
        .filter(Boolean)
        .join(', ');
    }
    if (colId === 'createDate') return c.createdAt.slice(0, 10);
    if (colId === 'email') return c.email || '';
    if (colId === 'billingCity') return c.billingCity || '';
    if (colId === 'billingState') return c.billingState || '';
    if (colId === 'billingZip') return c.billingZip || '';
    if (colId === 'shippingState') return c.shippingState || '';
    if (colId === 'shippingCity') return c.shippingCity || '';
    if (colId === 'shippingZip') return c.shippingZip || '';
    if (colId === 'displayName') return c.displayName;
    if (colId === 'status') return c.status;
    return '';
  };

  const allSelectedOnPage =
    pagedCustomers.length > 0 && pagedCustomers.every((c) => selectedIds.includes(c.id));

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 space-y-5">
      {/* Breadcrumb + Page Header */}
      <div className="space-y-2.5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px]">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="text-neutral-500 hover:text-neutral-900 hover:underline"
          >
            Home
          </button>
          <span className="text-neutral-400">/</span>
          <span className="text-neutral-500">Customer Hub</span>
          <span className="text-neutral-400">/</span>
          <span className="font-medium text-neutral-900">Customers</span>
        </nav>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Customers
              </h1>
              <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                Beta
              </span>
              <button
                type="button"
                onClick={() =>
                  setRowHeight((h) => (h === 'Comfortable' ? 'Compact' : 'Comfortable'))
                }
                className="text-[12.5px] font-medium text-blue-700 hover:underline"
              >
                {rowHeight === 'Comfortable'
                  ? 'Switch to compact table view'
                  : 'Return to comfortable table view'}
              </button>
            </div>
          </div>

          <div className="relative inline-flex rounded-lg bg-emerald-800 text-white shadow-xs shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={openNewCustomer}
              className="inline-flex h-9 items-center gap-1.5 rounded-l-lg px-4 text-[13px] font-medium transition-colors hover:bg-emerald-900 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New customer</span>
            </button>
            <button
              type="button"
              onClick={() => setNewCustomerMenuOpen((o) => !o)}
              aria-label="More customer creation options"
              className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 px-2 transition-colors hover:bg-emerald-900"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {newCustomerMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setNewCustomerMenuOpen(false)}
                />
                <div className="absolute right-0 top-10 z-30 w-48 rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-800 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCustomerMenuOpen(false);
                      openNewCustomer();
                    }}
                    className="flex w-full rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                  >
                    New customer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCustomerMenuOpen(false);
                      const first = filteredCustomers[0];
                      if (first) router.push(`/customers/${first.id}`);
                    }}
                    className="flex w-full rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                  >
                    Open featured profile
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="rounded-xl border border-neutral-200 bg-white">
        {/* Toolbar */}
        <div className="relative flex flex-wrap items-end gap-3 border-b border-neutral-200 p-4">
          <div className="w-full sm:w-52">
            <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
              Search
            </label>
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name, email, phone..."
                className="h-9 w-full rounded-lg border border-neutral-200 bg-white pl-8 pr-7 text-[13px] focus:border-neutral-900 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 text-neutral-400 hover:text-neutral-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="w-36">
            <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
              Customer Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'Active' | 'Inactive' | 'All')
              }
              className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] focus:border-neutral-900 focus:outline-none"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="All">All</option>
            </select>
          </div>

          <div className="w-40">
            <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
              Company Name
            </label>
            <input
              type="text"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              placeholder="Type..."
              className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div className="w-36">
            <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
              Billing City
            </label>
            <input
              type="text"
              value={billingCityFilter}
              onChange={(e) => setBillingCityFilter(e.target.value)}
              placeholder="Type..."
              className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-medium transition-colors ${
                filterOpen || billingStateFilter || billingZipFilter || shippingStateFilter
                  ? 'border-neutral-900 bg-neutral-100 text-neutral-950'
                  : 'border-transparent text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filters</span>
            </button>
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Customize</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Print customer list"
              aria-label="Print customer list"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
            >
              <Printer className="h-4 w-4" />
            </button>
          </div>

          {/* Filter Popover */}
          {filterOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setFilterOpen(false)} />
              <div className="absolute right-4 top-20 z-30 w-72 rounded-xl border border-neutral-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 text-[13.5px] font-semibold text-neutral-950">
                  <span>Filter By</span>
                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    className="text-neutral-400 hover:text-neutral-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-3 p-4 text-[12.5px]">
                  <div>
                    <label className="mb-1 block text-neutral-700">Billing State</label>
                    <input
                      type="text"
                      value={billingStateFilter}
                      onChange={(e) => setBillingStateFilter(e.target.value)}
                      placeholder="Type..."
                      className="h-8 w-full rounded-lg border border-neutral-200 px-2.5 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-neutral-700">Billing Zipcode</label>
                    <input
                      type="text"
                      value={billingZipFilter}
                      onChange={(e) => setBillingZipFilter(e.target.value)}
                      placeholder="Type..."
                      className="h-8 w-full rounded-lg border border-neutral-200 px-2.5 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-neutral-700">Shipping State</label>
                    <input
                      type="text"
                      value={shippingStateFilter}
                      onChange={(e) => setShippingStateFilter(e.target.value)}
                      placeholder="Type..."
                      className="h-8 w-full rounded-lg border border-neutral-200 px-2.5 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-2 border-t border-neutral-200 p-4">
                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    className="w-full rounded-lg bg-emerald-800 py-2 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBillingStateFilter('');
                      setBillingZipFilter('');
                      setShippingStateFilter('');
                    }}
                    className="w-full rounded-lg border border-emerald-800 bg-white py-2 text-[12.5px] font-medium text-emerald-800 hover:bg-neutral-50"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Customer Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all customers on page"
                    checked={allSelectedOnPage}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(pagedCustomers.map((c) => c.id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                </th>
                {activeColumns.map((col) => (
                  <th
                    key={col.id}
                    className={`px-4 py-3 ${col.id === 'openBalance' ? 'text-right' : ''}`}
                  >
                    {col.id === 'name' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSortBy('name');
                          setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
                        }}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-900"
                      >
                        <span>{col.label}</span>
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-[13px]">
              {pagedCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeColumns.length + 2}
                    className="px-4 py-12 text-center text-neutral-500"
                  >
                    No customers match the current filters.
                  </td>
                </tr>
              ) : (
                pagedCustomers.map((customer, idx) => (
                  <tr
                    key={customer.id}
                    className={`transition-colors hover:bg-neutral-50/80 ${
                      alternateRows && idx % 2 === 1 ? 'bg-neutral-50/40' : ''
                    }`}
                  >
                    <td className={`px-4 ${rowHeight === 'Compact' ? 'py-2' : 'py-3'}`}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(customer.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds((prev) => [...prev, customer.id]);
                          } else {
                            setSelectedIds((prev) => prev.filter((id) => id !== customer.id));
                          }
                        }}
                        aria-label={`Select ${customer.displayName}`}
                        className="h-4 w-4 rounded accent-neutral-900"
                      />
                    </td>
                    {activeColumns.map((col) => (
                      <td
                        key={col.id}
                        className={`px-4 ${rowHeight === 'Compact' ? 'py-2' : 'py-3'} ${
                          col.id === 'openBalance' ? 'text-right' : ''
                        }`}
                      >
                        {renderCellValue(customer, col.id)}
                      </td>
                    ))}
                    <td
                      className={`px-4 text-right ${
                        rowHeight === 'Compact' ? 'py-2' : 'py-3'
                      }`}
                    >
                      <div className="relative inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => router.push('/create-invoice')}
                          className="text-[12.5px] font-medium text-blue-700 hover:underline whitespace-nowrap"
                        >
                          Create invoice
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenRowDropdownId((curr) =>
                              curr === customer.id ? null : customer.id
                            )
                          }
                          aria-label={`More actions for ${customer.displayName}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-blue-700 hover:bg-neutral-100"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>

                        {openRowDropdownId === customer.id && (
                          <>
                            <div
                              className="fixed inset-0 z-20"
                              onClick={() => setOpenRowDropdownId(null)}
                            />
                            <div className="absolute right-0 top-7 z-30 w-48 rounded-xl border border-neutral-200 bg-white p-1.5 text-left text-[12.5px] text-neutral-800 shadow-xl">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowDropdownId(null);
                                  router.push(`/customers/${customer.id}`);
                                }}
                                className="flex w-full rounded-lg px-3 py-1.5 font-medium text-neutral-950 hover:bg-neutral-100"
                              >
                                View customer profile
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowDropdownId(null);
                                  openEditCustomer(customer);
                                }}
                                className="flex w-full rounded-lg px-3 py-1.5 hover:bg-neutral-100"
                              >
                                Edit customer
                              </button>
                              <div className="my-1 border-t border-neutral-100" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowDropdownId(null);
                                  router.push(`/record-payment?customerId=${customer.id}`);
                                }}
                                className="flex w-full rounded-lg px-3 py-1.5 hover:bg-neutral-100"
                              >
                                Receive payment
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowDropdownId(null);
                                  router.push('/create-sales-receipt');
                                }}
                                className="flex w-full rounded-lg px-3 py-1.5 hover:bg-neutral-100"
                              >
                                Create sales receipt
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowDropdownId(null);
                                  router.push('/create-estimate');
                                }}
                                className="flex w-full rounded-lg px-3 py-1.5 hover:bg-neutral-100"
                              >
                                Create estimate
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowDropdownId(null);
                                  router.push(`/customers/${customer.id}?tab=tasks`);
                                }}
                                className="flex w-full rounded-lg px-3 py-1.5 hover:bg-neutral-100"
                              >
                                Create task
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowDropdownId(null);
                                  toggleCustomerStatus(customer.id);
                                }}
                                className="flex w-full rounded-lg px-3 py-1.5 text-neutral-600 hover:bg-neutral-100"
                              >
                                {customer.status === 'Active'
                                  ? 'Make inactive'
                                  : 'Restore active'}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 text-[12px] text-neutral-500">
          <span>
            {selectedIds.length > 0
              ? `${selectedIds.length} selected`
              : `${filteredCustomers.length} customers`}
          </span>
          <div className="flex items-center gap-3 tabular-nums">
            <span>
              {filteredCustomers.length === 0
                ? '0 - 0 of 0 items'
                : `${(safePage - 1) * rowsPerPage + 1} - ${Math.min(
                    safePage * rowsPerPage,
                    filteredCustomers.length
                  )} of ${filteredCustomers.length} items`}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy link */}
      <div className="pb-2 text-center">
        <button
          type="button"
          onClick={() => setPrivacyOpen(true)}
          className="text-[12.5px] font-medium text-blue-700 hover:underline"
        >
          Privacy
        </button>
      </div>

      {/* Customize Table Drawer */}
      <AnimatePresence>
        {customizeOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCustomizeOpen(false)}
              className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-full max-w-[360px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <h2 className="text-[16px] font-semibold text-neutral-950">Customize</h2>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                {/* Sort */}
                <div className="space-y-3 border-b border-neutral-200 pb-5">
                  <div className="text-[13px] font-semibold text-neutral-950">Sort</div>
                  <div className="space-y-2.5 rounded-lg border border-neutral-200 p-3">
                    <div>
                      <label className="mb-1 block text-[11.5px] text-neutral-600">
                        Sort by
                      </label>
                      <select
                        value={sortBy}
                        onChange={(e) =>
                          setSortBy(
                            e.target.value as 'name' | 'companyName' | 'openBalance'
                          )
                        }
                        className="h-8 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px]"
                      >
                        <option value="name">Name</option>
                        <option value="companyName">Company Name</option>
                        <option value="openBalance">Open Balance</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-neutral-600">
                        Direction
                      </label>
                      <select
                        value={sortDirection}
                        onChange={(e) => setSortDirection(e.target.value as 'asc' | 'desc')}
                        className="h-8 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px]"
                      >
                        <option value="asc">Ascending</option>
                        <option value="desc">Descending</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Rows */}
                <div className="space-y-3 border-b border-neutral-200 pb-5">
                  <div className="text-[13px] font-semibold text-neutral-950">Rows</div>
                  <div>
                    <label className="mb-1 block text-[11.5px] text-neutral-600">
                      Rows per page
                    </label>
                    <select
                      value={rowsPerPage}
                      onChange={(e) => setRowsPerPage(Number(e.target.value))}
                      className="h-8 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px]"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] text-neutral-600">
                      Row height
                    </label>
                    <select
                      value={rowHeight}
                      onChange={(e) =>
                        setRowHeight(e.target.value as 'Comfortable' | 'Compact')
                      }
                      className="h-8 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px]"
                    >
                      <option value="Comfortable">Comfortable</option>
                      <option value="Compact">Compact</option>
                    </select>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-neutral-800">
                    <input
                      type="checkbox"
                      checked={alternateRows}
                      onChange={(e) => setAlternateRows(e.target.checked)}
                      className="h-4 w-4 rounded accent-neutral-900"
                    />
                    <span>Alternate row color</span>
                  </label>
                </div>

                {/* Columns */}
                <div className="space-y-2.5">
                  <div className="text-[13px] font-semibold text-neutral-950">Columns</div>
                  <p className="text-[11.5px] text-neutral-500">
                    Reorder or toggle visible customer columns
                  </p>
                  <div className="space-y-1.5">
                    {columns.map((col, idx) => (
                      <div
                        key={col.id}
                        className="flex items-center justify-between rounded-lg px-1.5 py-1 hover:bg-neutral-50"
                      >
                        <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-neutral-800">
                          <GripVertical className="h-3.5 w-3.5 text-neutral-300" />
                          <input
                            type="checkbox"
                            checked={!!visibleColumns[col.id]}
                            onChange={() =>
                              setVisibleColumns((prev) => ({
                                ...prev,
                                [col.id]: !prev[col.id],
                              }))
                            }
                            className="h-4 w-4 rounded accent-neutral-900"
                          />
                          <span>{col.label}</span>
                        </label>
                        <div className="flex items-center gap-0.5 text-neutral-400">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveColumn(idx, -1)}
                            className="p-0.5 hover:text-neutral-900 disabled:opacity-25"
                            aria-label={`Move ${col.label} up`}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === columns.length - 1}
                            onClick={() => moveColumn(idx, 1)}
                            className="p-0.5 hover:text-neutral-900 disabled:opacity-25"
                            aria-label={`Move ${col.label} down`}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-neutral-200 px-6 py-4 text-right">
                <button
                  type="button"
                  onClick={() => {
                    setCustomizeOpen(false);
                    showToast('Customer table layout updated');
                  }}
                  className="rounded-lg bg-neutral-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-neutral-800"
                >
                  Done
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Customer Create / Edit Drawer */}
      <CustomerDrawer
        open={customerDrawerOpen}
        initialCustomer={editingCustomer}
        initialSection={drawerSection}
        onClose={() => setCustomerDrawerOpen(false)}
        onSave={saveCustomer}
      />

      {/* Privacy Modal */}
      <AnimatePresence>
        {privacyOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPrivacyOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-[15px] font-semibold text-neutral-950">
                    Customer Data Privacy
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[12.5px] leading-relaxed text-neutral-600">
                Customer contact profiles, communication consent, notes, and tasks are stored
                locally in your workspace directory for fast lookup and billing.
              </p>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(false)}
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[12.5px] font-medium text-white"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
