'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  FileText,
  Filter,
  HelpCircle,
  Maximize2,
  MessageSquare,
  Minimize2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useWorkspace,
  type ReceiptDocumentRecord,
} from '@/components/WorkspaceContext';

function fmtMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function ReceiptsWorkflow() {
  const {
    receiptDocs,
    receiptForwardingEmail,
    chartAccounts,
    vendors,
    addReceiptsFromFiles,
    updateReceiptDoc,
    approveReceiptToExpense,
    deleteReceiptDocs,
    saveReceiptForwardingEmail,
    showToast,
  } = useWorkspace();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'for-review' | 'reviewed'>('for-review');
  const [isDragging, setIsDragging] = useState(false);
  const [sortAsc, setSortAsc] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'unassigned' | 'ready'>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [showPaymentAccountCol, setShowPaymentAccountCol] = useState(true);
  const [showTaxLine, setShowTaxLine] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Dropdowns & Modals
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailDraft, setEmailDraft] = useState(receiptForwardingEmail);
  const [reviewingDoc, setReviewingDoc] = useState<ReceiptDocumentRecord | null>(null);

  const tabCounts = useMemo(
    () => ({
      forReview: receiptDocs.filter((r) => r.status === 'for-review').length,
      reviewed: receiptDocs.filter((r) => r.status === 'reviewed').length,
    }),
    [receiptDocs]
  );

  const filteredDocs = useMemo(() => {
    const list = receiptDocs.filter((r) => {
      if (r.status !== activeTab) return false;
      if (filterMode === 'unassigned' && r.category) return false;
      if (filterMode === 'ready' && (!r.category || !r.vendor)) return false;
      return true;
    });
    return sortAsc ? [...list].reverse() : list;
  }, [receiptDocs, activeTab, filterMode, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredDocs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedDocs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredDocs.slice(start, start + pageSize);
  }, [filteredDocs, safePage]);

  const paymentAccountOptions = useMemo(
    () =>
      chartAccounts
        .filter(
          (c) =>
            c.status === 'Active' &&
            (c.accountType === 'Bank' ||
              c.accountType === 'Other Current Liabilities' ||
              c.name === 'Business AMEX')
        )
        .map((c) => c.name),
    [chartAccounts]
  );

  const categoryOptions = useMemo(
    () =>
      chartAccounts
        .filter((c) => c.status === 'Active' && c.statementBadge === 'P&L')
        .map((c) => c.name),
    [chartAccounts]
  );

  const vendorOptions = useMemo(
    () => vendors.filter((v) => v.status === 'Active').map((v) => v.displayName),
    [vendors]
  );

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).map((f) => ({ name: f.name, size: f.size }));
    addReceiptsFromFiles(files);
    setActiveTab('for-review');
  };

  const handleCopyForwardingEmail = () => {
    navigator.clipboard?.writeText(receiptForwardingEmail).catch(() => {});
    showToast(`Copied ${receiptForwardingEmail}`);
  };

  const allSelected =
    paginatedDocs.length > 0 &&
    paginatedDocs.every((d) => selectedIds.includes(d.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !paginatedDocs.some((d) => d.id === id))
      );
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...paginatedDocs.map((d) => d.id)]))
      );
    }
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-40 overflow-y-auto bg-white'
          : 'min-h-full bg-white'
      }
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Aligned Breadcrumb + Accounting Sub-Navigation */}
        <div className="space-y-3 border-b border-neutral-200 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px]">
              <Link href="/" className="text-neutral-500 hover:text-neutral-900">
                Home
              </Link>
              <span className="text-neutral-400">/</span>
              <Link href="/accounting" className="text-neutral-500 hover:text-neutral-900">
                Accounting
              </Link>
              <span className="text-neutral-400">/</span>
              <span className="font-medium text-neutral-900">Receipts</span>
            </nav>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1 text-[12.5px]">
              <Link
                href="/accounting"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Overview
              </Link>
              <Link
                href="/bank-accounts"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Bank transactions
              </Link>
              <Link
                href="/bank-accounts?view=connect"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Connect account
              </Link>
              <Link
                href="/rules"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Rules
              </Link>
              <span className="rounded-md bg-neutral-900 px-3 py-1 font-medium text-white">
                Receipts
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Receipts
              </h1>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label="Receipt capture help"
                className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Feedback</span>
              </button>

              <button
                type="button"
                onClick={handleCopyForwardingEmail}
                title="Copy forwarding email address"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmailDraft(receiptForwardingEmail);
                  setEmailModalOpen(true);
                }}
                className="inline-flex h-9 items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Manage email settings
              </button>

              <div className="relative inline-flex">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-l-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload receipts</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMenuOpen((v) => !v)}
                  aria-label="More upload options"
                  className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 bg-emerald-800 px-2 text-white hover:bg-emerald-900"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {uploadMenuOpen && (
                  <div className="absolute right-0 top-10 z-30 w-52 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="block w-full px-3.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                    >
                      Upload from this device
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadMenuOpen(false);
                        addReceiptsFromFiles([
                          { name: 'Office_Depot_Receipt_1214.pdf', size: 148200 },
                        ]);
                        setActiveTab('for-review');
                      }}
                      className="block w-full px-3.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                    >
                      Scan sample receipt (PDF)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-[13.5px] text-neutral-900">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Anyone can autofill multiple receipts or create bills and expenses by sending files to:{' '}
              <strong className="font-semibold text-neutral-950">
                {receiptForwardingEmail}
              </strong>
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyForwardingEmail}
            aria-label="Copy forwarding email"
            className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <Copy className="h-3 w-3" />
            <span>Copy</span>
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.heic"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Drag & Drop Upload Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed px-6 py-12 text-center transition-colors ${
            isDragging
              ? 'border-emerald-700 bg-emerald-50/40'
              : 'border-neutral-400 bg-white'
          }`}
        >
          <div className="text-[14px] text-neutral-900">
            Drag and drop documents anywhere in the dotted lines or select another option
          </div>
          <div className="text-[12px] text-neutral-500">
            Supported formats: PDF, PNG, JPEG, HEIC.
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-1 inline-flex h-9 items-center gap-2 rounded-lg bg-neutral-950 px-4 text-[13px] font-medium text-white hover:bg-neutral-800"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload from this device</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-neutral-200">
          <button
            type="button"
            onClick={() => {
              setActiveTab('for-review');
              setSelectedIds([]);
              setPage(1);
            }}
            className={`pb-2.5 text-[14px] font-medium border-b-2 transition-colors ${
              activeTab === 'for-review'
                ? 'border-neutral-950 text-neutral-950'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            }`}
          >
            For review{tabCounts.forReview > 0 ? ` (${tabCounts.forReview})` : ''}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('reviewed');
              setSelectedIds([]);
              setPage(1);
            }}
            className={`pb-2.5 text-[14px] font-medium border-b-2 transition-colors ${
              activeTab === 'reviewed'
                ? 'border-neutral-950 text-neutral-950'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Reviewed{tabCounts.reviewed > 0 ? ` (${tabCounts.reviewed})` : ''}
          </button>
        </div>

        {/* Table Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <Filter className="h-3.5 w-3.5 text-neutral-500" />
              <span>Filter</span>
              <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
            </button>

            {filterOpen && (
              <div className="absolute left-0 top-9 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                {(
                  [
                    { id: 'all', label: 'All receipts' },
                    { id: 'unassigned', label: 'Missing category' },
                    { id: 'ready', label: 'Ready to post' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setFilterMode(opt.id);
                      setFilterOpen(false);
                      setPage(1);
                    }}
                    className={`block w-full px-3.5 py-1.5 text-left text-[12.5px] hover:bg-neutral-50 ${
                      filterMode === opt.id
                        ? 'font-semibold text-emerald-800'
                        : 'text-neutral-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  deleteReceiptDocs(selectedIds);
                  setSelectedIds([]);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-[12.5px] font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete selected ({selectedIds.length})</span>
              </button>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCustomizeOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
              <span>Customize</span>
            </button>

            {customizeOpen && (
              <div className="absolute right-0 top-9 z-30 w-52 rounded-lg border border-neutral-200 bg-white p-2.5 shadow-lg space-y-1.5">
                <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-[12.5px] text-neutral-800 hover:bg-neutral-50">
                  <input
                    type="checkbox"
                    checked={showPaymentAccountCol}
                    onChange={(e) => setShowPaymentAccountCol(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-neutral-300 text-emerald-700"
                  />
                  <span>Show Payment account</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-[12.5px] text-neutral-800 hover:bg-neutral-50">
                  <input
                    type="checkbox"
                    checked={showTaxLine}
                    onChange={(e) => setShowTaxLine(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-neutral-300 text-emerald-700"
                  />
                  <span>Show Tax line</span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Data Table */}
        <div className="border-t border-neutral-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-neutral-900 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-900">
                <tr>
                  <th className="w-10 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      disabled={paginatedDocs.length === 0}
                      onChange={toggleSelectAll}
                      aria-label="Select all receipts"
                      className="h-4 w-4 rounded border-neutral-400 text-emerald-700"
                    />
                  </th>
                  <th className="px-3 py-3">Receipt</th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSortAsc((v) => !v)}
                      className="inline-flex items-center gap-1 uppercase hover:text-emerald-800"
                    >
                      <span>Date</span>
                      {sortAsc ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-3">Vendor</th>
                  {showPaymentAccountCol && (
                    <th className="px-3 py-3">Payment account</th>
                  )}
                  <th className="px-3 py-3 text-right">Amount / Tax</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {paginatedDocs.length > 0 &&
                  paginatedDocs.map((doc) => {
                    const isSelected = selectedIds.includes(doc.id);
                    return (
                      <tr
                        key={doc.id}
                        className={
                          isSelected
                            ? 'bg-emerald-50/40'
                            : 'bg-white hover:bg-neutral-50/70'
                        }
                      >
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                prev.includes(doc.id)
                                  ? prev.filter((id) => id !== doc.id)
                                  : [...prev, doc.id]
                              )
                            }
                            aria-label={`Select ${doc.fileName}`}
                            className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                          />
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-neutral-500" />
                            <div>
                              <div className="font-medium text-neutral-950">
                                {doc.fileName}
                              </div>
                              <div className="text-[11px] text-neutral-500">
                                {doc.fileSizeLabel}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-neutral-800 tabular-nums">
                          {doc.date}
                        </td>
                        <td className="px-3 py-3 font-medium text-neutral-950">
                          {doc.vendor}
                        </td>
                        {showPaymentAccountCol && (
                          <td className="px-3 py-3 text-neutral-700">
                            {doc.paymentAccount}
                          </td>
                        )}
                        <td className="px-3 py-3 text-right tabular-nums">
                          <div className="font-medium text-neutral-950">
                            {fmtMoney(doc.amount)}
                          </div>
                          {showTaxLine && (
                            <div className="text-[11px] text-neutral-500">
                              Tax: {fmtMoney(doc.tax)}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-neutral-700">
                          {doc.category}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          {doc.status === 'for-review' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setReviewingDoc(doc)}
                                className="h-7 rounded border border-neutral-300 bg-white px-2.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                              >
                                Review
                              </button>
                              <button
                                type="button"
                                onClick={() => approveReceiptToExpense(doc.id)}
                                className="h-7 rounded bg-emerald-800 px-2.5 text-[12px] font-medium text-white hover:bg-emerald-900"
                              >
                                Add
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700">
                              <Check className="h-3.5 w-3.5" />
                              <span>Reviewed</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* Empty State */}
          {paginatedDocs.length === 0 && (
            <div className="flex flex-col items-center justify-center border-b border-neutral-900 py-16 text-center">
              <h3 className="text-[16px] font-semibold text-neutral-950">
                {activeTab === 'for-review'
                  ? 'Add new receipts to get started'
                  : 'No reviewed receipts yet'}
              </h3>
              <p className="mt-1 text-[13.5px] text-neutral-600">
                {activeTab === 'for-review'
                  ? "We'll pull out the info so you can review it and add it to your books."
                  : 'Receipts you review and post to expenses will appear here.'}
              </p>
            </div>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-end gap-4 py-4 text-[13px] text-neutral-800 tabular-nums">
            <span>
              {filteredDocs.length === 0
                ? '0 - 0 of 0 items'
                : `${(safePage - 1) * pageSize + 1} - ${Math.min(
                    safePage * pageSize,
                    filteredDocs.length
                  )} of ${filteredDocs.length} items`}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(1)}
                aria-label="First page"
                className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span>Page</span>
              <span className="inline-flex h-7 min-w-8 items-center justify-center rounded border border-neutral-900 px-2 text-[12.5px] font-medium">
                {safePage}
              </span>
              <span>of {totalPages}</span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(totalPages)}
                aria-label="Last page"
                className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
              >
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Review Receipt Modal */}
      <AnimatePresence>
        {reviewingDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setReviewingDoc(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-neutral-200 pb-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-neutral-950">
                    Review Receipt — {reviewingDoc.fileName}
                  </h3>
                  <p className="text-[12px] text-neutral-500">
                    Confirm extracted details and post as an expense to your ledger.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewingDoc(null)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Receipt date
                  </label>
                  <input
                    type="text"
                    value={reviewingDoc.date}
                    onChange={(e) =>
                      setReviewingDoc({ ...reviewingDoc, date: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Vendor
                  </label>
                  <input
                    type="text"
                    list="receipt-vendor-list"
                    value={reviewingDoc.vendor}
                    onChange={(e) =>
                      setReviewingDoc({ ...reviewingDoc, vendor: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                  <datalist id="receipt-vendor-list">
                    {vendorOptions.map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Payment account
                  </label>
                  <select
                    value={reviewingDoc.paymentAccount}
                    onChange={(e) =>
                      setReviewingDoc({
                        ...reviewingDoc,
                        paymentAccount: e.target.value,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                  >
                    {paymentAccountOptions.map((acc) => (
                      <option key={acc} value={acc}>
                        {acc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Category
                  </label>
                  <select
                    value={reviewingDoc.category}
                    onChange={(e) =>
                      setReviewingDoc({ ...reviewingDoc, category: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={reviewingDoc.amount}
                    onChange={(e) =>
                      setReviewingDoc({
                        ...reviewingDoc,
                        amount: Number(e.target.value) || 0,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Tax
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={reviewingDoc.tax}
                    onChange={(e) =>
                      setReviewingDoc({
                        ...reviewingDoc,
                        tax: Number(e.target.value) || 0,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                  Memo
                </label>
                <input
                  type="text"
                  value={reviewingDoc.memo}
                  onChange={(e) =>
                    setReviewingDoc({ ...reviewingDoc, memo: e.target.value })
                  }
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    deleteReceiptDocs([reviewingDoc.id]);
                    setReviewingDoc(null);
                  }}
                  className="h-9 rounded-lg border border-rose-200 px-3 text-[12.5px] font-medium text-rose-700 hover:bg-rose-50"
                >
                  Delete receipt
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateReceiptDoc(reviewingDoc.id, reviewingDoc);
                      setReviewingDoc(null);
                      showToast('Saved receipt changes');
                    }}
                    className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Save draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateReceiptDoc(reviewingDoc.id, reviewingDoc);
                      approveReceiptToExpense(reviewingDoc.id);
                      setReviewingDoc(null);
                    }}
                    className="h-9 rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Create expense
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manage Email Settings / Help / Feedback Modals */}
      <AnimatePresence>
        {(emailModalOpen || helpOpen || feedbackOpen) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => {
              setEmailModalOpen(false);
              setHelpOpen(false);
              setFeedbackOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  {emailModalOpen
                    ? 'Manage Receipt Forwarding Email'
                    : helpOpen
                      ? 'Receipt Capture Help'
                      : 'Receipts Feedback'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEmailModalOpen(false);
                    setHelpOpen(false);
                    setFeedbackOpen(false);
                  }}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {emailModalOpen && (
                <div className="space-y-2">
                  <label className="block text-[12px] font-medium text-neutral-700">
                    Forwarding inbox address
                  </label>
                  <input
                    type="email"
                    value={emailDraft}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
              )}

              {helpOpen && (
                <p className="text-[13px] text-neutral-600">
                  Drop PDF, PNG, JPEG, or HEIC receipts directly into the upload zone or email them to your forwarding inbox. Review extracted details to post expenses directly to your books.
                </p>
              )}

              {feedbackOpen && (
                <textarea
                  rows={3}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share feedback on receipt extraction and categorization..."
                  className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-[13px]"
                />
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (emailModalOpen) {
                      saveReceiptForwardingEmail(emailDraft);
                    } else if (feedbackOpen) {
                      setFeedbackText('');
                      showToast('Feedback submitted');
                    }
                    setEmailModalOpen(false);
                    setHelpOpen(false);
                    setFeedbackOpen(false);
                  }}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  {emailModalOpen ? 'Save address' : helpOpen ? 'Got it' : 'Submit'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
