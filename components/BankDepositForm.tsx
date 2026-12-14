'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock,
  MessageSquare,
  HelpCircle,
  X,
  ChevronDown,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Paperclip,
  Printer,
  Repeat,
  Check,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

interface DepositLine {
  id: string;
  receivedFrom: string;
  account: string;
  description: string;
  paymentMethod: string;
  refNo: string;
  amount: string;
}

interface AttachedFile {
  id: string;
  name: string;
  sizeLabel: string;
}

const DEPOSIT_ACCOUNTS = [
  { name: 'Cash', baseOffset: 0 },
  { name: 'Operating Checking', baseOffset: 0 },
  { name: 'Savings Reserve', baseOffset: 0 },
];

const RECEIVED_FROM_SUGGESTIONS = [
  'Walk Type customer 2026-12-13',
  'QA Gatepo',
  'Northwind Studio LLC',
  'Alder & Co. Retail',
  'Owner Contribution',
];

const ACCOUNT_SUGGESTIONS = [
  'Sales Revenue',
  'Customer Retainers',
  'Undeposited Funds',
  'Owner Equity',
  'Interest Earned',
];

const METHOD_SUGGESTIONS = ['Cash', 'Check', 'ACH', 'Wire Transfer', 'Card Settlement'];

const EXISTING_ATTACHMENTS: AttachedFile[] = [
  { id: 'ex-1', name: 'october-settlement-batch.pdf', sizeLabel: '412 KB' },
  { id: 'ex-2', name: 'drawer-close-reconciliation.csv', sizeLabel: '28 KB' },
];

function createBlankLine(seed: number): DepositLine {
  return {
    id: `dep-line-${seed}-${Math.random().toString(36).slice(2, 6)}`,
    receivedFrom: '',
    account: '',
    description: '',
    paymentMethod: '',
    refNo: '',
    amount: '',
  };
}

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function BankDepositForm() {
  const router = useRouter();
  const { metrics, recordBankDeposit, showToast } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [account, setAccount] = useState<string>('Cash');
  const [depositDate, setDepositDate] = useState<string>('2026-11-22');
  const [fundsExpanded, setFundsExpanded] = useState<boolean>(true);
  const [lines, setLines] = useState<DepositLine[]>(() => [
    createBlankLine(1),
    createBlankLine(2),
  ]);

  const [memo, setMemo] = useState<string>('');
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [showExisting, setShowExisting] = useState<boolean>(false);

  const [cashBackAccount, setCashBackAccount] = useState<string>('Cash');
  const [cashBackMemo, setCashBackMemo] = useState<string>('');
  const [cashBackAmount, setCashBackAmount] = useState<string>('');

  // Popovers & Modals
  const [helpOpen, setHelpOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [recurringOpen, setRecurringOpen] = useState(false);
  const [recurringCadence, setRecurringCadence] = useState('Monthly');
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  const currentAccountBalance = useMemo(() => {
    if (account === 'Cash') return metrics.cashAccountBalance;
    return metrics.bankBalance;
  }, [account, metrics.cashAccountBalance, metrics.bankBalance]);

  const otherFundsTotal = useMemo(() => {
    return lines.reduce((sum, line) => {
      const val = parseFloat(line.amount);
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [lines]);

  const numericCashBack = useMemo(() => {
    const val = parseFloat(cashBackAmount);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [cashBackAmount]);

  const totalDeposit = otherFundsTotal - numericCashBack;

  const updateLine = (id: string, patch: Partial<DepositLine>) => {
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const added: AttachedFile[] = Array.from(fileList).map((f) => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: f.name,
      sizeLabel: f.size > 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const resetForm = () => {
    setLines([createBlankLine(1), createBlankLine(2)]);
    setMemo('');
    setAttachments([]);
    setCashBackMemo('');
    setCashBackAmount('');
  };

  const handleSaveDeposit = (mode: 'new' | 'close') => {
    const populatedLines = lines.filter((l) => (parseFloat(l.amount) || 0) > 0);
    if (populatedLines.length === 0 || totalDeposit <= 0) {
      showToast('Enter at least one deposit line with an amount above $0.00');
      return;
    }

    recordBankDeposit({
      account,
      date: depositDate,
      memo: memo.trim(),
      otherFundsTotal,
      cashBackAmount: numericCashBack,
      total: totalDeposit,
      lineCount: populatedLines.length,
    });

    if (mode === 'close') {
      router.push('/');
    } else {
      resetForm();
    }
  };

  return (
    <div className="flex min-h-full flex-col justify-between">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 space-y-4">
        {/* Breadcrumb & Page Header */}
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
            <span className="font-medium text-neutral-900">Add bank deposit</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={resetForm}
                title="Reset deposit form"
                aria-label="Reset deposit form"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
              >
                <Clock className="h-4 w-4" />
              </button>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Bank Deposit
              </h1>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950 whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
                <span className="hidden sm:inline">Feedback</span>
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen((h) => !h)}
                title="Help"
                aria-label="Help"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => router.push('/')}
                title="Close and return to Dashboard"
                aria-label="Close and return to Dashboard"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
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
              <span className="font-semibold text-neutral-950">Bank Deposit Guide: </span>
              Record cash, checks, or merchant settlements deposited into your bank or cash
              account. Saving updates your Bank Balance, Deposited funnel, and Cash register on
              the Dashboard.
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

        {/* Main Deposit Paper Card */}
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
          {/* Top Form Section (Light Neutral Strip matching HTML) */}
          <div className="flex flex-col gap-5 border-b border-neutral-200 bg-neutral-50/80 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
              <div className="space-y-1.5">
                <label
                  htmlFor="dep-account"
                  className="block text-[12px] font-medium text-neutral-700"
                >
                  Account
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    id="dep-account"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    className="h-9 w-56 sm:w-64 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  >
                    {DEPOSIT_ACCOUNTS.map((acc) => (
                      <option key={acc.name} value={acc.name}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[12.5px] text-neutral-600 tabular-nums whitespace-nowrap">
                    Balance {formatMoney(currentAccountBalance)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="dep-date"
                  className="block text-[12px] font-medium text-neutral-700"
                >
                  Date
                </label>
                <input
                  id="dep-date"
                  type="date"
                  value={depositDate}
                  onChange={(e) => setDepositDate(e.target.value)}
                  className="h-9 w-44 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Right Amount Readout */}
            <div className="flex flex-row items-baseline justify-between border-t border-neutral-200/80 pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0 lg:text-right shrink-0">
              <span className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                Amount
              </span>
              <span className="text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                {formatMoney(totalDeposit)}
              </span>
            </div>
          </div>

          {/* Main Body */}
          <div className="p-5 sm:p-6 space-y-6">
            {/* Section Title (Collapsible) */}
            <div>
              <button
                type="button"
                onClick={() => setFundsExpanded((e) => !e)}
                className="mb-3 inline-flex items-center gap-2 text-[16px] font-semibold text-neutral-900 hover:text-neutral-700"
              >
                <ChevronDown
                  className={`h-4 w-4 text-neutral-500 transition-transform duration-150 ${
                    fundsExpanded ? 'rotate-0' : '-rotate-90'
                  }`}
                />
                <span>Add funds to this deposit</span>
              </button>

              {fundsExpanded && (
                <>
                  <div className="overflow-x-auto rounded-lg border border-neutral-200">
                    <table className="w-full min-w-[820px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                          <th className="w-12 px-2 py-2.5 text-center" aria-label="Reorder" />
                          <th className="w-10 px-2 py-2.5 text-center">#</th>
                          <th className="w-[18%] px-3 py-2.5">Received From</th>
                          <th className="w-[17%] px-3 py-2.5">Account</th>
                          <th className="w-[23%] px-3 py-2.5">Description</th>
                          <th className="w-[14%] px-3 py-2.5">Payment Method</th>
                          <th className="w-[11%] px-3 py-2.5">Ref No.</th>
                          <th className="w-[12%] px-3 py-2.5 text-right">Amount</th>
                          <th className="w-10 px-2 py-2.5" aria-label="Delete" />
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
                                list="deposit-received-from"
                                value={line.receivedFrom}
                                onChange={(e) =>
                                  updateLine(line.id, { receivedFrom: e.target.value })
                                }
                                placeholder="Customer or source"
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                list="deposit-accounts-list"
                                value={line.account}
                                onChange={(e) =>
                                  updateLine(line.id, { account: e.target.value })
                                }
                                placeholder="Select account"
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
                                placeholder="Memo or batch note"
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                list="deposit-methods-list"
                                value={line.paymentMethod}
                                onChange={(e) =>
                                  updateLine(line.id, { paymentMethod: e.target.value })
                                }
                                placeholder="Method"
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                value={line.refNo}
                                onChange={(e) =>
                                  updateLine(line.id, { refNo: e.target.value })
                                }
                                placeholder="Ref #"
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-[13px] text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={line.amount}
                                onChange={(e) =>
                                  updateLine(line.id, { amount: e.target.value })
                                }
                                placeholder="0.00"
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-right text-[13px] font-medium text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                              />
                            </td>
                            <td className="px-2 py-1 text-center">
                              <button
                                type="button"
                                onClick={() => removeLine(line.id)}
                                aria-label={`Remove line ${idx + 1}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <datalist id="deposit-received-from">
                      {RECEIVED_FROM_SUGGESTIONS.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                    <datalist id="deposit-accounts-list">
                      {ACCOUNT_SUGGESTIONS.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                    <datalist id="deposit-methods-list">
                      {METHOD_SUGGESTIONS.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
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
                </>
              )}
            </div>

            {/* Bottom Two-Column Layout */}
            <div className="flex flex-col gap-8 border-t border-neutral-100 pt-6 lg:flex-row lg:items-start lg:justify-between">
              {/* Left Column: Memo & Attachments */}
              <div className="w-full max-w-lg space-y-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="dep-memo"
                    className="block text-[12px] font-medium text-neutral-700"
                  >
                    Memo
                  </label>
                  <textarea
                    id="dep-memo"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="Add internal deposit notes or settlement reference..."
                    className="min-h-[110px] w-full resize-y rounded-lg border border-neutral-200 bg-white p-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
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
                            <span className="text-neutral-500 tabular-nums">
                              {file.sizeLabel}
                            </span>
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

                  <button
                    type="button"
                    onClick={() => setShowExisting((s) => !s)}
                    className="text-[12.5px] font-medium text-blue-700 hover:underline"
                  >
                    {showExisting ? 'Hide existing' : 'Show existing'}
                  </button>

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

              {/* Right Column: Totals & Cash Back */}
              <div className="w-full lg:w-[440px] space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3 text-[13px]">
                  <span className="text-neutral-600">Other funds total</span>
                  <span className="font-medium text-neutral-950 tabular-nums">
                    {formatMoney(otherFundsTotal)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="dep-cb-account"
                      className="block text-[12px] font-medium text-neutral-700"
                    >
                      Cash back goes to
                    </label>
                    <select
                      id="dep-cb-account"
                      value={cashBackAccount}
                      onChange={(e) => setCashBackAccount(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Petty Cash">Petty Cash</option>
                      <option value="Operating Checking">Operating Checking</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="dep-cb-memo"
                      className="block text-[12px] font-medium text-neutral-700"
                    >
                      Cash back memo
                    </label>
                    <input
                      id="dep-cb-memo"
                      type="text"
                      value={cashBackMemo}
                      onChange={(e) => setCashBackMemo(e.target.value)}
                      placeholder="Optional"
                      className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="dep-cb-amount"
                      className="block text-[12px] font-medium text-neutral-700"
                    >
                      Cash back amount
                    </label>
                    <input
                      id="dep-cb-amount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={cashBackAmount}
                      onChange={(e) => setCashBackAmount(e.target.value)}
                      placeholder="0.00"
                      className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-right text-[12.5px] text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-neutral-200 pt-3 text-[15px] font-semibold text-neutral-950">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMoney(totalDeposit)}</span>
                </div>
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

      {/* Sticky Bottom Action Bar */}
      <footer className="sticky bottom-0 z-20 border-t border-neutral-200 bg-white/95 backdrop-blur-xs px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
          >
            Cancel
          </button>

          <div className="flex items-center gap-4 text-[13px] font-medium text-neutral-700">
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-neutral-950 hover:underline whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 text-neutral-500" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => setRecurringOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-neutral-950 hover:underline whitespace-nowrap"
            >
              <Repeat className="h-3.5 w-3.5 text-neutral-500" />
              <span>Make recurring</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-neutral-950 hover:underline whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
              <span>Customize</span>
            </button>
          </div>

          <div className="relative inline-flex rounded-lg bg-emerald-800 text-white shadow-xs">
            <button
              type="button"
              onClick={() => handleSaveDeposit('new')}
              className="inline-flex h-9 items-center rounded-l-lg px-4 text-[13px] font-medium transition-colors hover:bg-emerald-900 whitespace-nowrap"
            >
              Save and new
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
                      handleSaveDeposit('new');
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                  >
                    <span>Save and new</span>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveMenuOpen(false);
                      handleSaveDeposit('close');
                    }}
                    className="flex w-full items-center rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                  >
                    Save and close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Print Deposit Slip Modal */}
      <AnimatePresence>
        {printOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPrintOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-xl rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Deposit Summary
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950">
                    Bank Deposit — {account}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintOpen(false)}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="my-5 space-y-4 text-[13px]">
                <div className="flex justify-between text-xs text-neutral-600 tabular-nums">
                  <span>Date: {depositDate}</span>
                  <span>Account: {account}</span>
                </div>

                <div className="rounded-lg border border-neutral-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 text-neutral-500">
                      <tr>
                        <th className="px-3 py-2">Received From</th>
                        <th className="px-3 py-2">Method</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {lines.map((l) => (
                        <tr key={l.id}>
                          <td className="px-3 py-2 font-medium text-neutral-900">
                            {l.receivedFrom || l.description || 'Deposit line'}
                          </td>
                          <td className="px-3 py-2 text-neutral-600">{l.paymentMethod || '—'}</td>
                          <td className="px-3 py-2 text-right font-medium tabular-nums">
                            {formatMoney(parseFloat(l.amount) || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <div className="w-56 space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between text-neutral-600">
                      <span>Other funds total</span>
                      <span>{formatMoney(otherFundsTotal)}</span>
                    </div>
                    {numericCashBack > 0 && (
                      <div className="flex justify-between text-neutral-600">
                        <span>Cash back ({cashBackAccount})</span>
                        <span>-{formatMoney(numericCashBack)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-neutral-200 pt-1.5 text-sm font-semibold text-neutral-950">
                      <span>Total Deposit</span>
                      <span>{formatMoney(totalDeposit)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4">
                <button
                  type="button"
                  onClick={() => setPrintOpen(false)}
                  className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-neutral-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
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
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Schedule recurring deposit
                </h3>
                <button
                  type="button"
                  onClick={() => setRecurringOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="py-4 space-y-3 text-[13px]">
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
                    <option value="Bi-weekly">Bi-weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>
                <p className="text-xs text-neutral-500">
                  Creates a {recurringCadence.toLowerCase()} template for {account} starting{' '}
                  {depositDate}.
                </p>
              </div>
              <div className="flex justify-end gap-2">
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
                    setRecurringOpen(false);
                    showToast(`${recurringCadence} recurring deposit scheduled`);
                  }}
                  className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                >
                  Save schedule
                </button>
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
                    Ledger Privacy &amp; Retention
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[12.5px] leading-relaxed text-neutral-600">
                Deposit entries, cash-back allocations, and supporting attachments remain scoped to
                your active Unsaid workspace ledger and are retained for audit reconciliation.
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
                <h3 className="text-[15px] font-semibold text-neutral-950">Send feedback</h3>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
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
                  placeholder="Share suggestions for the Bank Deposit workflow..."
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
        docType="Bank Deposit"
        docNumber={account}
        recipientName={account}
        docDate={depositDate}
        lines={lines.map((l) => ({
          title: l.receivedFrom || l.account || 'Deposit line',
          description: l.description,
          qty: 1,
          rate: Number(l.amount) || 0,
          amount: Number(l.amount) || 0,
        }))}
        subtotal={otherFundsTotal}
        total={totalDeposit}
      />
    </div>
  );
}
