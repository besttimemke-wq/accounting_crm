'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Filter,
  HelpCircle,
  Info,
  PlayCircle,
  Settings,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';

type UploadBillsTab = 'for-review' | 'unpaid' | 'paid';

function formatMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function UploadMultipleBillsView({
  openUploadModalOnMount = true,
}: {
  openUploadModalOnMount?: boolean;
}) {
  const router = useRouter();
  const {
    bills,
    createDraftBillsFromUpload,
    approveReviewBill,
    deleteBill,
    showToast,
  } = useWorkspace();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<UploadBillsTab>('for-review');
  const [uploadModalOpen, setUploadModalOpen] = useState(openUploadModalOnMount);
  const [isDragging, setIsDragging] = useState(false);

  const [addBillDropdownOpen, setAddBillDropdownOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const [forwardingEmail, setForwardingEmail] = useState(
    'expenses@managekube.com'
  );
  const [autoCreateBill, setAutoCreateBill] = useState(true);
  const [notifyExtract, setNotifyExtract] = useState(true);

  const [vendorFilter, setVendorFilter] = useState('All');
  const [dateRangeFilter, setDateRangeFilter] = useState('All dates');
  const [pageSize, setPageSize] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  const [visibleCols, setVisibleCols] = useState({
    source: true,
    billNo: true,
    billDate: true,
    category: true,
    memo: true,
    dueDate: true,
    amount: true,
  });

  const vendorOptions = useMemo(() => {
    const names = new Set<string>();
    bills.forEach((b) => {
      if (b.vendor) names.add(b.vendor);
    });
    return ['All', ...Array.from(names)];
  }, [bills]);

  const tabBills = useMemo(() => {
    const list = bills.filter((b) => {
      if (b.status !== activeTab) return false;
      if (vendorFilter !== 'All' && b.vendor !== vendorFilter) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const cmp = a.billDate.localeCompare(b.billDate);
      return sortAsc ? cmp : -cmp;
    });
  }, [bills, activeTab, vendorFilter, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(tabBills.length / pageSize));
  const pagedBills = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return tabBills.slice(start, start + pageSize);
  }, [tabBills, currentPage, pageSize]);

  const allSelected =
    pagedBills.length > 0 && pagedBills.every((b) => Boolean(selectedIds[b.id]));

  const countsByTab = useMemo(() => {
    return {
      review: bills.filter((b) => b.status === 'for-review').length,
      unpaid: bills.filter((b) => b.status === 'unpaid').length,
      paid: bills.filter((b) => b.status === 'paid').length,
    };
  }, [bills]);

  const processUploadedFiles = (filesList: FileList | File[]) => {
    const files = Array.from(filesList);
    if (files.length === 0) return;
    createDraftBillsFromUpload(files);
    setActiveTab('for-review');
    setUploadModalOpen(false);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(forwardingEmail);
      showToast('Copied forwarding email address');
    } catch {
      showToast('Forwarding address ready to paste');
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-white text-neutral-900">
      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-8">
        {/* Top Breadcrumb & Title Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[12px] text-neutral-500">
              <span>Expenses &amp; Pay Bills</span>
              <span>/</span>
              <span className="font-medium text-neutral-800">Bills</span>
            </div>
            <h1 className="text-[24px] font-semibold tracking-tight text-neutral-950">
              Bills
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setEmailModalOpen(true)}
              className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px] font-semibold text-neutral-900 hover:bg-neutral-50"
            >
              Manage email settings
            </button>

            <button
              type="button"
              onClick={() => router.push('/pay-bills')}
              className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px] font-semibold text-neutral-900 hover:bg-neutral-50"
            >
              Pay bills
            </button>

            <div className="relative inline-flex rounded bg-emerald-700 text-white">
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-l px-4 text-[13px] font-semibold hover:bg-emerald-800"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload multiple bills</span>
              </button>
              <button
                type="button"
                onClick={() => setAddBillDropdownOpen((o) => !o)}
                aria-label="More add bill options"
                className="flex h-9 items-center justify-center rounded-r border-l border-emerald-600 px-2.5 hover:bg-emerald-800"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {addBillDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setAddBillDropdownOpen(false)}
                  />
                  <div className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-1.5 text-neutral-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setAddBillDropdownOpen(false);
                        setUploadModalOpen(true);
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] font-medium hover:bg-neutral-50"
                    >
                      Upload multiple bills
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddBillDropdownOpen(false);
                        router.push('/create-bill');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Add single bill
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Autofill Email Forwarding Banner (Pure White with subtle blue border) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-white px-4 py-3 text-[13px]">
          <div className="flex items-center gap-2.5 text-neutral-800">
            <Info className="h-4 w-4 shrink-0 text-sky-600" />
            <span>
              Anyone can autofill multiple receipts by emailing them to{' '}
              <strong className="font-semibold text-neutral-950">{forwardingEmail}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 rounded border border-neutral-300 bg-white px-3 py-1 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
          >
            <ClipboardCopy className="h-3.5 w-3.5 text-neutral-500" />
            <span>Copy email</span>
          </button>
        </div>

        {/* Navigation Tabs + Help */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white">
          <div className="flex gap-6">
            {(
              [
                { id: 'for-review', label: `For review (${countsByTab.review})` },
                { id: 'unpaid', label: `Unpaid (${countsByTab.unpaid})` },
                { id: 'paid', label: `Paid (${countsByTab.paid})` },
              ] as { id: UploadBillsTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setCurrentPage(1);
                }}
                className={`border-b-2 pb-3 text-[13.5px] font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'border-emerald-700 font-semibold text-emerald-800'
                    : 'border-transparent text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            className="inline-flex items-center gap-1.5 pb-2.5 text-[12.5px] font-medium text-[#0056b3] hover:underline"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            <span>How to manage bills</span>
          </button>
        </div>

        {/* Toolbar: Filter & Customize */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterPopoverOpen((o) => !o)}
              className="inline-flex h-8 items-center gap-1.5 rounded border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <Filter className="h-3.5 w-3.5 text-neutral-500" />
              <span>Filter</span>
              {vendorFilter !== 'All' && (
                <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  {vendorFilter}
                </span>
              )}
            </button>

            {filterPopoverOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setFilterPopoverOpen(false)}
                />
                <div className="absolute left-0 top-10 z-30 w-64 rounded-lg border border-neutral-200 bg-white p-4 shadow-xl space-y-3 text-[12.5px]">
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-neutral-800">Vendor</label>
                    <select
                      value={vendorFilter}
                      onChange={(e) => {
                        setVendorFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="h-8 rounded border border-neutral-300 bg-white px-2"
                    >
                      {vendorOptions.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-neutral-800">Date range</label>
                    <select
                      value={dateRangeFilter}
                      onChange={(e) => setDateRangeFilter(e.target.value)}
                      className="h-8 rounded border border-neutral-300 bg-white px-2"
                    >
                      <option value="All dates">All dates</option>
                      <option value="Last 30 days">Last 30 days</option>
                      <option value="This year">This year</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setVendorFilter('All');
                        setDateRangeFilter('All dates');
                        setFilterPopoverOpen(false);
                      }}
                      className="text-[12px] text-neutral-500 hover:text-neutral-900"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterPopoverOpen(false)}
                      className="rounded bg-emerald-700 px-3 py-1 text-[12px] font-semibold text-white"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCustomizeOpen((o) => !o)}
              className="inline-flex h-8 items-center gap-1.5 rounded border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
              <span>Customize</span>
            </button>

            {customizeOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setCustomizeOpen(false)}
                />
                <div className="absolute right-0 top-10 z-30 w-56 rounded-lg border border-neutral-200 bg-white p-4 shadow-xl space-y-2.5 text-[12.5px]">
                  <div className="font-semibold text-neutral-900">Visible columns</div>
                  {(
                    [
                      { key: 'source', label: 'Source' },
                      { key: 'billNo', label: 'Bill No.' },
                      { key: 'billDate', label: 'Bill Date' },
                      { key: 'category', label: 'Category' },
                      { key: 'memo', label: 'Memo' },
                      { key: 'dueDate', label: 'Due Date' },
                      { key: 'amount', label: 'Amount' },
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

                  <div className="border-t border-neutral-200 pt-2 flex items-center justify-between">
                    <span className="text-neutral-600">Rows</span>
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
              </>
            )}
          </div>
        </div>

        {/* Bills Table */}
        <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead className="border-b border-neutral-200 bg-white text-[12px] font-semibold text-neutral-700">
              <tr>
                <th className="w-10 px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => {
                      const next = { ...selectedIds };
                      pagedBills.forEach((b) => {
                        next[b.id] = e.target.checked;
                      });
                      setSelectedIds(next);
                    }}
                    aria-label="Select all bills"
                    className="h-3.5 w-3.5 accent-emerald-700"
                  />
                </th>
                <th className="px-4 py-3">VENDOR</th>
                {visibleCols.source && <th className="px-4 py-3">SOURCE</th>}
                {visibleCols.billNo && <th className="px-4 py-3">BILL NO.</th>}
                {visibleCols.billDate && (
                  <th
                    onClick={() => setSortAsc((s) => !s)}
                    className="cursor-pointer px-4 py-3 hover:text-neutral-950"
                  >
                    BILL DATE {sortAsc ? '↑' : '↓'}
                  </th>
                )}
                {visibleCols.category && <th className="px-4 py-3">CATEGORY</th>}
                {visibleCols.memo && <th className="px-4 py-3">MEMO</th>}
                {visibleCols.dueDate && <th className="px-4 py-3">DUE DATE</th>}
                {visibleCols.amount && <th className="px-4 py-3 text-right">AMOUNT</th>}
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 bg-white">
              {pagedBills.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center">
                    <div className="mx-auto max-w-md space-y-2.5">
                      <div className="text-[15px] font-semibold text-neutral-900">
                        {activeTab === 'for-review'
                          ? 'No bills waiting for review'
                          : activeTab === 'unpaid'
                            ? 'No unpaid bills'
                            : 'No paid bills'}
                      </div>
                      <p className="text-[13px] text-neutral-500">
                        Upload PDF or image receipts to automatically extract vendor, dates, and
                        amounts into your review queue.
                      </p>
                      <button
                        type="button"
                        onClick={() => setUploadModalOpen(true)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded bg-emerald-700 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-800"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload files</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedBills.map((b) => (
                  <tr key={b.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedIds[b.id])}
                        onChange={(e) =>
                          setSelectedIds((prev) => ({
                            ...prev,
                            [b.id]: e.target.checked,
                          }))
                        }
                        className="h-3.5 w-3.5 accent-emerald-700"
                      />
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-900">{b.vendor}</td>
                    {visibleCols.source && (
                      <td className="px-4 py-3 text-[12.5px] text-neutral-600">
                        {b.source || 'Manual entry'}
                      </td>
                    )}
                    {visibleCols.billNo && (
                      <td className="px-4 py-3 tabular-nums text-neutral-700">{b.billNo}</td>
                    )}
                    {visibleCols.billDate && (
                      <td className="px-4 py-3 tabular-nums text-neutral-700">{b.billDate}</td>
                    )}
                    {visibleCols.category && (
                      <td className="px-4 py-3 text-neutral-700">{b.category}</td>
                    )}
                    {visibleCols.memo && (
                      <td className="px-4 py-3 text-neutral-600">{b.memo || '—'}</td>
                    )}
                    {visibleCols.dueDate && (
                      <td className="px-4 py-3 tabular-nums text-neutral-700">{b.dueDate}</td>
                    )}
                    {visibleCols.amount && (
                      <td className="px-4 py-3 text-right font-medium text-neutral-900 tabular-nums">
                        {formatMoney(b.amount)}
                      </td>
                    )}
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        {b.status === 'for-review' ? (
                          <button
                            type="button"
                            onClick={() => approveReviewBill(b.id)}
                            className="text-[12.5px] font-semibold text-emerald-700 hover:underline"
                          >
                            Approve &amp; Save
                          </button>
                        ) : b.status === 'unpaid' ? (
                          <button
                            type="button"
                            onClick={() => router.push('/pay-bills')}
                            className="text-[12.5px] font-semibold text-[#0056b3] hover:underline"
                          >
                            Pay bill
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => router.push('/bills?tab=paid')}
                            className="text-[12.5px] font-medium text-[#0056b3] hover:underline"
                          >
                            View
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteBill(b.id)}
                          aria-label={`Delete bill ${b.billNo}`}
                          className="text-neutral-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between text-[12.5px] text-neutral-600">
          <div>
            Showing {pagedBills.length} of {tabBills.length} bills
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

      {/* Autofill Multiple Bills Drag-and-Drop Modal */}
      <AnimatePresence>
        {uploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setUploadModalOpen(false)}
              className="fixed inset-0 bg-black/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-neutral-950">
                  Autofill multiple bills
                </h2>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  aria-label="Close modal"
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.heic"
                onChange={(e) => {
                  if (e.target.files) processUploadedFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />

              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files) {
                    processUploadedFiles(e.dataTransfer.files);
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
                  isDragging
                    ? 'border-emerald-700 bg-emerald-50/40'
                    : 'border-neutral-300 bg-white hover:border-emerald-700'
                }`}
              >
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-emerald-700">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="text-[14px] font-semibold text-neutral-900">
                  Drag and drop files here, or{' '}
                  <span className="text-[#0056b3] underline">browse your computer</span>
                </div>
                <div className="mt-1.5 text-[12px] text-neutral-500">
                  Supports PDF, JPG, PNG, and HEIC (each file creates a draft bill under For review)
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-100 pt-3 text-[12.5px] text-neutral-600">
                <span>Forward bills via email: {forwardingEmail}</span>
                <button
                  type="button"
                  onClick={() => {
                    const sampleFile = new File(['sample'], 'microsoft-invoice-dec-2026.pdf', {
                      type: 'application/pdf',
                    });
                    processUploadedFiles([sampleFile]);
                  }}
                  className="font-semibold text-[#0056b3] hover:underline"
                >
                  Test sample upload
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manage Email Settings Modal */}
      <AnimatePresence>
        {emailModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEmailModalOpen(false)}
              className="fixed inset-0 bg-black/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-neutral-700" />
                  <h3 className="text-[16px] font-semibold text-neutral-950">
                    Manage email settings
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Bill forwarding address
                  </label>
                  <input
                    type="email"
                    value={forwardingEmail}
                    onChange={(e) => setForwardingEmail(e.target.value)}
                    className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={autoCreateBill}
                    onChange={(e) => setAutoCreateBill(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  <span>Automatically extract emailed PDFs into For review</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={notifyExtract}
                    onChange={(e) => setNotifyExtract(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  <span>Send confirmation when bills finish processing</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(false)}
                  className="rounded border border-neutral-300 bg-white px-4 py-1.5 text-[13px] font-medium text-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailModalOpen(false);
                    showToast('Bill email forwarding settings saved');
                  }}
                  className="rounded bg-emerald-700 px-4 py-1.5 text-[13px] font-semibold text-white hover:bg-emerald-800"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {helpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHelpModalOpen(false)}
              className="fixed inset-0 bg-black/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-[16px] font-semibold text-neutral-950">
                    How to manage uploaded bills
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] leading-relaxed text-neutral-600">
                Drag and drop PDF or receipt images into the upload window to stage draft bills
                under <strong>For review</strong>. Click <strong>Approve &amp; Save</strong> to move
                any bill to <strong>Unpaid</strong>, or jump straight to <strong>Pay bills</strong>.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  className="rounded bg-emerald-700 px-4 py-1.5 text-[13px] font-semibold text-white"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
