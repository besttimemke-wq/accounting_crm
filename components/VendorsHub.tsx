'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Landmark,
  Printer,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useWorkspace,
  type VendorRecord,
} from '@/components/WorkspaceContext';
import VendorDrawer, { type VendorDrawerTab } from '@/components/VendorDrawer';

function formatMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function VendorsHub({
  openNewOnMount = false,
}: {
  openNewOnMount?: boolean;
}) {
  const router = useRouter();
  const {
    vendors,
    bills,
    billPayments,
    vendorCredits,
    toggleVendorStatus,
    saveVendor,
    showToast,
  } = useWorkspace();

  const importInputRef = useRef<HTMLInputElement>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [summaryFilter, setSummaryFilter] = useState<'all' | 'overdue' | 'open'>('all');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [pageSize, setPageSize] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortAsc, setSortAsc] = useState(true);

  const [visibleCols, setVisibleCols] = useState({
    company: true,
    phone: true,
    email: true,
    paymentInfo: true,
    openBalance: true,
  });

  // Menus & Drawers
  const [payDropdownOpen, setPayDropdownOpen] = useState(false);
  const [newDropdownOpen, setNewDropdownOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [openActionVendorId, setOpenActionVendorId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  // Vendor Slide-Over Drawer
  const [drawerOpen, setDrawerOpen] = useState(openNewOnMount);
  const [editingVendor, setEditingVendor] = useState<VendorRecord | null>(null);
  const [drawerTab, setDrawerTab] = useState<VendorDrawerTab>('contact');

  // Helper Modals (Import vendors & Prepare 1099s)
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [prep1099Open, setPrep1099Open] = useState(false);

  // Compute live vendor open & overdue balances from bills/credits
  const vendorStatsMap = useMemo(() => {
    const map: Record<string, { openBalance: number; overdueBalance: number }> = {};
    vendors.forEach((v) => {
      const nameLower = (v.displayName || v.companyName).toLowerCase();
      const matchingBills = bills.filter(
        (b) => b.vendor.toLowerCase() === nameLower && b.status === 'unpaid'
      );
      const billsOpen = matchingBills.reduce((s, b) => s + b.openBalance, 0);
      const matchingCredits = vendorCredits
        .filter((c) => c.vendor.toLowerCase() === nameLower)
        .reduce((s, c) => s + c.amount, 0);
      const openBalance = Math.max(0, v.openingBalance + billsOpen - matchingCredits);
      map[v.id] = {
        openBalance,
        overdueBalance: v.overdueBalance,
      };
    });
    return map;
  }, [vendors, bills, vendorCredits]);

  const summaryTotals = useMemo(() => {
    let overdueCount = 0;
    let overdueTotal = 0;
    let openCount = 0;
    let openTotal = 0;

    vendors.forEach((v) => {
      if (v.status !== 'Active') return;
      const stats = vendorStatsMap[v.id] || { openBalance: 0, overdueBalance: 0 };
      if (stats.overdueBalance > 0) {
        overdueCount += 1;
        overdueTotal += stats.overdueBalance;
      }
      if (stats.openBalance > 0) {
        openCount += 1;
        openTotal += stats.openBalance;
      }
    });

    const paidBills = billPayments.filter((p) => p.status === 'Paid');
    const paidTotal = paidBills.reduce((s, p) => s + p.amount, 0);

    return {
      overdueCount,
      overdueTotal,
      openCount,
      openTotal,
      paidCount: paidBills.length,
      paidTotal,
    };
  }, [vendors, vendorStatsMap, billPayments]);

  const filteredVendors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = vendors.filter((v) => {
      if (!includeInactive && v.status !== 'Active') return false;
      const stats = vendorStatsMap[v.id] || { openBalance: 0, overdueBalance: 0 };
      if (summaryFilter === 'overdue' && stats.overdueBalance <= 0) return false;
      if (summaryFilter === 'open' && stats.openBalance <= 0) return false;
      if (q) {
        const hay = [v.displayName, v.companyName, v.email, v.phone]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const cmp = a.displayName.localeCompare(b.displayName);
      return sortAsc ? cmp : -cmp;
    });
  }, [vendors, includeInactive, summaryFilter, searchTerm, sortAsc, vendorStatsMap]);

  const totalPages = Math.max(1, Math.ceil(filteredVendors.length / pageSize));
  const pagedVendors = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredVendors.slice(start, start + pageSize);
  }, [filteredVendors, currentPage, pageSize]);

  const allPageSelected =
    pagedVendors.length > 0 && pagedVendors.every((v) => Boolean(selectedIds[v.id]));

  const openDrawer = (target: VendorRecord | null, tab: VendorDrawerTab = 'contact') => {
    setEditingVendor(target);
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const handleExportCsv = () => {
    const headers = ['Vendor', 'Company', 'Phone', 'Email', 'Open Balance', 'Status'];
    const rows = filteredVendors.map((v) => {
      const bal = (vendorStatsMap[v.id]?.openBalance ?? 0).toFixed(2);
      return [
        `"${(v.displayName || '').replace(/"/g, '""')}"`,
        `"${(v.companyName || '').replace(/"/g, '""')}"`,
        `"${(v.phone || '').replace(/"/g, '""')}"`,
        `"${(v.email || '').replace(/"/g, '""')}"`,
        bal,
        v.status,
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vendors-list.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported vendors list to CSV');
  };

  const handleImportSampleCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    let importedCount = 0;
    lines.slice(lines[0]?.toLowerCase().includes('vendor') ? 1 : 0).forEach((line) => {
      const [name, company, email, phone] = line.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
      if (!name) return;
      saveVendor({
        companyName: company || name,
        displayName: name,
        title: '',
        firstName: '',
        middleName: '',
        lastName: '',
        suffix: '',
        email: email || '',
        phone: phone || '',
        cc: '',
        bcc: '',
        mobile: '',
        fax: '',
        other: '',
        website: '',
        printOnCheckName: name,
        street1: '',
        street2: '',
        city: '',
        state: '',
        zip: '',
        country: '',
        notes: `Imported from ${file.name}`,
        attachments: [],
        bankAccountNo: '',
        routingNo: '',
        taxId: '',
        terms: 'Net 30',
        accountNo: '',
        defaultExpenseCategory: '',
        track1099: false,
        openingBalance: 0,
        asOfDate: '2026-12-13',
        openBalance: 0,
        overdueBalance: 0,
        status: 'Active',
      });
      importedCount += 1;
    });
    setImportModalOpen(false);
    e.target.value = '';
    if (importedCount > 0) {
      showToast(`Imported ${importedCount} vendor${importedCount === 1 ? '' : 's'}`);
    } else {
      showToast('No vendor rows detected in CSV');
    }
  };

  const tracking1099Vendors = useMemo(
    () => vendors.filter((v) => v.track1099),
    [vendors]
  );

  return (
    <div className="flex min-h-full flex-col bg-white text-neutral-900">
      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-8">
        {/* Top Breadcrumb & Title Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[12px] text-neutral-500">
              <span>Expenses &amp; Pay Bills</span>
              <span>/</span>
              <span className="font-medium text-neutral-800">Vendors</span>
            </div>
            <h1 className="text-[24px] font-semibold tracking-tight text-neutral-950">
              Vendors
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Pay vendors dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setPayDropdownOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-2 rounded border border-neutral-300 bg-white px-4 text-[13px] font-semibold text-neutral-900 transition-colors hover:bg-neutral-50"
              >
                <span>Pay vendors</span>
                <ChevronDown className="h-3.5 w-3.5 text-neutral-600" />
              </button>

              {payDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setPayDropdownOpen(false)}
                  />
                  <div className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setPayDropdownOpen(false);
                        router.push('/pay-bills');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      Pay Bills
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayDropdownOpen(false);
                        setPrep1099Open(true);
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      Prepare 1099s
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayDropdownOpen(false);
                        router.push('/create-check?view=order');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      Order checks
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* New vendor split button */}
            <div className="relative inline-flex rounded bg-emerald-700 text-white shadow-2xs">
              <button
                type="button"
                onClick={() => openDrawer(null, 'contact')}
                className="h-9 rounded-l px-4 text-[13px] font-semibold transition-colors hover:bg-emerald-800"
              >
                New vendor
              </button>
              <button
                type="button"
                onClick={() => setNewDropdownOpen((o) => !o)}
                aria-label="More new vendor options"
                className="flex h-9 items-center justify-center rounded-r border-l border-emerald-600 px-2.5 transition-colors hover:bg-emerald-800"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {newDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setNewDropdownOpen(false)}
                  />
                  <div className="absolute right-0 top-10 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1.5 text-neutral-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setNewDropdownOpen(false);
                        setImportModalOpen(true);
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Import vendors
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Summary Bar (3 Segments on white surface) */}
        <div className="grid grid-cols-1 divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
          <button
            type="button"
            onClick={() =>
              setSummaryFilter((f) => (f === 'overdue' ? 'all' : 'overdue'))
            }
            className={`flex flex-col items-start gap-1 px-6 py-4 text-left transition-colors ${
              summaryFilter === 'overdue' ? 'bg-amber-50/40' : 'hover:bg-neutral-50/60'
            }`}
          >
            <div className="flex w-full items-center justify-between text-[12px] font-medium text-neutral-600">
              <span>{summaryTotals.overdueCount} OVERDUE</span>
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            </div>
            <div className="text-[22px] font-semibold text-neutral-950 tabular-nums">
              {formatMoney(summaryTotals.overdueTotal)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSummaryFilter((f) => (f === 'open' ? 'all' : 'open'))}
            className={`flex flex-col items-start gap-1 px-6 py-4 text-left transition-colors ${
              summaryFilter === 'open' ? 'bg-sky-50/40' : 'hover:bg-neutral-50/60'
            }`}
          >
            <div className="flex w-full items-center justify-between text-[12px] font-medium text-neutral-600">
              <span>{summaryTotals.openCount} OPEN BILLS</span>
              <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
            </div>
            <div className="text-[22px] font-semibold text-neutral-950 tabular-nums">
              {formatMoney(summaryTotals.openTotal)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => router.push('/bills?tab=paid')}
            className="flex flex-col items-start gap-1 px-6 py-4 text-left transition-colors hover:bg-neutral-50/60"
          >
            <div className="flex w-full items-center justify-between text-[12px] font-medium text-neutral-600">
              <span>{summaryTotals.paidCount} PAID LAST 30 DAYS</span>
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
            </div>
            <div className="text-[22px] font-semibold text-neutral-950 tabular-nums">
              {formatMoney(summaryTotals.paidTotal)}
            </div>
          </button>
        </div>

        {/* Active filter pill row if filtered */}
        {summaryFilter !== 'all' && (
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="inline-flex items-center gap-1.5 rounded border border-neutral-300 bg-white px-2.5 py-1 font-medium text-neutral-800">
              <Filter className="h-3 w-3 text-neutral-500" />
              <span>
                Filter: {summaryFilter === 'overdue' ? 'Overdue' : 'Open Bills'}
              </span>
              <button
                type="button"
                onClick={() => setSummaryFilter('all')}
                className="text-neutral-500 hover:text-neutral-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          </div>
        )}

        {/* Table Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search vendors..."
              className="h-9 w-full rounded border border-neutral-300 bg-white pl-9 pr-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              title="Print"
              aria-label="Print vendor list"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              title="Export to CSV"
              aria-label="Export vendors to CSV"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCustomizeOpen((o) => !o)}
              title="Settings"
              aria-label="Customize columns"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Settings className="h-4 w-4" />
            </button>

            {customizeOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setCustomizeOpen(false)}
                />
                <div className="absolute right-0 top-10 z-30 w-60 rounded-lg border border-neutral-200 bg-white p-4 shadow-xl space-y-3 text-[12.5px]">
                  <div className="font-semibold text-neutral-900">Columns</div>
                  <div className="space-y-2">
                    {(
                      [
                        { key: 'company', label: 'Company' },
                        { key: 'phone', label: 'Phone' },
                        { key: 'email', label: 'Email' },
                        { key: 'paymentInfo', label: 'Payment info' },
                        { key: 'openBalance', label: 'Open balance' },
                      ] as { key: keyof typeof visibleCols; label: string }[]
                    ).map((col) => (
                      <label key={col.key} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={visibleCols[col.key]}
                          onChange={(e) =>
                            setVisibleCols((prev) => ({
                              ...prev,
                              [col.key]: e.target.checked,
                            }))
                          }
                          className="h-3.5 w-3.5 accent-emerald-700"
                        />
                        <span>{col.label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="border-t border-neutral-200 pt-2.5 space-y-2">
                    <div className="font-semibold text-neutral-900">Other</div>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeInactive}
                        onChange={(e) => setIncludeInactive(e.target.checked)}
                        className="h-3.5 w-3.5 accent-emerald-700"
                      />
                      <span>Include inactive</span>
                    </label>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-600">Rows per page</span>
                      <select
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                        className="h-7 rounded border border-neutral-300 bg-white px-2 text-[12px]"
                      >
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Vendors Table */}
        <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead className="border-b border-neutral-200 bg-white text-[12px] font-semibold text-neutral-700">
              <tr>
                <th className="w-10 px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={(e) => {
                      const next = { ...selectedIds };
                      pagedVendors.forEach((v) => {
                        next[v.id] = e.target.checked;
                      });
                      setSelectedIds(next);
                    }}
                    aria-label="Select all vendors"
                    className="h-3.5 w-3.5 accent-emerald-700"
                  />
                </th>
                <th
                  onClick={() => setSortAsc((s) => !s)}
                  className="cursor-pointer px-4 py-3 hover:text-neutral-950"
                >
                  VENDOR {sortAsc ? '↑' : '↓'}
                </th>
                {visibleCols.company && <th className="px-4 py-3">COMPANY</th>}
                {visibleCols.phone && <th className="px-4 py-3">PHONE</th>}
                {visibleCols.email && <th className="px-4 py-3">EMAIL</th>}
                {visibleCols.paymentInfo && <th className="px-4 py-3">PAYMENT INFO</th>}
                {visibleCols.openBalance && (
                  <th className="px-4 py-3 text-right">OPEN BALANCE</th>
                )}
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 bg-white">
              {pagedVendors.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-[13.5px] text-neutral-500"
                  >
                    No vendors matched the current search or filter.
                  </td>
                </tr>
              ) : (
                pagedVendors.map((v) => {
                  const openBal = vendorStatsMap[v.id]?.openBalance ?? 0;
                  const hasAch = Boolean(v.bankAccountNo && v.routingNo);
                  const maskedAcct = hasAch ? `ACH ••${v.bankAccountNo.slice(-4)}` : '';
                  const isMenuOpen = openActionVendorId === v.id;

                  return (
                    <tr
                      key={v.id}
                      className="transition-colors hover:bg-neutral-50/70"
                    >
                      <td className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedIds[v.id])}
                          onChange={(e) =>
                            setSelectedIds((prev) => ({
                              ...prev,
                              [v.id]: e.target.checked,
                            }))
                          }
                          aria-label={`Select ${v.displayName}`}
                          className="h-3.5 w-3.5 accent-emerald-700"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => router.push(`/vendors/${v.id}`)}
                          className="font-semibold text-[#0056b3] hover:underline"
                        >
                          {v.displayName}
                        </button>
                        {v.status === 'Inactive' && (
                          <span className="ml-2 text-[11px] font-medium text-neutral-400">
                            (Inactive)
                          </span>
                        )}
                      </td>
                      {visibleCols.company && (
                        <td className="px-4 py-3 text-neutral-800">
                          {v.companyName || v.displayName}
                        </td>
                      )}
                      {visibleCols.phone && (
                        <td className="px-4 py-3 text-neutral-700">{v.phone || '—'}</td>
                      )}
                      {visibleCols.email && (
                        <td className="px-4 py-3 text-neutral-700">{v.email || '—'}</td>
                      )}
                      {visibleCols.paymentInfo && (
                        <td className="px-4 py-3">
                          {hasAch ? (
                            <button
                              type="button"
                              onClick={() => openDrawer(v, 'ach')}
                              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700 hover:underline"
                            >
                              <Landmark className="h-3.5 w-3.5" />
                              <span>{maskedAcct}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openDrawer(v, 'ach')}
                              className="text-[12.5px] font-medium text-[#0056b3] hover:underline"
                            >
                              Add payment info
                            </button>
                          )}
                        </td>
                      )}
                      {visibleCols.openBalance && (
                        <td className="px-4 py-3 text-right font-medium text-neutral-900 tabular-nums">
                          {formatMoney(openBal)}
                        </td>
                      )}
                      <td className="relative px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => router.push('/create-bill')}
                            className="text-[13px] font-medium text-[#0056b3] hover:underline"
                          >
                            Create bill
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenActionVendorId(isMenuOpen ? null : v.id)
                            }
                            aria-label={`More actions for ${v.displayName}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-[#0056b3] hover:bg-neutral-100"
                          >
                            <ChevronDown className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {isMenuOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-20"
                              onClick={() => setOpenActionVendorId(null)}
                            />
                            <div className="absolute right-4 top-10 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-xl">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionVendorId(null);
                                  router.push('/create-bill');
                                }}
                                className="flex w-full px-3.5 py-2 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Create bill
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionVendorId(null);
                                  router.push('/record-expense');
                                }}
                                className="flex w-full px-3.5 py-2 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Create expense
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionVendorId(null);
                                  router.push('/create-check');
                                }}
                                className="flex w-full px-3.5 py-2 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Create check
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionVendorId(null);
                                  router.push('/vendor-credit');
                                }}
                                className="flex w-full px-3.5 py-2 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Vendor credit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionVendorId(null);
                                  toggleVendorStatus(v.id);
                                }}
                                className="flex w-full px-3.5 py-2 text-[12.5px] text-neutral-700 hover:bg-neutral-50"
                              >
                                {v.status === 'Active' ? 'Make inactive' : 'Make active'}
                              </button>
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between text-[12.5px] text-neutral-600">
          <div>
            Showing {pagedVendors.length} of {filteredVendors.length} vendors
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-7 items-center gap-1 rounded border border-neutral-300 bg-white px-2.5 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <span className="tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-7 items-center gap-1 rounded border border-neutral-300 bg-white px-2.5 disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Vendor Slide-Over Drawer */}
      <VendorDrawer
        key={`${editingVendor?.id || 'new'}-${drawerTab}-${drawerOpen ? 'open' : 'closed'}`}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        vendor={editingVendor}
        initialTab={drawerTab}
      />

      {/* Import Vendors Modal */}
      <AnimatePresence>
        {importModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setImportModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">Import vendors</h3>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] text-neutral-600">
                Upload a CSV file with columns: Vendor, Company, Email, Phone.
              </p>
              <input
                ref={importInputRef}
                type="file"
                accept=".csv"
                onChange={handleImportSampleCsv}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-8 text-center hover:border-emerald-700"
              >
                <span className="text-[13px] font-semibold text-emerald-700">
                  Select CSV file
                </span>
                <span className="mt-1 text-[11.5px] text-neutral-500">
                  Creates active vendor profiles immediately
                </span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Prepare 1099s Modal */}
      <AnimatePresence>
        {prep1099Open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPrep1099Open(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">Prepare 1099s</h3>
                <button
                  type="button"
                  onClick={() => setPrep1099Open(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] text-neutral-600">
                {tracking1099Vendors.length === 0
                  ? 'No vendors are currently marked for 1099 tracking. Open a vendor drawer under Additional info to enable Track payments for 1099.'
                  : `${tracking1099Vendors.length} vendor(s) ready for 1099 summary filing.`}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPrep1099Open(false)}
                  className="rounded border border-neutral-300 bg-white px-4 py-1.5 text-[13px] font-medium text-neutral-800"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrep1099Open(false);
                    window.print();
                  }}
                  className="rounded bg-emerald-700 px-4 py-1.5 text-[13px] font-semibold text-white hover:bg-emerald-800"
                >
                  Print 1099 Summary
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
