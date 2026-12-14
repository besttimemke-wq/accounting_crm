'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock,
  MessageSquare,
  Settings,
  HelpCircle,
  Plus,
  X,
  ChevronUp,
  ChevronDown,
  FileText,
  ClipboardList,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Printer,
  Trash2,
  Paperclip,
  Repeat,
  Check,
  ShieldCheck,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

interface ExpenseLine {
  id: string;
  category: string;
  description: string;
  amount: string;
}

interface AttachedFile {
  id: string;
  name: string;
  sizeLabel: string;
}

const PAYEES = [
  'Apex Fulfillment Co.',
  'Metro Packaging Supply',
  'CloudHost Infrastructure',
  'City Municipal Utilities',
  'Atlas Courier & Freight',
];

const PAYMENT_ACCOUNTS = ['Cash', 'Operating Checking', 'Corporate Card'];
const PAYMENT_METHODS = ['Cash', 'Debit Card', 'Credit Card', 'Check', 'ACH Transfer'];

const EXPENSE_CATEGORIES = [
  'Cost of goods sold',
  'Office Supplies',
  'Software & Hosting',
  'Shipping & Fulfillment',
  'Advertising & Marketing',
  'Utilities',
  'Travel & Meals',
];

const EXISTING_ATTACHMENTS: AttachedFile[] = [
  { id: 'exp-att-1', name: 'packaging-vendor-receipt.pdf', sizeLabel: '184 KB' },
  { id: 'exp-att-2', name: 'courier-settlement-nov.pdf', sizeLabel: '310 KB' },
];

function createBlankLine(seed: number): ExpenseLine {
  return {
    id: `exp-line-${seed}-${Math.random().toString(36).slice(2, 6)}`,
    category: '',
    description: '',
    amount: '',
  };
}

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function ExpenseForm() {
  const router = useRouter();
  const { metrics, recordExpense, recordRecurringTemplate, showToast } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [payee, setPayee] = useState<string>('');
  const [paymentAccount, setPaymentAccount] = useState<string>('Cash');
  const [paymentDate, setPaymentDate] = useState<string>('2026-11-22');
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [refNo, setRefNo] = useState<string>('');
  const [headerExpanded, setHeaderExpanded] = useState<boolean>(true);

  const [lines, setLines] = useState<ExpenseLine[]>(() => [
    createBlankLine(1),
    createBlankLine(2),
  ]);

  const [memo, setMemo] = useState<string>('');
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [showExisting, setShowExisting] = useState<boolean>(false);

  // Utility Modals & Validation
  const [validationError, setValidationError] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showRefField, setShowRefField] = useState(true);
  const [showMemoField, setShowMemoField] = useState(true);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [recurringOpen, setRecurringOpen] = useState(false);
  const [recurringCadence, setRecurringCadence] = useState('Monthly');
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [printLinePreview, setPrintLinePreview] = useState<ExpenseLine | null>(null);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  const currentAccountBalance = useMemo(() => {
    if (paymentAccount === 'Cash') return metrics.cashAccountBalance;
    return metrics.bankBalance;
  }, [paymentAccount, metrics.cashAccountBalance, metrics.bankBalance]);

  const totalAmount = useMemo(() => {
    return lines.reduce((sum, line) => {
      const val = parseFloat(line.amount);
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [lines]);

  const updateLine = (id: string, patch: Partial<ExpenseLine>) => {
    setValidationError(null);
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const moveLine = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= lines.length) return;
    setLines((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeLine = (id: string) => {
    setLines((prev) => {
      if (prev.length <= 1) return [createBlankLine(1)];
      return prev.filter((l) => l.id !== id);
    });
  };

  const duplicateLastPopulatedOrAdd = () => {
    setValidationError(null);
    const last = lines[lines.length - 1];
    if (last && (last.category || last.description || last.amount)) {
      setLines((prev) => [
        ...prev,
        {
          id: `exp-line-${Date.now()}`,
          category: last.category,
          description: last.description,
          amount: last.amount,
        },
      ]);
      showToast('Duplicated expense line');
    } else {
      setLines((prev) => [...prev, createBlankLine(prev.length + 1)]);
    }
  };

  const applySampleTemplate = () => {
    setValidationError(null);
    setPayee((prev) => prev || PAYEES[1]);
    setPaymentMethod((prev) => prev || 'Debit Card');
    setLines([
      {
        id: `exp-tpl-${Date.now()}`,
        category: 'Cost of goods sold',
        description: 'Fulfillment & shipping supplies',
        amount: '25.00',
      },
    ]);
    showToast('Applied standard expense template');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const added: AttachedFile[] = Array.from(fileList).map((f) => ({
      id: `exp-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: f.name,
      sizeLabel:
        f.size > 1024 * 1024
          ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const resetForm = () => {
    setPayee('');
    setPaymentMethod('');
    setRefNo('');
    setLines([createBlankLine(1), createBlankLine(2)]);
    setMemo('');
    setAttachments([]);
    setValidationError(null);
  };

  const handleSaveExpense = (mode: 'stay' | 'close' | 'new') => {
    if (totalAmount <= 0) {
      setValidationError(
        'Enter at least one expense category line with an amount greater than $0.00 before saving.'
      );
      return;
    }

    const firstPopulated = lines.find((l) => (parseFloat(l.amount) || 0) > 0);

    recordExpense({
      payee: payee || 'Vendor',
      paymentAccount,
      paymentDate,
      paymentMethod: paymentMethod || 'Cash',
      refNo: refNo.trim(),
      memo: memo.trim(),
      total: totalAmount,
      primaryCategory: firstPopulated?.category || 'Cost of goods sold',
    });

    if (mode === 'close') {
      router.push('/');
    } else if (mode === 'new') {
      resetForm();
    } else {
      resetForm();
    }
  };

  return (
    <div className="flex min-h-full flex-col justify-between">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 space-y-4">
        {/* Breadcrumb & Header */}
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
            <button
              type="button"
              onClick={() => router.push('/')}
              className="text-neutral-500 hover:text-neutral-900 hover:underline"
            >
              Dashboard
            </button>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">Record expense</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={resetForm}
                title="Reset expense form"
                aria-label="Reset expense form"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
              >
                <Clock className="h-4 w-4" />
              </button>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Expense
              </h1>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
                <span className="hidden sm:inline">Give feedback</span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="Expense settings"
                aria-label="Expense settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen((h) => !h)}
                title="Help"
                aria-label="Help"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [...prev, createBlankLine(prev.length + 1)])
                }
                title="Quick add expense line"
                aria-label="Quick add expense line"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-blue-700 transition-colors hover:bg-blue-100"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => router.push('/')}
                title="Close and return to Dashboard"
                aria-label="Close and return to Dashboard"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Help Guide */}
        {helpOpen && (
          <div className="flex items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[12.5px] text-neutral-700">
            <div>
              <span className="font-semibold text-neutral-950">Expense Entry Guide: </span>
              Record cash, card, or bank expenses against a payee and category. Saving updates your
              Expenses total, Profit &amp; Loss net figure, and Cash/Bank register balances on the
              Dashboard.
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="text-neutral-400 hover:text-neutral-700"
              aria-label="Dismiss help"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Validation Alert */}
        {validationError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[12.5px] font-medium text-red-800"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-red-500 hover:text-red-800"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main Expense Paper Container */}
        <div className="overflow-visible rounded-xl border border-neutral-200 bg-white">
          {/* Top Form Section */}
          <div className="relative rounded-t-xl border-b border-neutral-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-4">
                {/* Row 1 */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="exp-payee"
                      className="block text-[12px] font-medium text-neutral-700"
                    >
                      Payee
                    </label>
                    <select
                      id="exp-payee"
                      value={payee}
                      onChange={(e) => setPayee(e.target.value)}
                      className="h-9 w-full sm:w-72 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                    >
                      <option value="">Who did you pay?</option>
                      {PAYEES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="exp-account"
                      className="block text-[12px] font-medium text-neutral-700"
                    >
                      Payment account
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        id="exp-account"
                        value={paymentAccount}
                        onChange={(e) => setPaymentAccount(e.target.value)}
                        className="h-9 w-56 sm:w-64 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      >
                        {PAYMENT_ACCOUNTS.map((acc) => (
                          <option key={acc} value={acc}>
                            {acc}
                          </option>
                        ))}
                      </select>
                      <span className="text-[12.5px] text-neutral-600 tabular-nums whitespace-nowrap">
                        Balance {formatMoney(currentAccountBalance)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row 2 (Collapsible via center ^ toggle) */}
                {headerExpanded && (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="exp-date"
                        className="block text-[12px] font-medium text-neutral-700"
                      >
                        Payment Date
                      </label>
                      <input
                        id="exp-date"
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="h-9 w-40 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="exp-method"
                        className="block text-[12px] font-medium text-neutral-700"
                      >
                        Payment Method
                      </label>
                      <select
                        id="exp-method"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="h-9 w-44 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      >
                        <option value="">Select method</option>
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    {showRefField && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="exp-ref"
                          className="block text-[12px] font-medium text-neutral-700"
                        >
                          Ref no.
                        </label>
                        <input
                          id="exp-ref"
                          type="text"
                          value={refNo}
                          onChange={(e) => setRefNo(e.target.value)}
                          placeholder="Optional"
                          className="h-9 w-40 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Side Amount */}
              <div className="flex flex-row items-baseline justify-between border-t border-neutral-200/80 pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0 lg:text-right shrink-0">
                <span className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  Amount
                </span>
                <span className="text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                  {formatMoney(totalAmount)}
                </span>
              </div>
            </div>

            {/* Expand / Collapse Header Toggle */}
            <button
              type="button"
              onClick={() => setHeaderExpanded((e) => !e)}
              aria-label={headerExpanded ? 'Collapse header fields' : 'Expand header fields'}
              className="absolute -bottom-3 left-1/2 z-10 inline-flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded border border-neutral-300 bg-white text-neutral-500 shadow-2xs transition-colors hover:bg-neutral-50 hover:text-neutral-900"
            >
              {headerExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Main Body */}
          <div className="p-5 sm:p-6 pt-7 space-y-6">
            {/* Table Toolbar */}
            <div>
              <div className="mb-2.5 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={duplicateLastPopulatedOrAdd}
                  title="Duplicate last line"
                  aria-label="Duplicate last line"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-neutral-500 hover:border-neutral-200 hover:bg-neutral-50 hover:text-neutral-900"
                >
                  <FileText className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={applySampleTemplate}
                  title="Apply expense template"
                  aria-label="Apply expense template"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-neutral-500 hover:border-neutral-200 hover:bg-neutral-50 hover:text-neutral-900"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  title="Table settings"
                  aria-label="Table settings"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-neutral-500 hover:border-neutral-200 hover:bg-neutral-50 hover:text-neutral-900"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Line Items Table */}
              <div
                className={`overflow-x-auto rounded-lg border ${
                  validationError ? 'border-red-300' : 'border-neutral-200'
                }`}
              >
                <table className="w-full min-w-[660px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      <th className="w-12 px-2 py-2.5 text-center" aria-label="Reorder" />
                      <th className="w-10 px-2 py-2.5 text-center">#</th>
                      <th className="w-[34%] px-3 py-2.5">Category</th>
                      <th className="w-[38%] px-3 py-2.5">Description</th>
                      <th className="w-[15%] px-3 py-2.5 text-right">Amount</th>
                      <th className="w-20 px-2 py-2.5 text-right" aria-label="Row actions" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-[13px]">
                    {lines.map((line, idx) => (
                      <tr key={line.id} className="group hover:bg-neutral-50/50">
                        <td className="px-1 py-1 text-center">
                          <div className="flex items-center justify-center gap-0.5 text-neutral-300 group-hover:text-neutral-500">
                            <GripVertical className="h-3.5 w-3.5" />
                            <div className="flex flex-col">
                              <button
                                type="button"
                                onClick={() => moveLine(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Move line up"
                                className="hover:text-neutral-900 disabled:opacity-25"
                              >
                                <ArrowUp className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveLine(idx, 1)}
                                disabled={idx === lines.length - 1}
                                aria-label="Move line down"
                                className="hover:text-neutral-900 disabled:opacity-25"
                              >
                                <ArrowDown className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-1 text-center text-[12px] text-neutral-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            list="expense-categories-list"
                            value={line.category}
                            onChange={(e) => updateLine(line.id, { category: e.target.value })}
                            placeholder="Select or enter category"
                            className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={line.description}
                            onChange={(e) =>
                              updateLine(line.id, { description: e.target.value })
                            }
                            placeholder="Description"
                            className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.amount}
                            onChange={(e) => updateLine(line.id, { amount: e.target.value })}
                            placeholder="0.00"
                            className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-right text-[13px] font-medium text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-1 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setPrintLinePreview(line)}
                              aria-label={`Preview line ${idx + 1}`}
                              title="Print / preview expense line"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLine(line.id)}
                              aria-label={`Remove line ${idx + 1}`}
                              title="Delete line"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <datalist id="expense-categories-list">
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              {/* Table Actions Row */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLines((prev) => [...prev, createBlankLine(prev.length + 1)])
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50"
                  >
                    <Plus className="h-3.5 w-3.5 text-neutral-500" />
                    <span>Add lines</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLines([createBlankLine(1)])}
                    className="inline-flex h-8 items-center rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                  >
                    Clear all lines
                  </button>
                </div>

                <div className="flex items-center gap-6 text-[14px] font-semibold text-neutral-950">
                  <span>Total</span>
                  <span className="min-w-[90px] text-right tabular-nums">
                    {formatMoney(totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Layout: Memo Left, Attachments Right */}
            <div className="flex flex-col gap-8 border-t border-neutral-100 pt-6 lg:flex-row lg:items-start lg:justify-between">
              {showMemoField ? (
                <div className="w-full max-w-lg space-y-1.5">
                  <label
                    htmlFor="exp-memo"
                    className="block text-[12px] font-medium text-neutral-700"
                  >
                    Memo
                  </label>
                  <textarea
                    id="exp-memo"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="Add receipt notes or vendor details..."
                    className="min-h-[120px] w-full resize-y rounded-lg border border-neutral-200 bg-white p-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                  />
                </div>
              ) : (
                <div />
              )}

              <div className="w-full lg:w-[400px] space-y-2">
                <span className="block text-[12px] font-medium text-neutral-700">
                  Attachments
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      fileInputRef.current?.click();
                    }
                  }}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-6 text-center transition-colors hover:border-neutral-400 hover:bg-neutral-50/50"
                >
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700 hover:underline">
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>Add attachment</span>
                  </span>
                  <span className="mt-1 text-[11.5px] text-neutral-500">
                    Max file size: 20 MB
                  </span>
                </div>

                {attachments.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {attachments.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[12px]"
                      >
                        <span className="truncate font-medium text-neutral-800">
                          {file.name}
                        </span>
                        <div className="ml-2 flex items-center gap-2 shrink-0">
                          <span className="text-neutral-500 tabular-nums">{file.sizeLabel}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachments((prev) => prev.filter((a) => a.id !== file.id))
                            }
                            aria-label={`Remove ${file.name}`}
                            className="text-neutral-400 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowExisting((s) => !s)}
                    className="text-[12.5px] font-medium text-blue-700 hover:underline"
                  >
                    {showExisting ? 'Hide existing' : 'Show existing'}
                  </button>
                </div>

                {showExisting && (
                  <div className="space-y-1.5 rounded-lg border border-neutral-200 bg-neutral-50/60 p-3">
                    {EXISTING_ATTACHMENTS.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between text-[12px]"
                      >
                        <span className="text-neutral-800">{ex.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!attachments.some((a) => a.id === ex.id)) {
                              setAttachments((prev) => [...prev, ex]);
                            }
                          }}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          Attach
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                className="text-[12.5px] font-medium text-blue-700 hover:underline"
              >
                Privacy
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar */}
      <footer className="sticky bottom-0 z-20 border-t border-neutral-200 bg-white/95 backdrop-blur-xs px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-5 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
          >
            Cancel
          </button>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setRecurringOpen(true)}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-800 hover:underline whitespace-nowrap"
            >
              <Repeat className="h-3.5 w-3.5 text-neutral-500" />
              <span>Make recurring</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-800 hover:underline whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
              <span>Customize</span>
            </button>
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSaveExpense('stay')}
              className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap"
            >
              Save
            </button>

            <div className="relative inline-flex rounded-lg bg-emerald-800 text-white shadow-xs">
              <button
                type="button"
                onClick={() => handleSaveExpense('close')}
                className="inline-flex h-9 items-center rounded-l-lg px-4 text-[13px] font-medium transition-colors hover:bg-emerald-900 whitespace-nowrap"
              >
                Save and close
              </button>
              <button
                type="button"
                onClick={() => setSaveMenuOpen((o) => !o)}
                aria-label="More save options"
                className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 px-2 transition-colors hover:bg-emerald-900"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {saveMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setSaveMenuOpen(false)}
                  />
                  <div className="absolute bottom-11 right-0 z-30 w-44 rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setSaveMenuOpen(false);
                        handleSaveExpense('close');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                    >
                      <span>Save and close</span>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSaveMenuOpen(false);
                        handleSaveExpense('new');
                      }}
                      className="flex w-full items-center rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                    >
                      Save and new
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Expense Line Print Preview Modal */}
      <AnimatePresence>
        {printLinePreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPrintLinePreview(null)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                <h3 className="text-base font-semibold text-neutral-950">Expense Voucher</h3>
                <button
                  type="button"
                  onClick={() => setPrintLinePreview(null)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="my-4 space-y-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Payee</span>
                  <span className="font-medium text-neutral-900">{payee || 'Vendor'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Account</span>
                  <span className="font-medium text-neutral-900">{paymentAccount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Category</span>
                  <span className="font-medium text-neutral-900">
                    {printLinePreview.category || 'Uncategorized'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Description</span>
                  <span className="font-medium text-neutral-900">
                    {printLinePreview.description || '—'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold text-neutral-950">
                  <span>Amount</span>
                  <span className="tabular-nums">
                    {formatMoney(parseFloat(printLinePreview.amount) || 0)}
                  </span>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPrintLinePreview(null)}
                  className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-[12.5px] font-medium text-neutral-700"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {settingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSettingsOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Expense form settings
                </h3>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2.5 py-4 text-[13px]">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showRefField}
                    onChange={(e) => setShowRefField(e.target.checked)}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                  <span>Show Ref no. field</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showMemoField}
                    onChange={(e) => setShowMemoField(e.target.checked)}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                  <span>Show Memo field</span>
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[13px] font-medium text-white"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Make Recurring Modal */}
      <AnimatePresence>
        {recurringOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRecurringOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Schedule recurring expense
                </h3>
                <button
                  type="button"
                  onClick={() => setRecurringOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3 py-4 text-[13px]">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                    Frequency
                  </label>
                  <select
                    value={recurringCadence}
                    onChange={(e) => setRecurringCadence(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px]"
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Annually">Annually</option>
                  </select>
                </div>
                <p className="text-xs text-neutral-500">
                  Creates a {recurringCadence.toLowerCase()} expense template for{' '}
                  {payee || 'selected vendor'} starting {paymentDate}.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRecurringOpen(false);
                    router.push('/recurring-payment');
                  }}
                  className="text-[12.5px] font-medium text-blue-700 hover:underline"
                >
                  Open Recurring Payment
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRecurringOpen(false)}
                    className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-[12.5px] font-medium text-neutral-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mappedInterval =
                        recurringCadence === 'Weekly'
                          ? 'Weekly'
                          : recurringCadence === 'Annually'
                            ? 'Yearly'
                            : 'Monthly';
                      recordRecurringTemplate({
                        kind: 'payment',
                        templateName: `${payee || 'Vendor'} ${recurringCadence} Expense`,
                        type: 'Scheduled',
                        createDaysInAdvance: '0',
                        customerId: '',
                        customerName: payee || 'Vendor',
                        email: '',
                        cc: '',
                        bcc: '',
                        autoSendEmails: false,
                        autoCharge: false,
                        printLater: false,
                        interval: mappedInterval,
                        frequencyUnit: 'day',
                        ordinalDay: '1st',
                        everyCount: recurringCadence === 'Quarterly' ? '3' : '1',
                        startDate: paymentDate,
                        endType: 'None',
                        billingAddress: '',
                        paymentMethod: paymentMethod || 'Cash',
                        referenceNo: refNo.trim(),
                        depositTo: paymentAccount,
                        memo: memo.trim(),
                        total: totalAmount,
                      });
                      setRecurringOpen(false);
                      showToast(`${recurringCadence} recurring expense scheduled`);
                    }}
                    className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                  >
                    Save schedule
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
                    Expense Privacy &amp; Retention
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
                Expense records, payment account deductions, and uploaded receipts are stored in
                your workspace ledger for audit and P&amp;L reporting.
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

      {/* Feedback Modal */}
      <AnimatePresence>
        {feedbackOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFeedbackOpen(false)}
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
                <h3 className="text-[15px] font-semibold text-neutral-950">Give feedback</h3>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedbackText('');
                  setFeedbackOpen(false);
                  showToast('Feedback submitted');
                }}
                className="space-y-3"
              >
                <textarea
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share suggestions for the Expense workflow..."
                  className="h-24 w-full resize-none rounded-lg border border-neutral-200 p-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackOpen(false)}
                    className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-[12.5px] font-medium text-neutral-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                  >
                    Submit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CustomizeLayoutModal
        open={layoutCustomizeOpen}
        onClose={() => setLayoutCustomizeOpen(false)}
        docType="Expense"
        docNumber={refNo || 'EXP'}
        recipientName={payee || 'Payee'}
        docDate={paymentDate}
        lines={lines.map((l) => ({
          title: l.category || 'Expense',
          description: l.description,
          qty: 1,
          rate: Number(l.amount) || 0,
          amount: Number(l.amount) || 0,
        }))}
        subtotal={totalAmount}
        total={totalAmount}
      />
    </div>
  );
}
