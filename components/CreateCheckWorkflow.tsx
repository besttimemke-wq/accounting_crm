'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  GripVertical,
  HelpCircle,
  MessageSquare,
  Paperclip,
  Plus,
  Printer,
  Settings,
  Sparkles,
  Trash2,
  TriangleAlert,
  X,
  Copy,
  Ban,
  BookOpen,
  History,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace, type CheckRecord } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

export type CheckViewMode = 'check' | 'recurring' | 'print' | 'order' | 'more';

interface CheckDraftLine {
  id: string;
  category: string;
  description: string;
  className: string;
  amount: string;
}

const EXPENSE_CATEGORIES = [
  'Advertising & marketing',
  'Amortization expense',
  'Bad debt expense',
  'Building & land rent',
  'Commissions & fees',
  'Contract labor',
  'Cost of Goods Sold',
  'Office supplies & software',
  'Utilities & telecom',
];

const INITIAL_PAYEES: { name: string; type: string; address: string }[] = [
  {
    name: 'Microsoft',
    type: 'Vendor',
    address: 'One Microsoft Way\nRedmond, WA 98052',
  },
  {
    name: 'Sample Customer',
    type: 'Customer',
    address: '100 Main Street\nSan Francisco, CA 94105',
  },
  {
    name: 'Sunny Brannon',
    type: 'Employee',
    address: '412 Oak Avenue\nOakland, CA 94612',
  },
];

let checkLineCounter = 0;
function nextCheckLineId(prefix = 'chk-line'): string {
  checkLineCounter += 1;
  return `${prefix}-${checkLineCounter}`;
}

function createEmptyLines(): CheckDraftLine[] {
  return [
    {
      id: nextCheckLineId('chk-line-1'),
      category: '',
      description: '',
      className: '',
      amount: '',
    },
    {
      id: nextCheckLineId('chk-line-2'),
      category: '',
      description: '',
      className: '',
      amount: '',
    },
  ];
}

function formatMoney(value: number): string {
  const abs = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return value < 0 ? `-$${abs}` : `$${abs}`;
}

export default function CreateCheckWorkflow({
  initialView = 'check',
}: {
  initialView?: CheckViewMode;
}) {
  const router = useRouter();
  const {
    metrics,
    customers,
    checks,
    recordCheck,
    markChecksPrinted,
    voidCheck,
    recordRecurringTemplate,
    showToast,
  } = useWorkspace();

  const [view, setView] = useState<CheckViewMode>(initialView);
  const [payees, setPayees] = useState(INITIAL_PAYEES);

  // Check form state
  const [editingCheckId, setEditingCheckId] = useState<string | null>(null);
  const [payeeName, setPayeeName] = useState('');
  const [payeeType, setPayeeType] = useState('Vendor');
  const [payeeDropdownOpen, setPayeeDropdownOpen] = useState(false);
  const [bankAccount, setBankAccount] = useState<'Cash' | 'Operating Checking'>('Cash');
  const [mailingAddress, setMailingAddress] = useState('');
  const [paymentDate, setPaymentDate] = useState('12/13/2026');
  const [checkNo, setCheckNo] = useState(() => String(Math.max(2, checks.length + 2)));
  const [printLater, setPrintLater] = useState(false);
  const [lines, setLines] = useState<CheckDraftLine[]>(createEmptyLines);
  const [memo, setMemo] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [showExistingAttachments, setShowExistingAttachments] = useState(false);

  // Table column visibility popover
  const [columnsPopoverOpen, setColumnsPopoverOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    category: true,
    description: true,
    amount: true,
    class: false,
  });

  // Save menu dropdown
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);

  // Recurring Check extra schedule settings
  const [templateName, setTemplateName] = useState('Monthly Vendor Check');
  const [scheduleType, setScheduleType] = useState<'Scheduled' | 'Reminder'>('Scheduled');
  const [interval, setInterval] = useState<'Monthly' | 'Weekly' | 'Yearly'>('Monthly');
  const [startDate, setStartDate] = useState('01/01/2027');

  // Print Checks selection
  const [selectedPrintIds, setSelectedPrintIds] = useState<string[]>(() =>
    checks.filter((c) => c.printLater || c.status === 'Saved').map((c) => c.id)
  );

  // Order Checks state
  const [checkStyle, setCheckStyle] = useState('Laser Voucher Checks (Top Check)');
  const [orderQuantity, setOrderQuantity] = useState('250');
  const [startingOrderNo, setStartingOrderNo] = useState('1001');

  // More Options sub-panel state
  const [moreTab, setMoreTab] = useState<'actions' | 'journal' | 'history'>('actions');

  // Modals (Add payee, Feedback, Help)
  const [addPayeeModalOpen, setAddPayeeModalOpen] = useState(false);
  const [newPayeeName, setNewPayeeName] = useState('');
  const [newPayeeType, setNewPayeeType] = useState('Vendor');
  const [newPayeeAddress, setNewPayeeAddress] = useState('');
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const combinedPayees = useMemo(() => {
    const base = [...payees];
    customers.forEach((c) => {
      if (!base.some((b) => b.name.toLowerCase() === c.displayName.toLowerCase())) {
        const addr = [
          c.billingStreet1,
          [c.billingCity, c.billingState, c.billingZip].filter(Boolean).join(' '),
        ]
          .filter(Boolean)
          .join('\n');
        base.push({
          name: c.displayName,
          type: 'Customer',
          address: addr,
        });
      }
    });
    return base;
  }, [payees, customers]);

  const filteredPayees = useMemo(() => {
    const q = payeeName.trim().toLowerCase();
    if (!q) return combinedPayees;
    return combinedPayees.filter((p) => p.name.toLowerCase().includes(q));
  }, [combinedPayees, payeeName]);

  const accountBalance =
    bankAccount === 'Cash' ? metrics.cashAccountBalance : metrics.bankBalance;

  const totalAmount = useMemo(() => {
    return lines.reduce((sum, l) => {
      const parsed = parseFloat(l.amount.replace(/[^0-9.-]/g, ''));
      return sum + (Number.isFinite(parsed) && parsed > 0 ? parsed : 0);
    }, 0);
  }, [lines]);

  const hasValidLineItem = useMemo(() => {
    return lines.some((l) => {
      const parsed = parseFloat(l.amount.replace(/[^0-9.-]/g, ''));
      return Number.isFinite(parsed) && parsed > 0;
    });
  }, [lines]);

  const handleSelectPayee = (item: { name: string; type: string; address: string }) => {
    setPayeeName(item.name);
    setPayeeType(item.type);
    if (item.address) setMailingAddress(item.address);
    setPayeeDropdownOpen(false);
  };

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: nextCheckLineId(),
        category: '',
        description: '',
        className: '',
        amount: '',
      },
    ]);
  };

  const handleClearLines = () => {
    setLines([
      {
        id: nextCheckLineId('chk-line-empty'),
        category: '',
        description: '',
        className: '',
        amount: '',
      },
    ]);
  };

  const handleDuplicateLine = (index: number) => {
    const target = lines[index];
    if (!target) return;
    const copy: CheckDraftLine = {
      ...target,
      id: nextCheckLineId('chk-line-dup'),
    };
    setLines((prev) => [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)]);
  };

  const handleDeleteLine = (id: string) => {
    setLines((prev) => (prev.length <= 1 ? createEmptyLines().slice(0, 1) : prev.filter((l) => l.id !== id)));
  };

  const handleUpdateLine = (id: string, patch: Partial<CheckDraftLine>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleSaveCheck = (mode: 'save' | 'close' | 'new'): CheckRecord | null => {
    if (!hasValidLineItem) {
      showToast('Please enter at least one line item with an amount');
      return null;
    }

    const parsedLines = lines
      .map((l) => {
        const amt = parseFloat(l.amount.replace(/[^0-9.-]/g, '')) || 0;
        return {
          id: l.id,
          category: l.category || 'Operating expense',
          description: l.description,
          amount: amt,
          className: l.className,
        };
      })
      .filter((l) => l.amount > 0);

    const saved = recordCheck({
      checkNo: checkNo || '2',
      payee: payeeName.trim() || 'Payee',
      payeeType,
      bankAccount,
      mailingAddress,
      paymentDate,
      printLater,
      memo,
      amount: totalAmount,
      lines: parsedLines,
      status: 'Saved',
    });

    setEditingCheckId(saved.id);
    if (printLater) {
      setSelectedPrintIds((prev) => Array.from(new Set([saved.id, ...prev])));
    }

    if (mode === 'close') {
      router.push('/');
    } else if (mode === 'new') {
      const nextNum = String((parseInt(checkNo, 10) || 2) + 1);
      setEditingCheckId(null);
      setPayeeName('');
      setMailingAddress('');
      setCheckNo(nextNum);
      setMemo('');
      setAttachments([]);
      setLines(createEmptyLines());
    }
    return saved;
  };

  const handleSaveRecurringTemplate = () => {
    if (!templateName.trim()) {
      showToast('Please provide a template name');
      return;
    }
    recordRecurringTemplate({
      kind: 'payment',
      templateName: templateName.trim(),
      type: scheduleType,
      createDaysInAdvance: '0',
      customerId: '',
      customerName: payeeName.trim() || 'Microsoft',
      email: '',
      cc: '',
      bcc: '',
      autoSendEmails: false,
      printLater,
      interval,
      frequencyUnit: 'day',
      ordinalDay: '1st',
      everyCount: '1',
      startDate,
      endType: 'None',
      billingAddress: mailingAddress,
      paymentMethod: `Check (${bankAccount})`,
      referenceNo: checkNo,
      depositTo: bankAccount,
      memo,
      total: totalAmount,
    });
    setView('check');
  };

  const handleAddNewPayee = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPayeeName.trim();
    if (!trimmed) return;
    const created = {
      name: trimmed,
      type: newPayeeType,
      address: newPayeeAddress,
    };
    setPayees((prev) => [created, ...prev]);
    setPayeeName(created.name);
    setPayeeType(created.type);
    if (created.address) setMailingAddress(created.address);
    setNewPayeeName('');
    setNewPayeeAddress('');
    setAddPayeeModalOpen(false);
    showToast(`Added ${created.name}`);
  };

  const printableChecks = useMemo(() => {
    return checks.filter((c) => c.status !== 'Voided');
  }, [checks]);

  const handlePrintSelected = () => {
    let idsToMark = [...selectedPrintIds];
    if (idsToMark.length === 0 && hasValidLineItem) {
      const created = handleSaveCheck('save');
      if (created) idsToMark = [created.id];
    }
    if (idsToMark.length > 0) {
      markChecksPrinted(idsToMark);
    } else {
      showToast('Sending check preview to print queue');
    }
    if (typeof window !== 'undefined') {
      window.print();
    }
    setView('check');
  };

  const handleOrderChecks = (e: React.FormEvent) => {
    e.preventDefault();
    showToast(
      `Ordered ${orderQuantity} ${checkStyle} starting #${startingOrderNo} for ${bankAccount}`
    );
    setView('check');
  };

  const loadSavedCheck = (rec: CheckRecord) => {
    setEditingCheckId(rec.id);
    setCheckNo(rec.checkNo);
    setPayeeName(rec.payee);
    setPayeeType(rec.payeeType);
    setBankAccount(rec.bankAccount === 'Operating Checking' ? 'Operating Checking' : 'Cash');
    setMailingAddress(rec.mailingAddress);
    setPaymentDate(rec.paymentDate);
    setPrintLater(rec.printLater);
    setMemo(rec.memo);
    setLines(
      rec.lines.length > 0
        ? rec.lines.map((l) => ({
            id: l.id,
            category: l.category,
            description: l.description,
            className: l.className || '',
            amount: l.amount.toFixed(2),
          }))
        : createEmptyLines()
    );
    setView('check');
    showToast(`Loaded Check #${rec.checkNo}`);
  };

  const renderColumnsPopover = () =>
    columnsPopoverOpen && (
      <>
        <div
          className="fixed inset-0 z-20"
          onClick={() => setColumnsPopoverOpen(false)}
        />
        <div className="absolute right-4 top-11 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-2 shadow-lg">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 pb-2 text-[12px] font-semibold text-neutral-900">
            <span>Columns</span>
            <button
              type="button"
              onClick={() => setColumnsPopoverOpen(false)}
              className="text-neutral-500 hover:text-neutral-900"
              aria-label="Close columns menu"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {(
            [
              { key: 'category', label: 'CATEGORY' },
              { key: 'description', label: 'DESCRIPTION' },
              { key: 'amount', label: 'AMOUNT' },
              { key: 'class', label: 'CLASS' },
            ] as const
          ).map((col) => (
            <label
              key={col.key}
              className="flex cursor-pointer items-center gap-2.5 px-4 py-1.5 text-[12px] text-neutral-900 hover:bg-neutral-50"
            >
              <input
                type="checkbox"
                checked={visibleCols[col.key]}
                onChange={(e) =>
                  setVisibleCols((prev) => ({ ...prev, [col.key]: e.target.checked }))
                }
                className="h-3.5 w-3.5 accent-[#0d472b]"
              />
              <span>{col.label}</span>
            </label>
          ))}
        </div>
      </>
    );

  const renderLineItemsTable = () => (
    <div className="relative mb-6 rounded border border-neutral-200 bg-white">
      <div className="flex items-center justify-end gap-2 border-b border-neutral-200 bg-white px-4 py-2">
        <button
          type="button"
          onClick={() => setColumnsPopoverOpen((prev) => !prev)}
          className="inline-flex h-7 w-7 items-center justify-center rounded text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          title="Table columns"
          aria-label="Configure table columns"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>

      {renderColumnsPopover()}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-neutral-200 bg-white">
              <th className="w-7 px-2 py-2.5 text-[11px] font-medium text-neutral-500" />
              <th className="w-10 px-2 py-2.5 text-center text-[11px] font-medium text-neutral-500" />
              {visibleCols.category && (
                <th className="px-4 py-2.5 text-[11px] font-medium tracking-wide text-neutral-500">
                  CATEGORY
                </th>
              )}
              {visibleCols.description && (
                <th className="px-4 py-2.5 text-[11px] font-medium tracking-wide text-neutral-500">
                  DESCRIPTION
                </th>
              )}
              {visibleCols.class && (
                <th className="w-36 px-4 py-2.5 text-[11px] font-medium tracking-wide text-neutral-500">
                  CLASS
                </th>
              )}
              {visibleCols.amount && (
                <th className="w-36 px-4 py-2.5 text-right text-[11px] font-medium tracking-wide text-neutral-500">
                  AMOUNT
                </th>
              )}
              <th className="w-16 px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {lines.map((line, idx) => (
              <tr
                key={line.id}
                className="border-b border-neutral-100 bg-white hover:bg-neutral-50/40"
              >
                <td className="px-2 py-2 text-center text-neutral-400">
                  <GripVertical className="mx-auto h-3.5 w-3.5" />
                </td>
                <td className="px-2 py-2 text-center text-[12px] text-neutral-500 tabular-nums">
                  {idx + 1}
                </td>
                {visibleCols.category && (
                  <td className="px-4 py-1.5">
                    <select
                      value={line.category}
                      onChange={(e) =>
                        handleUpdateLine(line.id, { category: e.target.value })
                      }
                      aria-label={`Line ${idx + 1} category`}
                      className="w-full rounded border border-transparent bg-transparent py-1 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:bg-white focus:outline-none"
                    >
                      <option value="">Select category</option>
                      {EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </td>
                )}
                {visibleCols.description && (
                  <td className="px-4 py-1.5">
                    <input
                      type="text"
                      value={line.description}
                      onChange={(e) =>
                        handleUpdateLine(line.id, { description: e.target.value })
                      }
                      placeholder="Add description"
                      aria-label={`Line ${idx + 1} description`}
                      className="w-full bg-transparent py-1 text-[13px] text-neutral-900 placeholder:text-neutral-300 focus:shadow-[0_1px_0_#0d472b] focus:outline-none"
                    />
                  </td>
                )}
                {visibleCols.class && (
                  <td className="px-4 py-1.5">
                    <input
                      type="text"
                      value={line.className}
                      onChange={(e) =>
                        handleUpdateLine(line.id, { className: e.target.value })
                      }
                      placeholder="Class"
                      aria-label={`Line ${idx + 1} class`}
                      className="w-full bg-transparent py-1 text-[13px] text-neutral-900 placeholder:text-neutral-300 focus:shadow-[0_1px_0_#0d472b] focus:outline-none"
                    />
                  </td>
                )}
                {visibleCols.amount && (
                  <td className="px-4 py-1.5 text-right">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={line.amount}
                      onChange={(e) =>
                        handleUpdateLine(line.id, { amount: e.target.value })
                      }
                      placeholder="0.00"
                      aria-label={`Line ${idx + 1} amount`}
                      className="w-full bg-transparent py-1 text-right text-[13px] text-neutral-900 tabular-nums placeholder:text-neutral-300 focus:shadow-[0_1px_0_#0d472b] focus:outline-none"
                    />
                  </td>
                )}
                <td className="px-3 py-1.5">
                  <div className="flex items-center justify-end gap-2 text-neutral-500">
                    <button
                      type="button"
                      onClick={() => handleDuplicateLine(idx)}
                      title="Duplicate line"
                      aria-label="Duplicate line"
                      className="rounded p-1 hover:bg-neutral-100 hover:text-neutral-900"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLine(line.id)}
                      title="Delete line"
                      aria-label="Delete line"
                      className="rounded p-1 hover:bg-neutral-100 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAddLine}
            className="rounded-none border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium text-neutral-900 hover:border-neutral-500"
          >
            Add lines
          </button>
          <button
            type="button"
            onClick={handleClearLines}
            className="rounded-none border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium text-neutral-900 hover:border-neutral-500"
          >
            Clear all lines
          </button>
        </div>

        <div className="flex items-center gap-8 text-[13px] font-semibold text-neutral-900 tabular-nums">
          <span>Total</span>
          <span>{formatMoney(totalAmount)}</span>
        </div>
      </div>
    </div>
  );

  const renderMemoAndAttachments = (allowShowExisting = true) => (
    <div className="mb-6 grid grid-cols-1 gap-8 md:grid-cols-2 max-w-4xl">
      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-neutral-600">Memo</label>
        <textarea
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="Add notes or check memo..."
          className="min-h-[100px] w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-neutral-600">Attachments</label>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []).map((f) => f.name);
            if (files.length > 0) {
              setAttachments((prev) => [...prev, ...files]);
              showToast(`Attached ${files.length} file${files.length === 1 ? '' : 's'}`);
            }
          }}
        />
        <div className="flex min-h-[100px] flex-col items-center justify-center gap-1.5 rounded border border-dashed border-neutral-300 bg-white p-4 text-center">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0056b3] hover:underline"
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>Add attachment</span>
          </button>
          <span className="text-[11px] text-neutral-500">Max file size: 20 MB</span>
          {allowShowExisting && (
            <button
              type="button"
              onClick={() => setShowExistingAttachments((prev) => !prev)}
              className="text-[12px] font-medium text-[#0056b3] hover:underline"
            >
              {showExistingAttachments ? 'Hide existing' : 'Show existing'}
            </button>
          )}
          {attachments.length > 0 && (
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {attachments.map((file, i) => (
                <span
                  key={`${file}-${i}`}
                  className="inline-flex items-center gap-1 rounded-none border border-neutral-200 bg-white px-2 py-0.5 text-[11px] text-neutral-700"
                >
                  {file}
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((_, idx) => idx !== i))
                    }
                    className="text-neutral-400 hover:text-neutral-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          {showExistingAttachments && (
            <div className="mt-2 w-full border-t border-neutral-100 pt-2 text-left text-[11px] text-neutral-500">
              {checks.length > 0
                ? `${checks.length} recorded check record${checks.length === 1 ? '' : 's'} available in history.`
                : 'No existing check attachments stored.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderPayeeField = () => (
    <div className="relative flex w-full flex-col gap-1.5 sm:w-[300px]">
      <label className="text-[12px] font-medium text-neutral-600">Payee</label>
      <div className="relative flex">
        <input
          type="text"
          value={payeeName}
          onChange={(e) => {
            setPayeeName(e.target.value);
            setPayeeDropdownOpen(true);
          }}
          onFocus={() => setPayeeDropdownOpen(true)}
          placeholder="Who did you pay?"
          className="h-9 flex-1 rounded-l border border-r-0 border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-[#0d472b] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setPayeeDropdownOpen((o) => !o)}
          aria-label="Toggle payee list"
          className="inline-flex h-9 w-10 items-center justify-center rounded-none border border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {payeeDropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-20"
            onClick={() => setPayeeDropdownOpen(false)}
          />
          <div className="absolute left-0 top-[62px] z-30 flex max-h-64 w-full flex-col overflow-y-auto rounded border border-neutral-300 bg-white py-1 shadow-lg">
            <button
              type="button"
              onClick={() => {
                setPayeeDropdownOpen(false);
                setAddPayeeModalOpen(true);
              }}
              className="flex items-center gap-1.5 border-b border-neutral-200 px-3 py-2 text-left text-[13px] font-medium text-[#0056b3] hover:bg-neutral-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add new</span>
            </button>
            {filteredPayees.map((item) => (
              <button
                key={`${item.name}-${item.type}`}
                type="button"
                onClick={() => handleSelectPayee(item)}
                className={`flex items-center justify-between px-3 py-2 text-left text-[13px] hover:bg-neutral-50 ${
                  payeeName === item.name
                    ? 'bg-blue-50/70 font-medium text-[#0d472b]'
                    : 'text-neutral-900'
                }`}
              >
                <span>{item.name}</span>
                <span className="text-[11px] text-neutral-500">{item.type}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const renderTopNav = (title: string, onTitleClick?: () => void, showFullControls = true) => (
    <div className="border-b border-neutral-200 bg-white px-6 py-4 sm:px-8">
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-[12px]">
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
          onClick={() => router.push('/vendors')}
          className="text-neutral-500 hover:text-neutral-900 hover:underline"
        >
          Vendors &amp; Expenses
        </button>
        <span className="text-neutral-400">/</span>
        <span className="font-medium text-neutral-900">{title}</span>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onTitleClick}
          className={`text-left ${
            onTitleClick ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
          }`}
        >
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
            {title}
          </h1>
        </button>

        <div className="flex items-center gap-2 text-neutral-600">
          {showFullControls && (
            <>
              <button
                type="button"
                onClick={() => setFeedbackModalOpen(true)}
                className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-none border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
              >
                <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
                <span>Give feedback</span>
              </button>
              <button
                type="button"
                onClick={() => setColumnsPopoverOpen((o) => !o)}
                title="Check form columns"
                aria-label="Check form settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-neutral-200 bg-white hover:bg-neutral-50"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setHelpModalOpen(true)}
                title="Check writing guide"
                aria-label="Help"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-neutral-200 bg-white hover:bg-neutral-50"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView('more')}
                title="Check options & journal"
                aria-label="More options"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-neutral-200 bg-white text-[#0056b3] hover:bg-neutral-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              if (view !== 'check') {
                setView('check');
              } else {
                router.push('/');
              }
            }}
            title={view !== 'check' ? 'Back to check' : 'Return to dashboard'}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-neutral-200 bg-white hover:bg-neutral-50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-6.25rem)] w-full flex-col bg-white text-neutral-900">
      {/* 1. CHECK VIEW */}
      {view === 'check' && (
        <div className="flex flex-1 flex-col bg-white">
          {renderTopNav(`Check #${checkNo || '2'}`)}

          <div className="flex-1 bg-white px-6 py-6 sm:px-8">
            {!hasValidLineItem && (
              <div className="mb-6 flex items-center gap-3 rounded border border-red-200 bg-red-50/70 px-4 py-3 text-[13px] font-medium text-red-700">
                <TriangleAlert className="h-4 w-4 shrink-0" />
                <span>Please enter at least one line item.</span>
              </div>
            )}

            <div className="mb-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-start gap-4">
                {renderPayeeField()}

                <div className="flex w-full flex-col gap-1.5 sm:w-[300px]">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Bank Account
                  </label>
                  <select
                    value={bankAccount}
                    onChange={(e) =>
                      setBankAccount(
                        e.target.value === 'Operating Checking'
                          ? 'Operating Checking'
                          : 'Cash'
                      )
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Operating Checking">Operating Checking</option>
                  </select>
                  <div className="mt-0.5 flex items-center gap-1 text-[12px] text-neutral-500 tabular-nums">
                    <span>Balance</span>
                    <span>{formatMoney(accountBalance)}</span>
                  </div>
                </div>

                <div className="ml-auto flex flex-col items-end text-right">
                  <span className="mb-1 text-[11px] font-medium tracking-wider text-neutral-500">
                    AMOUNT
                  </span>
                  <span className="text-[28px] font-normal leading-none text-neutral-900 tabular-nums">
                    {formatMoney(totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-start gap-4">
                <div className="flex w-full flex-col gap-1.5 sm:w-[300px]">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Mailing address
                  </label>
                  <textarea
                    value={mailingAddress}
                    onChange={(e) => setMailingAddress(e.target.value)}
                    placeholder="Street, City, State, ZIP"
                    className="min-h-[100px] w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                  />
                </div>

                <div className="flex w-36 flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Payment date
                  </label>
                  <input
                    type="text"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-[#0d472b] focus:outline-none"
                  />
                </div>

                <div className="flex w-36 flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Check no.
                  </label>
                  <input
                    type="text"
                    value={checkNo}
                    onChange={(e) => setCheckNo(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-[#0d472b] focus:outline-none"
                  />
                  <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-neutral-700">
                    <input
                      type="checkbox"
                      checked={printLater}
                      onChange={(e) => setPrintLater(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#0d472b]"
                    />
                    <span>Print later</span>
                  </label>
                </div>
              </div>
            </div>

            {renderLineItemsTable()}
            {renderMemoAndAttachments(true)}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-6 py-3 sm:px-8">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="text-[13px] font-medium text-[#0056b3] hover:underline"
              >
                Cancel
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-[12.5px] font-medium text-neutral-600">
              <button
                type="button"
                onClick={() => setView('print')}
                className="hover:text-neutral-900"
              >
                Print check
              </button>
              <button
                type="button"
                onClick={() => setView('order')}
                className="hover:text-neutral-900"
              >
                Order checks
              </button>
              <button
                type="button"
                onClick={() => setView('recurring')}
                className="hover:text-neutral-900"
              >
                Make recurring
              </button>
              <button
                type="button"
                onClick={() => setLayoutCustomizeOpen(true)}
                className="inline-flex items-center gap-1.5 hover:text-neutral-900"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
                <span>Customize</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreTab('actions');
                  setView('more');
                }}
                className="hover:text-neutral-900"
              >
                More
              </button>
            </div>

            <div className="relative flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSaveCheck('save')}
                className="rounded border border-neutral-300 bg-white px-3.5 py-1.5 text-[13px] font-medium text-neutral-900 hover:border-neutral-500"
              >
                Save
              </button>

              <div className="relative inline-flex">
                <button
                  type="button"
                  onClick={() => handleSaveCheck('close')}
                  className="rounded-l border border-r-0 border-[#0d472b] bg-[#0d472b] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#082d1b]"
                >
                  Save and close
                </button>
                <button
                  type="button"
                  onClick={() => setSaveMenuOpen((o) => !o)}
                  aria-label="More save options"
                  className="rounded-r border border-[#0d472b] bg-[#0d472b] px-2.5 py-1.5 text-white hover:bg-[#082d1b]"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {saveMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setSaveMenuOpen(false)}
                    />
                    <div className="absolute bottom-10 right-0 z-30 w-44 rounded border border-neutral-200 bg-white py-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setSaveMenuOpen(false);
                          handleSaveCheck('close');
                        }}
                        className="flex w-full items-center px-3 py-2 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                      >
                        Save and close
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSaveMenuOpen(false);
                          handleSaveCheck('new');
                        }}
                        className="flex w-full items-center px-3 py-2 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                      >
                        Save and new
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* 2. RECURRING CHECK VIEW */}
      {view === 'recurring' && (
        <div className="flex flex-1 flex-col bg-white">
          {renderTopNav('Check', () => setView('check'))}

          <div className="border-b border-neutral-200 bg-white px-6 py-4 sm:px-8">
            <h2 className="text-[20px] font-normal text-neutral-900">Recurring Check</h2>
          </div>

          <div className="flex-1 bg-white px-6 py-6 sm:px-8">
            <div className="mb-6 grid grid-cols-1 gap-4 border-b border-neutral-100 pb-6 sm:grid-cols-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">
                  Template name
                </label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">Type</label>
                <select
                  value={scheduleType}
                  onChange={(e) =>
                    setScheduleType(e.target.value === 'Reminder' ? 'Reminder' : 'Scheduled')
                  }
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Reminder">Reminder</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">Interval</label>
                <select
                  value={interval}
                  onChange={(e) =>
                    setInterval(
                      e.target.value === 'Weekly'
                        ? 'Weekly'
                        : e.target.value === 'Yearly'
                        ? 'Yearly'
                        : 'Monthly'
                    )
                  }
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Yearly">Yearly</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">Start date</label>
                <input
                  type="text"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-[#0d472b] focus:outline-none"
                />
              </div>
            </div>

            <div className="mb-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-start gap-4">
                {renderPayeeField()}

                <div className="flex w-full flex-col gap-1.5 sm:w-[300px]">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Bank Account
                  </label>
                  <select
                    value={bankAccount}
                    onChange={(e) =>
                      setBankAccount(
                        e.target.value === 'Operating Checking'
                          ? 'Operating Checking'
                          : 'Cash'
                      )
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Operating Checking">Operating Checking</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-start gap-4">
                <div className="flex w-full flex-col gap-1.5 sm:w-[300px]">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Mailing address
                  </label>
                  <textarea
                    value={mailingAddress}
                    onChange={(e) => setMailingAddress(e.target.value)}
                    placeholder="Street, City, State, ZIP"
                    className="min-h-[100px] w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                  />
                </div>

                <div className="flex w-36 flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Check no.
                  </label>
                  <input
                    type="text"
                    value={checkNo}
                    onChange={(e) => setCheckNo(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-[#0d472b] focus:outline-none"
                  />
                  <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-neutral-700">
                    <input
                      type="checkbox"
                      checked={printLater}
                      onChange={(e) => setPrintLater(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#0d472b]"
                    />
                    <span>Print later</span>
                  </label>
                </div>
              </div>
            </div>

            {renderLineItemsTable()}
            {renderMemoAndAttachments(false)}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-6 py-3 sm:px-8">
            <button
              type="button"
              onClick={() => setView('check')}
              className="text-[13px] font-medium text-[#0056b3] hover:underline"
            >
              Cancel
            </button>

            <div className="flex flex-wrap items-center gap-5 text-[12.5px] font-medium text-neutral-600">
              <button
                type="button"
                onClick={() => setView('print')}
                className="hover:text-neutral-900"
              >
                Print check
              </button>
              <button
                type="button"
                onClick={() => setView('order')}
                className="hover:text-neutral-900"
              >
                Order checks
              </button>
              <button
                type="button"
                onClick={() => setView('check')}
                className="hover:text-neutral-900"
              >
                Cancel make recurring
              </button>
              <button
                type="button"
                onClick={() => setLayoutCustomizeOpen(true)}
                className="inline-flex items-center gap-1.5 hover:text-neutral-900"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
                <span>Customize</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreTab('actions');
                  setView('more');
                }}
                className="hover:text-neutral-900"
              >
                More
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveRecurringTemplate}
              className="rounded-none border border-[#0d472b] bg-[#0d472b] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#082d1b]"
            >
              Save template
            </button>
          </footer>
        </div>
      )}

      {/* 3. PRINT CHECK VIEW */}
      {view === 'print' && (
        <div className="flex flex-1 flex-col bg-white">
          {renderTopNav('Print Check', () => setView('check'), false)}

          <div className="flex-1 bg-white px-6 py-6 sm:px-8 space-y-6">
            <div>
              <h2 className="text-[24px] font-normal text-neutral-900">Print Check</h2>
              <p className="mt-1 text-[14px] text-neutral-500">
                Select a check to print.
              </p>
            </div>

            {/* Live Check Draft Preview */}
            <div className="max-w-2xl rounded-lg border border-neutral-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                    Current Draft Preview
                  </span>
                  <div className="text-[15px] font-semibold text-neutral-900">
                    Check #{checkNo || '2'} — {payeeName || 'Unassigned Payee'}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-[11px] text-neutral-500">{paymentDate}</div>
                  <div className="text-[18px] font-semibold text-neutral-900">
                    {formatMoney(totalAmount)}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-neutral-600">
                <span>Bank Account: {bankAccount}</span>
                <span>Memo: {memo || '—'}</span>
              </div>
            </div>

            {/* Saved Checks Print Queue */}
            <div className="overflow-hidden rounded border border-neutral-200 bg-white">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white">
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={
                          printableChecks.length > 0 &&
                          selectedPrintIds.length === printableChecks.length
                        }
                        onChange={(e) =>
                          setSelectedPrintIds(
                            e.target.checked ? printableChecks.map((c) => c.id) : []
                          )
                        }
                        aria-label="Select all checks to print"
                        className="h-3.5 w-3.5 accent-[#0d472b]"
                      />
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                      DATE
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                      CHECK NO.
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                      PAYEE
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                      ACCOUNT
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                      STATUS
                    </th>
                    <th className="px-4 py-2.5 text-right text-[11px] font-medium text-neutral-500">
                      AMOUNT
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {printableChecks.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-[13px] text-neutral-500"
                      >
                        No saved checks in the queue yet. Clicking Print will save and print the current draft if an amount is entered.
                      </td>
                    </tr>
                  ) : (
                    printableChecks.map((chk) => {
                      const checked = selectedPrintIds.includes(chk.id);
                      return (
                        <tr
                          key={chk.id}
                          className="border-b border-neutral-100 bg-white hover:bg-neutral-50/40"
                        >
                          <td className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedPrintIds((prev) =>
                                  e.target.checked
                                    ? [...prev, chk.id]
                                    : prev.filter((id) => id !== chk.id)
                                )
                              }
                              aria-label={`Select Check #${chk.checkNo}`}
                              className="h-3.5 w-3.5 accent-[#0d472b]"
                            />
                          </td>
                          <td className="px-4 py-2.5 text-neutral-700 tabular-nums">
                            {chk.paymentDate}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-neutral-900 tabular-nums">
                            #{chk.checkNo}
                          </td>
                          <td className="px-4 py-2.5 text-neutral-900">{chk.payee}</td>
                          <td className="px-4 py-2.5 text-neutral-600">{chk.bankAccount}</td>
                          <td className="px-4 py-2.5 text-neutral-600">{chk.status}</td>
                          <td className="px-4 py-2.5 text-right font-medium text-neutral-900 tabular-nums">
                            {formatMoney(chk.amount)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <footer className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-3 sm:px-8">
            <button
              type="button"
              onClick={() => setView('check')}
              className="text-[13px] font-medium text-[#0056b3] hover:underline"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePrintSelected}
              className="inline-flex items-center gap-2 rounded-none border border-[#0d472b] bg-[#0d472b] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#082d1b]"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>
          </footer>
        </div>
      )}

      {/* 4. ORDER CHECKS VIEW */}
      {view === 'order' && (
        <form onSubmit={handleOrderChecks} className="flex flex-1 flex-col bg-white">
          {renderTopNav('Order Checks', () => setView('check'), false)}

          <div className="flex-1 bg-white px-6 py-6 sm:px-8 space-y-6">
            <div>
              <h2 className="text-[24px] font-normal text-neutral-900">Order Checks</h2>
              <p className="mt-1 text-[14px] text-neutral-500">
                Order new checks for your account.
              </p>
            </div>

            <div className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">
                  Bank Account
                </label>
                <select
                  value={bankAccount}
                  onChange={(e) =>
                    setBankAccount(
                      e.target.value === 'Operating Checking'
                        ? 'Operating Checking'
                        : 'Cash'
                    )
                  }
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="Operating Checking">Operating Checking</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">
                  Check style
                </label>
                <select
                  value={checkStyle}
                  onChange={(e) => setCheckStyle(e.target.value)}
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                >
                  <option value="Laser Voucher Checks (Top Check)">
                    Laser Voucher Checks (Top Check)
                  </option>
                  <option value="3-Per-Page Deskbook Checks">
                    3-Per-Page Deskbook Checks
                  </option>
                  <option value="High-Security Wallet Checks">
                    High-Security Wallet Checks
                  </option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">
                  Quantity
                </label>
                <select
                  value={orderQuantity}
                  onChange={(e) => setOrderQuantity(e.target.value)}
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                >
                  <option value="250">250 checks ($64.00)</option>
                  <option value="500">500 checks ($98.00)</option>
                  <option value="1000">1,000 checks ($154.00)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-neutral-600">
                  Starting check number
                </label>
                <input
                  type="text"
                  value={startingOrderNo}
                  onChange={(e) => setStartingOrderNo(e.target.value)}
                  className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-[#0d472b] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <footer className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-3 sm:px-8">
            <button
              type="button"
              onClick={() => setView('check')}
              className="text-[13px] font-medium text-[#0056b3] hover:underline"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-none border border-[#0d472b] bg-[#0d472b] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#082d1b]"
            >
              Order
            </button>
          </footer>
        </form>
      )}

      {/* 5. MORE OPTIONS VIEW */}
      {view === 'more' && (
        <div className="flex flex-1 flex-col bg-white">
          {renderTopNav('More Options', () => setView('check'), false)}

          <div className="flex-1 bg-white px-6 py-6 sm:px-8 space-y-6">
            <div>
              <h2 className="text-[24px] font-normal text-neutral-900">More Actions</h2>
              <p className="mt-1 text-[14px] text-neutral-500">
                Additional actions for Check #{checkNo || '2'}.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
              {(
                [
                  { id: 'actions', label: 'Quick Actions' },
                  { id: 'journal', label: 'Transaction Journal' },
                  { id: 'history', label: `Recorded Checks (${checks.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMoreTab(t.id)}
                  className={`rounded px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                    moreTab === t.id
                      ? 'bg-[#0d472b] text-white'
                      : 'border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {moreTab === 'actions' && (
              <div className="grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextNum = String((parseInt(checkNo, 10) || 2) + 1);
                    setEditingCheckId(null);
                    setCheckNo(nextNum);
                    setView('check');
                    showToast(`Copied check as #${nextNum}`);
                  }}
                  className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-left hover:border-neutral-400"
                >
                  <Copy className="mt-0.5 h-4 w-4 text-neutral-700" />
                  <div>
                    <div className="text-[13.5px] font-medium text-neutral-900">
                      Copy check
                    </div>
                    <div className="text-[12px] text-neutral-500">
                      Duplicate payee and expense lines onto a new check number.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (editingCheckId) {
                      voidCheck(editingCheckId);
                    } else {
                      handleClearLines();
                      showToast(`Check #${checkNo} voided in draft`);
                    }
                    setView('check');
                  }}
                  className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-left hover:border-red-300"
                >
                  <Ban className="mt-0.5 h-4 w-4 text-red-600" />
                  <div>
                    <div className="text-[13.5px] font-medium text-neutral-900">
                      Void check
                    </div>
                    <div className="text-[12px] text-neutral-500">
                      Zero out the check amount while keeping an audit record.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMoreTab('journal')}
                  className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-left hover:border-neutral-400"
                >
                  <BookOpen className="mt-0.5 h-4 w-4 text-neutral-700" />
                  <div>
                    <div className="text-[13.5px] font-medium text-neutral-900">
                      Transaction journal
                    </div>
                    <div className="text-[12px] text-neutral-500">
                      Preview general ledger debits and credits for this check.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMoreTab('history')}
                  className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-left hover:border-neutral-400"
                >
                  <History className="mt-0.5 h-4 w-4 text-neutral-700" />
                  <div>
                    <div className="text-[13.5px] font-medium text-neutral-900">
                      Audit history
                    </div>
                    <div className="text-[12px] text-neutral-500">
                      Open or inspect previously saved checks in this workspace.
                    </div>
                  </div>
                </button>
              </div>
            )}

            {moreTab === 'journal' && (
              <div className="max-w-3xl overflow-hidden rounded border border-neutral-200 bg-white">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-white">
                      <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                        ACCOUNT
                      </th>
                      <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                        MEMO / DESCRIPTION
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] font-medium text-neutral-500">
                        DEBIT
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] font-medium text-neutral-500">
                        CREDIT
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-neutral-100">
                      <td className="px-4 py-2.5 font-medium text-neutral-900">
                        {bankAccount}
                      </td>
                      <td className="px-4 py-2.5 text-neutral-600">
                        Check #{checkNo} — {payeeName || 'Payee'}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-neutral-400">
                        —
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium tabular-nums text-neutral-900">
                        {formatMoney(totalAmount)}
                      </td>
                    </tr>
                    {lines.map((l) => {
                      const amt = parseFloat(l.amount.replace(/[^0-9.-]/g, '')) || 0;
                      if (amt <= 0) return null;
                      return (
                        <tr key={l.id} className="border-b border-neutral-100">
                          <td className="px-4 py-2.5 text-neutral-900">
                            {l.category || 'Operating expense'}
                          </td>
                          <td className="px-4 py-2.5 text-neutral-600">
                            {l.description || memo || 'Expense allocation'}
                          </td>
                          <td className="px-4 py-2.5 text-right font-medium tabular-nums text-neutral-900">
                            {formatMoney(amt)}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-neutral-400">
                            —
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {moreTab === 'history' && (
              <div className="max-w-3xl overflow-hidden rounded border border-neutral-200 bg-white">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-white">
                      <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                        DATE
                      </th>
                      <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                        CHECK NO.
                      </th>
                      <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                        PAYEE
                      </th>
                      <th className="px-4 py-2.5 text-[11px] font-medium text-neutral-500">
                        STATUS
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] font-medium text-neutral-500">
                        AMOUNT
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] font-medium text-neutral-500">
                        ACTION
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {checks.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-8 text-center text-[13px] text-neutral-500"
                        >
                          No checks saved yet.
                        </td>
                      </tr>
                    ) : (
                      checks.map((chk) => (
                        <tr
                          key={chk.id}
                          className="border-b border-neutral-100 bg-white hover:bg-neutral-50/40"
                        >
                          <td className="px-4 py-2.5 tabular-nums text-neutral-600">
                            {chk.paymentDate}
                          </td>
                          <td className="px-4 py-2.5 font-medium tabular-nums text-neutral-900">
                            #{chk.checkNo}
                          </td>
                          <td className="px-4 py-2.5 text-neutral-900">{chk.payee}</td>
                          <td className="px-4 py-2.5 text-neutral-600">{chk.status}</td>
                          <td className="px-4 py-2.5 text-right font-medium tabular-nums text-neutral-900">
                            {formatMoney(chk.amount)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => loadSavedCheck(chk)}
                              className="text-[12.5px] font-medium text-[#0056b3] hover:underline"
                            >
                              Open
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-3 sm:px-8">
            <button
              type="button"
              onClick={() => setView('check')}
              className="text-[13px] font-medium text-[#0056b3] hover:underline"
            >
              Cancel
            </button>
            <div />
          </footer>
        </div>
      )}

      {/* ADD PAYEE MODAL */}
      <AnimatePresence>
        {addPayeeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAddPayeeModalOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-900">
                  Add New Payee
                </h3>
                <button
                  type="button"
                  onClick={() => setAddPayeeModalOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAddNewPayee} className="space-y-4">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-neutral-700">
                    Payee Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newPayeeName}
                    onChange={(e) => setNewPayeeName(e.target.value)}
                    placeholder="e.g. Acme Logistics"
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-neutral-700">
                    Type
                  </label>
                  <select
                    value={newPayeeType}
                    onChange={(e) => setNewPayeeType(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                  >
                    <option value="Vendor">Vendor</option>
                    <option value="Customer">Customer</option>
                    <option value="Employee">Employee</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-neutral-700">
                    Mailing Address
                  </label>
                  <textarea
                    value={newPayeeAddress}
                    onChange={(e) => setNewPayeeAddress(e.target.value)}
                    placeholder="Street, City, State, ZIP"
                    className="min-h-[72px] w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddPayeeModalOpen(false)}
                    className="rounded border border-neutral-300 bg-white px-3.5 py-1.5 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-none bg-[#0d472b] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#082d1b]"
                  >
                    Save payee
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FEEDBACK MODAL */}
      <AnimatePresence>
        {feedbackModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFeedbackModalOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-900">
                  Check Feedback
                </h3>
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Share notes about writing or printing checks..."
                className="min-h-[96px] w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px] text-neutral-900 focus:border-[#0d472b] focus:outline-none"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(false)}
                  className="rounded border border-neutral-300 bg-white px-3.5 py-1.5 text-[13px] font-medium text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeedbackText('');
                    setFeedbackModalOpen(false);
                    showToast('Thanks for your feedback');
                  }}
                  className="rounded bg-[#0d472b] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#082d1b]"
                >
                  Submit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* HELP MODAL */}
      <AnimatePresence>
        {helpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHelpModalOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-900">
                  Check Writing Guide
                </h3>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="space-y-2 text-[13px] text-neutral-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d472b]" />
                  <span>Select a Payee and Bank Account to pull mailing details and live account balance.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d472b]" />
                  <span>Add one or more expense categories and amounts in the line items table.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0d472b]" />
                  <span>Use Print check, Order checks, Make recurring, or More in the bottom bar to switch views.</span>
                </li>
              </ul>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  className="rounded bg-[#0d472b] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#082d1b]"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CustomizeLayoutModal
        open={layoutCustomizeOpen}
        onClose={() => setLayoutCustomizeOpen(false)}
        docType="Check"
        docNumber={checkNo}
        recipientName={payeeName || 'Payee'}
        docDate={paymentDate}
        lines={lines.map((l) => {
          const amt = parseFloat(l.amount.replace(/[^0-9.-]/g, '')) || 0;
          return {
            title: l.category || 'Expense',
            description: l.description,
            qty: 1,
            rate: amt,
            amount: amt,
          };
        })}
        subtotal={totalAmount}
        total={totalAmount}
      />
    </div>
  );
}
