'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronDown,
  Copy,
  GripVertical,
  HelpCircle,
  MessageSquare,
  Paperclip,
  Plus,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

interface CreditLineDraft {
  id: string;
  category: string;
  description: string;
  amount: string;
  tag: string;
}

const CREDIT_CATEGORIES = [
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

let vcLineCounter = 0;
function nextVcLineId(): string {
  vcLineCounter += 1;
  return `vc-line-${vcLineCounter}`;
}

function createDefaultCreditLines(): CreditLineDraft[] {
  return [
    { id: nextVcLineId(), category: '', description: '', amount: '', tag: '' },
    { id: nextVcLineId(), category: '', description: '', amount: '', tag: '' },
  ];
}

function formatMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function VendorCreditWorkflow() {
  const router = useRouter();
  const {
    vendors,
    saveVendor,
    saveVendorCredit,
    recordRecurringTemplate,
    showToast,
  } = useWorkspace();

  const attachmentInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'credit' | 'recurring'>('credit');

  // Form fields
  const [vendorName, setVendorName] = useState('Microsoft');
  const [vendorMenuOpen, setVendorMenuOpen] = useState(false);
  const [mailingAddress, setMailingAddress] = useState(
    'One Microsoft Way\nRedmond, WA 98052'
  );
  const [paymentDate, setPaymentDate] = useState('12/13/2026');
  const [refNo, setRefNo] = useState('');
  const [tagsField, setTagsField] = useState('');
  const [memo, setMemo] = useState('');
  const [attachments, setAttachments] = useState<{ id: string; name: string }[]>([]);
  const [showExistingAttachments, setShowExistingAttachments] = useState(false);
  const [lines, setLines] = useState<CreditLineDraft[]>(createDefaultCreditLines);

  // Recurring settings
  const [templateName, setTemplateName] = useState('Monthly Vendor Credit');
  const [templateType, setTemplateType] = useState<'Scheduled' | 'Reminder' | 'Unscheduled'>(
    'Scheduled'
  );
  const [daysInAdvance, setDaysInAdvance] = useState('0');
  const [interval, setInterval] = useState<'Monthly' | 'Daily' | 'Weekly' | 'Yearly'>('Monthly');
  const [freqUnit, setFreqUnit] = useState('day');
  const [ordinalDay, setOrdinalDay] = useState('1st');
  const [everyCount, setEveryCount] = useState('1');
  const [startDate, setStartDate] = useState('01/01/2027');
  const [endType, setEndType] = useState<'None' | 'After' | 'By'>('None');

  // Drawers, Popovers & Modals
  const [chooseWhatYouUseOpen, setChooseWhatYouUseOpen] = useState(false);
  const [enableTags, setEnableTags] = useState(true);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);
  const [addVendorModalOpen, setAddVendorModalOpen] = useState(false);
  const [quickVendorName, setQuickVendorName] = useState('');
  const [quickVendorAddress, setQuickVendorAddress] = useState('');
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [sparklesOpen, setSparklesOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const vendorOptions = useMemo(() => {
    return vendors.filter((v) => v.status === 'Active');
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const q = vendorName.trim().toLowerCase();
    if (!q) return vendorOptions;
    return vendorOptions.filter((v) => v.displayName.toLowerCase().includes(q));
  }, [vendorOptions, vendorName]);

  const creditTotal = useMemo(() => {
    return lines.reduce((sum, l) => {
      const val = parseFloat(l.amount.replace(/[^0-9.-]/g, ''));
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [lines]);

  const handleSelectVendor = (displayName: string) => {
    setVendorName(displayName);
    const match = vendors.find(
      (v) => v.displayName.toLowerCase() === displayName.toLowerCase()
    );
    if (match) {
      const addr = [
        match.street1,
        match.street2,
        [match.city, match.state, match.zip].filter(Boolean).join(', '),
      ]
        .filter(Boolean)
        .join('\n');
      setMailingAddress(addr || match.companyName || match.displayName);
    }
    setVendorMenuOpen(false);
    setValidationError(null);
  };

  const updateLine = (id: string, patch: Partial<CreditLineDraft>) => {
    setValidationError(null);
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleAddLines = () => {
    setLines((prev) => [
      ...prev,
      { id: nextVcLineId(), category: '', description: '', amount: '', tag: '' },
    ]);
  };

  const handleDuplicateLine = (line: CreditLineDraft) => {
    setLines((prev) => [
      ...prev,
      { ...line, id: nextVcLineId() },
    ]);
  };

  const handleRemoveLine = (id: string) => {
    setLines((prev) => {
      const next = prev.filter((l) => l.id !== id);
      return next.length > 0 ? next : createDefaultCreditLines();
    });
  };

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    const added = Array.from(list).map((f, idx) => ({
      id: `vc-att-${Date.now()}-${idx}`,
      name: f.name,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleSaveCredit = (mode: 'stay' | 'close' | 'new') => {
    if (!vendorName.trim()) {
      setValidationError('Choose a Vendor before saving this vendor credit.');
      return;
    }
    if (creditTotal <= 0) {
      setValidationError('Enter at least one line item amount greater than $0.00.');
      return;
    }
    setValidationError(null);

    const parsedLines = lines
      .map((l) => {
        const amt = parseFloat(l.amount.replace(/[^0-9.-]/g, '')) || 0;
        return {
          id: l.id,
          category: l.category || 'Cost of Goods Sold',
          description: l.description,
          amount: amt,
        };
      })
      .filter((l) => l.amount > 0);

    saveVendorCredit({
      vendor: vendorName.trim(),
      mailingAddress: mailingAddress.trim(),
      paymentDate,
      refNo: refNo.trim(),
      memo: memo.trim(),
      amount: creditTotal,
      tags: enableTags ? tagsField.trim() : undefined,
      lines: parsedLines,
      attachmentsCount: attachments.length,
    });

    if (mode === 'close') {
      router.push('/vendors');
    } else if (mode === 'new') {
      setRefNo('');
      setTagsField('');
      setMemo('');
      setAttachments([]);
      setLines(createDefaultCreditLines());
    }
  };

  const handleSaveRecurringTemplate = () => {
    if (!templateName.trim()) {
      setValidationError('Enter a template name before saving.');
      return;
    }
    recordRecurringTemplate({
      kind: 'payment',
      templateName: templateName.trim(),
      type: templateType,
      createDaysInAdvance: daysInAdvance || '0',
      customerId: '',
      customerName: vendorName.trim() || 'Vendor',
      email: '',
      cc: '',
      bcc: '',
      autoSendEmails: false,
      printLater: false,
      interval,
      frequencyUnit: freqUnit,
      ordinalDay,
      everyCount: everyCount || '1',
      startDate,
      endType,
      billingAddress: mailingAddress.trim(),
      paymentMethod: 'Vendor Credit',
      referenceNo: refNo.trim(),
      depositTo: 'Accounts Payable',
      memo: memo.trim(),
      total: creditTotal,
    });
    setViewMode('credit');
  };

  const handleQuickCreateVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickVendorName.trim()) return;
    const saved = saveVendor({
      companyName: quickVendorName.trim(),
      displayName: quickVendorName.trim(),
      title: '',
      firstName: '',
      middleName: '',
      lastName: '',
      suffix: '',
      email: '',
      phone: '',
      cc: '',
      bcc: '',
      mobile: '',
      fax: '',
      other: '',
      website: '',
      printOnCheckName: quickVendorName.trim(),
      street1: quickVendorAddress.trim(),
      street2: '',
      city: '',
      state: '',
      zip: '',
      country: '',
      notes: '',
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
    setVendorName(saved.displayName);
    setMailingAddress(quickVendorAddress.trim() || saved.displayName);
    setQuickVendorName('');
    setQuickVendorAddress('');
    setAddVendorModalOpen(false);
  };

  const renderLinesTable = () => (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
          <thead className="border-b border-neutral-200 bg-white text-[11.5px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="w-8 px-2 py-2.5" />
              <th className="w-10 px-2 py-2.5 text-center">#</th>
              <th className="w-56 px-3 py-2.5">CATEGORY</th>
              <th className="px-3 py-2.5">DESCRIPTION</th>
              {enableTags && <th className="w-36 px-3 py-2.5">TAGS</th>}
              <th className="w-36 px-3 py-2.5 text-right">AMOUNT</th>
              <th className="w-16 px-2 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {lines.map((line, index) => (
              <tr key={line.id} className="hover:bg-neutral-50/50">
                <td className="px-2 py-2 text-center text-neutral-300">
                  <GripVertical className="mx-auto h-4 w-4" />
                </td>
                <td className="px-2 py-2 text-center text-[12px] text-neutral-500 tabular-nums">
                  {index + 1}
                </td>
                <td className="px-2 py-1.5">
                  <select
                    value={line.category}
                    onChange={(e) => updateLine(line.id, { category: e.target.value })}
                    className="h-8 w-full rounded border border-neutral-300 bg-white px-2 text-[12.5px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                  >
                    <option value="">Choose category</option>
                    {CREDIT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="text"
                    value={line.description}
                    onChange={(e) => updateLine(line.id, { description: e.target.value })}
                    placeholder="Description"
                    className="h-8 w-full rounded border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                  />
                </td>
                {enableTags && (
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={line.tag}
                      onChange={(e) => updateLine(line.id, { tag: e.target.value })}
                      placeholder="Tag"
                      className="h-8 w-full rounded border border-neutral-300 bg-white px-2 text-[12.5px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </td>
                )}
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={line.amount}
                    onChange={(e) => updateLine(line.id, { amount: e.target.value })}
                    placeholder="0.00"
                    className="h-8 w-full rounded border border-neutral-300 bg-white px-2.5 text-right text-[12.5px] text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicateLine(line)}
                      title="Duplicate line"
                      className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(line.id)}
                      title="Delete line"
                      className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleAddLines}
            className="h-8 rounded border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
          >
            Add lines
          </button>
          <button
            type="button"
            onClick={() => setLines(createDefaultCreditLines())}
            className="h-8 rounded border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
          >
            Clear all lines
          </button>
        </div>

        <div className="flex items-center gap-6 text-[14px] font-semibold text-neutral-950">
          <span>Total</span>
          <span className="min-w-[90px] text-right tabular-nums">
            {formatMoney(creditTotal)}
          </span>
        </div>
      </div>
    </div>
  );

  const renderMemoAndAttachments = () => (
    <div className="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <label className="text-[12.5px] font-semibold text-neutral-800">Memo</label>
        <textarea
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="Notes or reference details for this vendor credit..."
          className="min-h-[100px] rounded-lg border border-neutral-300 bg-white p-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[12.5px] font-semibold text-neutral-800">Attachments</label>
          <button
            type="button"
            onClick={() => setShowExistingAttachments((s) => !s)}
            className="text-[12px] font-medium text-[#0056b3] hover:underline"
          >
            {showExistingAttachments ? 'Hide existing' : 'Show existing'}
          </button>
        </div>

        <input
          ref={attachmentInputRef}
          type="file"
          multiple
          onChange={handleAttachFiles}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => attachmentInputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-6 text-center hover:border-emerald-700"
        >
          <Paperclip className="mb-1 h-4 w-4 text-neutral-500" />
          <span className="text-[13px] font-medium text-neutral-800">Add attachment</span>
          <span className="text-[11.5px] text-neutral-500">Max file size: 20 MB</span>
        </button>

        {attachments.length > 0 && (
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white text-[12px]">
            {attachments.map((att) => (
              <li key={att.id} className="flex items-center justify-between px-3 py-1.5">
                <span className="font-medium text-neutral-800">{att.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                  }
                  className="text-neutral-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {showExistingAttachments && (
          <div className="rounded border border-neutral-200 bg-white px-3 py-2 text-[12px] text-neutral-600">
            credit-memo-reference-dec2026.pdf (148 KB)
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-full flex-col bg-white text-neutral-900">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          {viewMode === 'recurring' && (
            <button
              type="button"
              onClick={() => setViewMode('credit')}
              aria-label="Back to Vendor Credit"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <h1 className="text-[20px] font-semibold tracking-tight text-neutral-950">
            {viewMode === 'recurring' ? 'Recurring Vendor Credit' : 'Vendor Credit'}
          </h1>
        </div>

        <div className="flex items-center gap-2 text-neutral-600">
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[12.5px] font-medium hover:bg-neutral-100 hover:text-neutral-900"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Give feedback</span>
          </button>

          <button
            type="button"
            onClick={() => setChooseWhatYouUseOpen(true)}
            title="Choose what you use"
            aria-label="Choose what you use"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            title="Help"
            aria-label="Help"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-neutral-100 hover:text-neutral-900"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSparklesOpen((s) => !s)}
            title="Smart suggestions"
            aria-label="Smart suggestions"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-700 hover:bg-neutral-100"
          >
            <Sparkles className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => router.push('/vendors')}
            title="Close"
            aria-label="Close Vendor Credit"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Optional Sparkles Tip Banner */}
      {sparklesOpen && (
        <div className="border-b border-neutral-200 bg-white px-4 py-2.5 text-[12.5px] text-neutral-700 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
            <span>
              Tip: Credits recorded here automatically reduce the vendor&apos;s open balance on the
              Vendors hub and Pay Bills screen.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSparklesOpen(false)}
            className="text-neutral-400 hover:text-neutral-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Pure White Sub-Header for Recurring Mode */}
      {viewMode === 'recurring' && (
        <div className="border-b border-neutral-200 bg-white px-4 py-5 sm:px-8 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-neutral-600">
                Template name
              </label>
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-neutral-600">Type</label>
              <select
                value={templateType}
                onChange={(e) =>
                  setTemplateType(
                    e.target.value as 'Scheduled' | 'Reminder' | 'Unscheduled'
                  )
                }
                className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Reminder">Reminder</option>
                <option value="Unscheduled">Unscheduled</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-neutral-600">
                Create days in advance
              </label>
              <input
                type="number"
                min="0"
                value={daysInAdvance}
                onChange={(e) => setDaysInAdvance(e.target.value)}
                className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span className="font-medium text-neutral-700">Interval</span>
            <select
              value={interval}
              onChange={(e) =>
                setInterval(
                  e.target.value as 'Monthly' | 'Daily' | 'Weekly' | 'Yearly'
                )
              }
              className="h-8 rounded border border-neutral-300 bg-white px-2.5 text-[12.5px]"
            >
              <option value="Monthly">Monthly</option>
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Yearly">Yearly</option>
            </select>
            <span className="text-neutral-600">on</span>
            <select
              value={freqUnit}
              onChange={(e) => setFreqUnit(e.target.value)}
              className="h-8 rounded border border-neutral-300 bg-white px-2.5 text-[12.5px]"
            >
              <option value="day">day</option>
              <option value="first">first</option>
              <option value="last">last</option>
            </select>
            <select
              value={ordinalDay}
              onChange={(e) => setOrdinalDay(e.target.value)}
              className="h-8 rounded border border-neutral-300 bg-white px-2.5 text-[12.5px]"
            >
              <option value="1st">1st</option>
              <option value="2nd">2nd</option>
              <option value="3rd">3rd</option>
              <option value="15th">15th</option>
            </select>
            <span className="text-neutral-600">of every</span>
            <input
              type="number"
              min="1"
              value={everyCount}
              onChange={(e) => setEveryCount(e.target.value)}
              className="h-8 w-14 rounded border border-neutral-300 bg-white px-2 text-center text-[12.5px] tabular-nums"
            />
            <span className="text-neutral-600">month(s)</span>

            <span className="ml-2 text-neutral-600">Start date</span>
            <input
              type="text"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 w-28 rounded border border-neutral-300 bg-white px-2.5 text-[12.5px] tabular-nums"
            />

            <span className="text-neutral-600">End</span>
            <select
              value={endType}
              onChange={(e) =>
                setEndType(e.target.value as 'None' | 'After' | 'By')
              }
              className="h-8 rounded border border-neutral-300 bg-white px-2.5 text-[12.5px]"
            >
              <option value="None">None</option>
              <option value="After">After</option>
              <option value="By">By</option>
            </select>
          </div>
        </div>
      )}

      {/* Main Form Body */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 bg-white px-4 py-6 sm:px-8">
        {validationError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12.5px] font-medium text-red-800">
            {validationError}
          </div>
        )}

        {/* Vendor & Credit Amount Row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <label className="mb-1.5 block text-[12px] font-medium text-neutral-600">
              Vendor
            </label>
            <div className="relative">
              <input
                type="text"
                value={vendorName}
                onFocus={() => setVendorMenuOpen(true)}
                onChange={(e) => {
                  setVendorName(e.target.value);
                  setVendorMenuOpen(true);
                }}
                placeholder="Choose a vendor"
                className="h-9 w-full rounded border border-neutral-300 bg-white pl-3 pr-8 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setVendorMenuOpen((o) => !o)}
                aria-label="Toggle vendor dropdown"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>

            {vendorMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setVendorMenuOpen(false)}
                />
                <div className="absolute left-0 top-[68px] z-30 max-h-56 w-full overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setVendorMenuOpen(false);
                      setAddVendorModalOpen(true);
                    }}
                    className="flex w-full items-center gap-1.5 border-b border-neutral-100 px-3 py-2 text-left text-[13px] font-semibold text-emerald-700 hover:bg-neutral-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add new</span>
                  </button>
                  {filteredVendors.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVendor(v.displayName)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      <span>{v.displayName}</span>
                      <span className="text-[11px] text-neutral-400">Vendor</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              CREDIT AMOUNT
            </div>
            <div className="mt-0.5 text-[28px] font-semibold tracking-tight text-neutral-950 tabular-nums">
              {formatMoney(creditTotal)}
            </div>
          </div>
        </div>

        {/* Address, Payment Date, Ref No, Optional Tags */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-medium text-neutral-600">
              Mailing address
            </label>
            <textarea
              value={mailingAddress}
              onChange={(e) => setMailingAddress(e.target.value)}
              rows={3}
              className="rounded border border-neutral-300 bg-white p-2.5 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-medium text-neutral-600">
              Payment date
            </label>
            <input
              type="text"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-medium text-neutral-600">Ref no.</label>
            <input
              type="text"
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder="Optional reference"
              className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
            />
          </div>

          {enableTags && (
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-neutral-600">Tags</label>
              <input
                type="text"
                value={tagsField}
                onChange={(e) => setTagsField(e.target.value)}
                placeholder="Start typing to add a tag"
                className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
              />
            </div>
          )}
        </div>

        {renderLinesTable()}
        {renderMemoAndAttachments()}
      </div>

      {/* Sticky White Bottom Bar */}
      <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/vendors')}
            className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
          >
            Cancel
          </button>
          {viewMode === 'recurring' && (
            <button
              type="button"
              onClick={() => setViewMode('credit')}
              className="text-[13px] font-medium text-[#0056b3] hover:underline"
            >
              Cancel make recurring
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium text-neutral-700">
          {viewMode === 'credit' && (
            <button
              type="button"
              onClick={() => setViewMode('recurring')}
              className="hover:text-neutral-950 hover:underline"
            >
              Make recurring
            </button>
          )}
          <button
            type="button"
            onClick={() => setLayoutCustomizeOpen(true)}
            className="inline-flex items-center gap-1.5 hover:text-neutral-950 hover:underline"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
            <span>Customize</span>
          </button>
        </div>

        {viewMode === 'recurring' ? (
          <button
            type="button"
            onClick={handleSaveRecurringTemplate}
            className="h-9 rounded bg-emerald-700 px-4 text-[13px] font-semibold text-white hover:bg-emerald-800"
          >
            Save template
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSaveCredit('stay')}
              className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              Save
            </button>

            <div className="relative inline-flex rounded bg-emerald-700 text-white">
              <button
                type="button"
                onClick={() => handleSaveCredit('close')}
                className="h-9 rounded-l px-4 text-[13px] font-semibold hover:bg-emerald-800"
              >
                Save and close
              </button>
              <button
                type="button"
                onClick={() => setSaveMenuOpen((o) => !o)}
                aria-label="More save options"
                className="flex h-9 items-center justify-center rounded-r border-l border-emerald-600 px-2.5 hover:bg-emerald-800"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {saveMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setSaveMenuOpen(false)}
                  />
                  <div className="absolute bottom-11 right-0 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 text-neutral-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setSaveMenuOpen(false);
                        handleSaveCredit('close');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Save and close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSaveMenuOpen(false);
                        handleSaveCredit('new');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Save and new
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </footer>

      {/* Choose What You Use Slide-Over Side Panel */}
      <AnimatePresence>
        {chooseWhatYouUseOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setChooseWhatYouUseOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Choose what you use
                </h3>
                <button
                  type="button"
                  onClick={() => setChooseWhatYouUseOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 py-5 space-y-4">
                <p className="text-[12.5px] text-neutral-600">
                  Toggle optional fields displayed on your Vendor Credit forms.
                </p>
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-neutral-200 bg-white px-4 py-3">
                  <div>
                    <div className="text-[13.5px] font-semibold text-neutral-900">Tags</div>
                    <div className="text-[12px] text-neutral-500">
                      Track vendor credit categories and projects with tags
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableTags}
                    onChange={(e) => setEnableTags(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                </label>
              </div>
              <div className="flex justify-end border-t border-neutral-200 pt-4">
                <button
                  type="button"
                  onClick={() => setChooseWhatYouUseOpen(false)}
                  className="rounded bg-emerald-700 px-4 py-1.5 text-[13px] font-semibold text-white hover:bg-emerald-800"
                >
                  Done
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Add Vendor Modal */}
      <AnimatePresence>
        {addVendorModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAddVendorModalOpen(false)}
              className="fixed inset-0 bg-black/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">New vendor</h3>
                <button
                  type="button"
                  onClick={() => setAddVendorModalOpen(false)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleQuickCreateVendor} className="space-y-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Vendor display name *
                  </label>
                  <input
                    required
                    type="text"
                    value={quickVendorName}
                    onChange={(e) => setQuickVendorName(e.target.value)}
                    placeholder="e.g. CloudHost Infrastructure"
                    className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium text-neutral-600">
                    Mailing address
                  </label>
                  <textarea
                    rows={2}
                    value={quickVendorAddress}
                    onChange={(e) => setQuickVendorAddress(e.target.value)}
                    className="rounded border border-neutral-300 bg-white p-2.5 text-[13px]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddVendorModalOpen(false)}
                    className="rounded border border-neutral-300 bg-white px-3.5 py-1.5 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-emerald-700 px-4 py-1.5 text-[13px] font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              </form>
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
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">Send feedback</h3>
                <button type="button" onClick={() => setFeedbackOpen(false)}>
                  <X className="h-4 w-4 text-neutral-400" />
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
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share suggestions for Vendor Credit..."
                  className="h-24 w-full rounded border border-neutral-300 bg-white p-3 text-[13px]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackOpen(false)}
                    className="rounded border border-neutral-300 px-3.5 py-1.5 text-[12.5px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-emerald-700 px-4 py-1.5 text-[12.5px] font-semibold text-white"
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
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">Vendor Credit Guide</h3>
                <button type="button" onClick={() => setHelpOpen(false)}>
                  <X className="h-4 w-4 text-neutral-400" />
                </button>
              </div>
              <p className="text-[13px] leading-relaxed text-neutral-600">
                Record vendor refunds or credits to offset open bills. Use the gear icon to enable
                or hide Tags, click <strong>Make recurring</strong> to schedule repeating credits,
                or click <strong>Customize</strong> in the bottom rail to style your form layout.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="rounded bg-emerald-700 px-4 py-1.5 text-[12.5px] font-semibold text-white"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Rail Layout Customization Tool */}
      <CustomizeLayoutModal
        open={layoutCustomizeOpen}
        onClose={() => setLayoutCustomizeOpen(false)}
        docType="Vendor Credit"
        docNumber={refNo || 'VC-101'}
        recipientName={vendorName || 'Vendor'}
        docDate={viewMode === 'recurring' ? startDate : paymentDate}
        lines={lines.map((l) => {
          const amt = parseFloat(l.amount.replace(/[^0-9.-]/g, '')) || 0;
          return {
            title: l.category || 'Vendor Credit',
            description: l.description,
            qty: 1,
            rate: amt,
            amount: amt,
          };
        })}
        subtotal={creditTotal}
        total={creditTotal}
      />
    </div>
  );
}
