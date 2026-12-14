'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  GripVertical,
  HelpCircle,
  MessageSquare,
  Paperclip,
  Plus,
  Repeat,
  Settings,
  Shield,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';
import { useWorkspace } from '@/components/WorkspaceContext';

interface EditableJournalLine {
  id: string;
  account: string;
  debit: string;
  credit: string;
  description: string;
  name: string;
}

const DEFAULT_ACCOUNTS = [
  'Checking',
  'Savings',
  'Accounts Receivable (A/R)',
  'Inventory Asset',
  'Undeposited Funds',
  'Accounts Payable (A/P)',
  'Opening Balance Equity',
  'Retained Earnings',
  'Services',
  'Sales of Product Income',
  'Cost of Goods Sold',
  'Inventory Shrinkage',
  'Advertising & Marketing',
  'Office Supplies',
  'Payroll Expenses',
  'Rent & Lease',
  'Utilities',
];

let lineSeq = 1000;

function createBlankLines(count = 8): EditableJournalLine[] {
  return Array.from({ length: count }, () => {
    lineSeq += 1;
    return {
      id: `je-row-${lineSeq}`,
      account: '',
      debit: '',
      credit: '',
      description: '',
      name: '',
    };
  });
}

export default function JournalEntryWorkflow() {
  const router = useRouter();
  const {
    customers,
    vendors,
    employees,
    journalEntries,
    saveJournalEntry,
    recordRecurringTemplate,
    showToast,
  } = useWorkspace();

  const [journalDate, setJournalDate] = useState('12/13/2026');
  const [journalNo, setJournalNo] = useState(() => String(journalEntries.length + 1));
  const [lines, setLines] = useState<EditableJournalLine[]>(() => createBlankLines(8));
  const [memo, setMemo] = useState('');
  const [attachments, setAttachments] = useState<{ id: string; name: string; sizeLabel: string }[]>([]);
  const [showExistingModal, setShowExistingModal] = useState(false);

  // Recurring mode
  const [isRecurring, setIsRecurring] = useState(false);
  const [templateName, setTemplateName] = useState('Monthly Adjusting Entry');
  const [recurringType, setRecurringType] = useState<'Scheduled' | 'Reminder' | 'Unscheduled'>('Scheduled');
  const [recurringInterval, setRecurringInterval] = useState<'Monthly' | 'Weekly' | 'Yearly' | 'Daily'>('Monthly');
  const [recurringStartDate, setRecurringStartDate] = useState('12/13/2026');

  // Column & Popover state
  const [colPopoverOpen, setColPopoverOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    description: true,
    name: true,
  });

  // Save menu, Customize, Feedback, Help, Privacy modals
  const [saveDropdownOpen, setSaveDropdownOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [validationError, setValidationError] = useState('');

  const entityNames = useMemo(() => {
    const list: { label: string; group: string }[] = [];
    for (const c of customers) list.push({ label: c.displayName, group: 'Customer' });
    for (const v of vendors) list.push({ label: v.displayName, group: 'Vendor' });
    for (const e of employees) list.push({ label: e.displayName, group: 'Employee' });
    return list;
  }, [customers, vendors, employees]);

  const totals = useMemo(() => {
    let debits = 0;
    let credits = 0;
    for (const l of lines) {
      debits += Number(l.debit) || 0;
      credits += Number(l.credit) || 0;
    }
    const diff = Number((debits - credits).toFixed(2));
    return { debits, credits, diff, balanced: Math.abs(diff) < 0.005 };
  }, [lines]);

  const updateLine = (
    id: string,
    patch: Partial<EditableJournalLine>
  ) => {
    setValidationError('');
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleDuplicateLine = (idx: number) => {
    const src = lines[idx];
    lineSeq += 1;
    const copy: EditableJournalLine = { ...src, id: `je-row-${lineSeq}` };
    setLines((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
  };

  const handleDeleteLine = (id: string) => {
    setLines((prev) => {
      if (prev.length <= 1) return createBlankLines(1);
      return prev.filter((l) => l.id !== id);
    });
  };

  const handleMoveLine = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= lines.length) return;
    setLines((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added = Array.from(files).map((f, idx) => ({
      id: `att-${Date.now()}-${idx}`,
      name: f.name,
      sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleSave = (mode: 'stay' | 'new' | 'close') => {
    const populated = lines.filter(
      (l) => l.account.trim() && ((Number(l.debit) || 0) > 0 || (Number(l.credit) || 0) > 0)
    );
    if (populated.length === 0) {
      setValidationError('Enter at least one line with an account and a debit or credit amount.');
      return;
    }
    if (!totals.balanced) {
      setValidationError(
        `Debits ($${totals.debits.toFixed(2)}) and Credits ($${totals.credits.toFixed(2)}) must balance before saving.`
      );
      return;
    }

    if (isRecurring) {
      recordRecurringTemplate({
        kind: 'journal-entry',
        templateName: templateName.trim() || `Journal Entry #${journalNo}`,
        type: recurringType,
        createDaysInAdvance: '0',
        customerId: '',
        customerName: populated[0]?.name || 'General Ledger',
        email: '',
        cc: '',
        bcc: '',
        autoSendEmails: false,
        printLater: false,
        interval: recurringInterval,
        frequencyUnit: '1',
        ordinalDay: '1st',
        everyCount: '1',
        startDate: recurringStartDate,
        endType: 'None',
        billingAddress: '',
        paymentMethod: '',
        referenceNo: journalNo,
        depositTo: populated[0]?.account || '',
        memo,
        total: totals.debits,
      });
    } else {
      saveJournalEntry({
        journalNo: journalNo.trim() || '1',
        journalDate,
        memo: memo.trim(),
        lines: populated.map((l) => ({
          id: l.id,
          account: l.account.trim(),
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          description: l.description.trim(),
          name: l.name.trim(),
        })),
        totalDebits: totals.debits,
        totalCredits: totals.credits,
        attachmentsCount: attachments.length,
      });
    }

    if (mode === 'close') {
      router.push('/');
      return;
    }
    if (mode === 'new') {
      setJournalNo((n) => String((Number(n) || 1) + 1));
      setLines(createBlankLines(8));
      setMemo('');
      setAttachments([]);
      setValidationError('');
    }
  };

  const previewLines = useMemo(() => {
    const active = lines.filter(
      (l) => l.account.trim() || Number(l.debit) > 0 || Number(l.credit) > 0
    );
    if (active.length === 0) {
      return [
        {
          date: journalDate,
          activity: 'General Journal',
          description: 'Balanced debit / credit adjustment',
          qty: 1,
          rate: 0,
          amount: 0,
        },
      ];
    }
    return active.map((l) => {
      const amt = (Number(l.debit) || 0) - (Number(l.credit) || 0);
      return {
        date: journalDate,
        activity: l.account || 'Account',
        description: l.description || (amt >= 0 ? 'Debit' : 'Credit'),
        qty: 1,
        rate: Math.abs(amt),
        amount: Math.abs(amt),
      };
    });
  }, [lines, journalDate]);

  return (
    <div className="flex min-h-[calc(100vh-112px)] flex-col bg-white text-neutral-900">
      {/* Main Content */}
      <div className="flex-1 overflow-y-auto bg-white px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-[1440px] space-y-6">
          {/* Unified Breadcrumb & Aligned Header */}
          <div className="space-y-3 border-b border-neutral-200 pb-5">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px]">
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
                onClick={() => router.push('/accounting')}
                className="text-neutral-500 hover:text-neutral-900 hover:underline"
              >
                Accounting
              </button>
              <span className="text-neutral-400">/</span>
              <span className="font-medium text-neutral-900">
                {isRecurring ? 'Recurring Journal Entry' : `Journal Entry #${journalNo}`}
              </span>
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                  {isRecurring ? 'Recurring Journal Entry' : `Journal Entry #${journalNo}`}
                </h1>
                <p className="mt-0.5 text-[13px] text-neutral-500">
                  Record balanced double-entry ledger adjustments and post directly to accounts.
                </p>
              </div>

              <div className="flex items-center gap-2 text-neutral-600">
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
                  <span>Feedback</span>
                </button>
                <button
                  type="button"
                  onClick={() => setColPopoverOpen((o) => !o)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
                  aria-label="Column settings"
                  title="Column settings"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
                  aria-label="Help"
                  title="Help"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
                  aria-label="Close journal entry"
                  title="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Pure-white Recurring Schedule Header when Make recurring is active */}
          {isRecurring && (
            <div className="rounded-lg border border-neutral-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-neutral-950">
                  <Repeat className="h-4 w-4 text-emerald-700" />
                  <span>Recurring Journal Entry Schedule</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRecurring(false)}
                  className="text-[12.5px] font-medium text-[#0056b3] hover:underline"
                >
                  Exit recurring mode
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">
                    Template name
                  </label>
                  <input
                    type="text"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">Type</label>
                  <select
                    value={recurringType}
                    onChange={(e) =>
                      setRecurringType(
                        e.target.value as 'Scheduled' | 'Reminder' | 'Unscheduled'
                      )
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Reminder">Reminder</option>
                    <option value="Unscheduled">Unscheduled</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">
                    Interval
                  </label>
                  <select
                    value={recurringInterval}
                    onChange={(e) =>
                      setRecurringInterval(
                        e.target.value as 'Monthly' | 'Weekly' | 'Yearly' | 'Daily'
                      )
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Daily">Daily</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">
                    Start date
                  </label>
                  <input
                    type="text"
                    value={recurringStartDate}
                    onChange={(e) => setRecurringStartDate(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Aligned Header Fields Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-600">
                Journal date
              </label>
              <input
                type="text"
                value={journalDate}
                onChange={(e) => setJournalDate(e.target.value)}
                className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-600">
                Journal no.
              </label>
              <input
                type="text"
                value={journalNo}
                onChange={(e) => setJournalNo(e.target.value)}
                className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-start lg:justify-end gap-6 rounded-lg border border-neutral-200 bg-white px-4 py-2">
              <div>
                <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                  Total Debits
                </div>
                <div className="text-[15px] font-semibold text-neutral-950 tabular-nums">
                  ${totals.debits.toFixed(2)}
                </div>
              </div>
              <div className="h-7 w-px bg-neutral-200" />
              <div>
                <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                  Total Credits
                </div>
                <div className="text-[15px] font-semibold text-neutral-950 tabular-nums">
                  ${totals.credits.toFixed(2)}
                </div>
              </div>
              <div className="h-7 w-px bg-neutral-200" />
              <div>
                <div className="text-[11px] uppercase tracking-wide text-neutral-500">
                  Difference
                </div>
                <div
                  className={`text-[15px] font-semibold tabular-nums ${
                    totals.balanced ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  ${Math.abs(totals.diff).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {validationError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
              {validationError}
            </div>
          )}

          {/* Table Container */}
          <div className="relative rounded-md border border-neutral-200 bg-white">
            {/* Table Toolbar */}
            <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-2">
              <div className="text-[12px]">
                {totals.debits > 0 || totals.credits > 0 ? (
                  totals.balanced ? (
                    <span className="font-medium text-emerald-700">
                      Balanced (${totals.debits.toFixed(2)})
                    </span>
                  ) : (
                    <span className="font-medium text-amber-700">
                      Out of balance by ${Math.abs(totals.diff).toFixed(2)}
                    </span>
                  )
                ) : (
                  <span className="text-neutral-500">
                    Enter debits and credits that equal in total
                  </span>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setColPopoverOpen((o) => !o)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                  aria-label="Configure table columns"
                >
                  <Settings className="h-4 w-4" />
                </button>
                {colPopoverOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setColPopoverOpen(false)}
                    />
                    <div className="absolute right-0 top-8 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-2 shadow-lg">
                      <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase text-neutral-400">
                        Visible columns
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[12.5px] hover:bg-neutral-50">
                        <input
                          type="checkbox"
                          checked={visibleCols.description}
                          onChange={() =>
                            setVisibleCols((p) => ({
                              ...p,
                              description: !p.description,
                            }))
                          }
                          className="h-3.5 w-3.5 accent-emerald-800"
                        />
                        <span>Description</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[12.5px] hover:bg-neutral-50">
                        <input
                          type="checkbox"
                          checked={visibleCols.name}
                          onChange={() =>
                            setVisibleCols((p) => ({ ...p, name: !p.name }))
                          }
                          className="h-3.5 w-3.5 accent-emerald-800"
                        />
                        <span>Name</span>
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    <th className="w-12 px-2 py-3 text-center" />
                    <th className="w-10 px-2 py-3 text-center">#</th>
                    <th className="min-w-[210px] px-3 py-3">Account</th>
                    <th className="w-36 px-3 py-3 text-right">Debits</th>
                    <th className="w-36 px-3 py-3 text-right">Credits</th>
                    {visibleCols.description && (
                      <th className="min-w-[200px] px-3 py-3">Description</th>
                    )}
                    {visibleCols.name && (
                      <th className="min-w-[180px] px-3 py-3">Name</th>
                    )}
                    <th className="w-20 px-3 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[13px]">
                  {lines.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-neutral-50/50">
                      <td className="px-2 py-2 text-center">
                        <div className="inline-flex items-center gap-0.5 text-neutral-400">
                          <GripVertical className="h-3.5 w-3.5" />
                          <div className="flex flex-col">
                            <button
                              type="button"
                              onClick={() => handleMoveLine(idx, -1)}
                              disabled={idx === 0}
                              className="hover:text-neutral-800 disabled:opacity-30"
                              aria-label={`Move line ${idx + 1} up`}
                            >
                              <ArrowUp className="h-2.5 w-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveLine(idx, 1)}
                              disabled={idx === lines.length - 1}
                              className="hover:text-neutral-800 disabled:opacity-30"
                              aria-label={`Move line ${idx + 1} down`}
                            >
                              <ArrowDown className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center text-[12px] text-neutral-500">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`Account line ${idx + 1}`}
                          value={row.account}
                          onChange={(e) =>
                            updateLine(row.id, { account: e.target.value })
                          }
                          className="h-8 w-full rounded border border-transparent bg-white px-1.5 text-[13px] text-neutral-900 hover:border-neutral-200 focus:border-emerald-700 focus:outline-none"
                        >
                          <option value="">Select account...</option>
                          {DEFAULT_ACCOUNTS.map((acc) => (
                            <option key={acc} value={acc}>
                              {acc}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder=""
                          aria-label={`Debit line ${idx + 1}`}
                          value={row.debit}
                          onChange={(e) =>
                            updateLine(row.id, {
                              debit: e.target.value,
                              credit: e.target.value ? '' : row.credit,
                            })
                          }
                          className="h-8 w-full rounded border border-transparent bg-white px-2 text-right text-[13px] tabular-nums hover:border-neutral-200 focus:border-emerald-700 focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder=""
                          aria-label={`Credit line ${idx + 1}`}
                          value={row.credit}
                          onChange={(e) =>
                            updateLine(row.id, {
                              credit: e.target.value,
                              debit: e.target.value ? '' : row.debit,
                            })
                          }
                          className="h-8 w-full rounded border border-transparent bg-white px-2 text-right text-[13px] tabular-nums hover:border-neutral-200 focus:border-emerald-700 focus:outline-none"
                        />
                      </td>
                      {visibleCols.description && (
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label={`Description line ${idx + 1}`}
                            value={row.description}
                            onChange={(e) =>
                              updateLine(row.id, { description: e.target.value })
                            }
                            className="h-8 w-full rounded border border-transparent bg-white px-2 text-[13px] hover:border-neutral-200 focus:border-emerald-700 focus:outline-none"
                          />
                        </td>
                      )}
                      {visibleCols.name && (
                        <td className="px-3 py-2">
                          <select
                            aria-label={`Name line ${idx + 1}`}
                            value={row.name}
                            onChange={(e) =>
                              updateLine(row.id, { name: e.target.value })
                            }
                            className="h-8 w-full rounded border border-transparent bg-white px-1.5 text-[13px] text-neutral-900 hover:border-neutral-200 focus:border-emerald-700 focus:outline-none"
                          >
                            <option value="">Select name...</option>
                            {entityNames.map((entity, eIdx) => (
                              <option
                                key={`${entity.group}-${entity.label}-${eIdx}`}
                                value={entity.label}
                              >
                                {entity.label} ({entity.group})
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center gap-2 text-neutral-500">
                          <button
                            type="button"
                            onClick={() => handleDuplicateLine(idx)}
                            className="rounded p-1 hover:bg-neutral-100 hover:text-neutral-900"
                            title="Duplicate line"
                            aria-label={`Duplicate line ${idx + 1}`}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLine(row.id)}
                            className="rounded p-1 hover:bg-neutral-100 hover:text-red-600"
                            title="Delete line"
                            aria-label={`Delete line ${idx + 1}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* Total Row */}
                  <tr className="border-t border-neutral-200 bg-white font-semibold">
                    <td colSpan={3} className="px-6 py-3 text-right text-[13px]">
                      Total
                    </td>
                    <td className="px-3 py-3 text-right text-[13px] tabular-nums">
                      ${totals.debits.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right text-[13px] tabular-nums">
                      ${totals.credits.toFixed(2)}
                    </td>
                    <td
                      colSpan={
                        1 +
                        (visibleCols.description ? 1 : 0) +
                        (visibleCols.name ? 1 : 0)
                      }
                    />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Table Footer Actions */}
            <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-4 py-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setLines((prev) => [...prev, ...createBlankLines(2)])}
                  className="inline-flex h-8 items-center gap-1 rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add lines</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLines(createBlankLines(8));
                    setValidationError('');
                  }}
                  className="inline-flex h-8 items-center rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Clear all lines
                </button>
              </div>
              <span className="text-[12px] text-neutral-500">
                {journalEntries.length} saved journal{' '}
                {journalEntries.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
          </div>

          {/* Bottom Memo & Attachments */}
          <div className="grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-600">
                Memo
              </label>
              <textarea
                rows={4}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="Notes explaining this adjusting or manual journal entry..."
                className="w-full rounded border border-neutral-300 bg-white p-3 text-[13px] focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-600">
                Attachments
              </label>
              <div className="flex min-h-[104px] flex-col items-center justify-center gap-1.5 rounded border border-dashed border-neutral-300 bg-white p-5 text-center">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[#0056b3] hover:underline">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Add attachment</span>
                  <input
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-neutral-500">Max file size: 20 MB</span>
                <button
                  type="button"
                  onClick={() => setShowExistingModal(true)}
                  className="text-[12px] font-medium text-[#0056b3] hover:underline"
                >
                  Show existing
                  {attachments.length > 0 ? ` (${attachments.length})` : ''}
                </button>
              </div>
            </div>
          </div>

          {/* Privacy Link */}
          <div className="py-4 text-center">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="text-[12px] font-medium text-[#0056b3] hover:underline"
            >
              Privacy
            </button>
          </div>
        </div>
      </div>

      {/* Sticky White Bottom Footer Rail */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-6 py-3 sm:px-8">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="text-[13px] font-medium text-[#0056b3] hover:underline"
          >
            Cancel
          </button>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setIsRecurring((r) => !r)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-700 hover:text-neutral-950"
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>{isRecurring ? 'Standard entry' : 'Make recurring'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-700 hover:text-neutral-950"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Customize</span>
          </button>
        </div>

        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleSave('stay')}
            className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
          >
            Save
          </button>
          <div className="inline-flex">
            <button
              type="button"
              onClick={() => handleSave('new')}
              className="h-9 rounded-l bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
            >
              {isRecurring ? 'Save template' : 'Save and new'}
            </button>
            <button
              type="button"
              onClick={() => setSaveDropdownOpen((o) => !o)}
              aria-label="More save options"
              className="h-9 rounded-r border-l border-emerald-700 bg-emerald-800 px-2.5 text-white hover:bg-emerald-900"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          {saveDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setSaveDropdownOpen(false)}
              />
              <div className="absolute bottom-11 right-0 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setSaveDropdownOpen(false);
                    handleSave('new');
                  }}
                  className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                >
                  Save and new
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSaveDropdownOpen(false);
                    handleSave('close');
                  }}
                  className="block w-full px-4 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                >
                  Save and close
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Customize Layout Modal */}
      <CustomizeLayoutModal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        docType="Journal Entry"
        docNumber={journalNo}
        recipientName={lines.find((l) => l.name)?.name || 'General Ledger'}
        docDate={journalDate}
        lines={previewLines}
        subtotal={totals.debits}
        total={totals.debits}
      />

      {/* Existing Attachments Modal */}
      <AnimatePresence>
        {showExistingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowExistingModal(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Attached Documents</h3>
                <button
                  type="button"
                  onClick={() => setShowExistingModal(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {attachments.length === 0 ? (
                <p className="py-4 text-[13px] text-neutral-500">
                  No files attached to this journal entry yet.
                </p>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between py-2.5 text-[13px]"
                    >
                      <div>
                        <div className="font-medium text-neutral-900">{att.name}</div>
                        <div className="text-[11.5px] text-neutral-500">
                          {att.sizeLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((p) => p.filter((x) => x.id !== att.id))
                        }
                        className="rounded p-1 text-neutral-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowExistingModal(false)}
                  className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white"
                >
                  Done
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
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Journal Entry Feedback</h3>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedbackOpen(false);
                  setFeedbackText('');
                  showToast('Thank you for your feedback');
                }}
                className="space-y-3"
              >
                <textarea
                  rows={3}
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share suggestions for Journal Entries..."
                  className="w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackOpen(false)}
                    className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white"
                  >
                    Submit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {helpOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHelpOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Journal Entry Help</h3>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="list-disc space-y-2 pl-4 text-[13px] text-neutral-600">
                <li>
                  Ensure <strong>Total Debits</strong> equal <strong>Total Credits</strong>{' '}
                  for balanced double-entry bookkeeping.
                </li>
                <li>
                  Use <strong>Make recurring</strong> to schedule repeating monthly or
                  weekly adjusting entries.
                </li>
                <li>
                  Use <strong>Customize</strong> in the bottom bar to configure printable
                  journal voucher layouts.
                </li>
              </ul>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white"
                >
                  Got it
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
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-[16px] font-semibold">Privacy &amp; Audit Policy</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] text-neutral-600">
                Journal entries and attached supporting documentation are stored in your
                local workspace ledger for audit traceability and never shared externally.
              </p>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(false)}
                  className="h-9 rounded bg-emerald-800 px-4 text-[13px] font-medium text-white"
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
