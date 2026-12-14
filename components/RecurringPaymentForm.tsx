'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DollarSign,
  Settings,
  HelpCircle,
  X,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  ChevronDown,
  Check,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

interface ChartAccountOption {
  name: string;
  subtype: string;
}

const INITIAL_CHART_ACCOUNTS: ChartAccountOption[] = [
  { name: 'Undeposited Funds', subtype: 'Other Current Asset' },
  { name: 'Cash', subtype: 'Bank' },
  { name: 'Inventory', subtype: 'Other Current Asset' },
  { name: 'Inventory Asset', subtype: 'Other Current Asset' },
  { name: 'Loans to shareholders', subtype: 'Other Current Asset' },
  { name: 'Prepaid expenses', subtype: 'Other Current Asset' },
  { name: 'Tax-exempt securities', subtype: 'Other Current Asset' },
  { name: 'Uncategorized Asset', subtype: 'Other Current Asset' },
];

const PAYMENT_METHODS = [
  'Cash',
  'Check',
  'Credit Card',
  'Debit Card',
  'ACH Transfer',
];

const PAYMENT_LINE_PRESETS = [
  { name: 'Monthly Retainer', desc: 'Scheduled client retainer payment', rate: 450.0 },
  { name: 'Design Consultation', desc: 'Advisory & creative direction', rate: 150.0 },
  { name: 'Managed Hosting', desc: 'Monthly cloud & maintenance tier', rate: 95.0 },
  { name: 'Standing Invoice Balance', desc: 'Open balance recurring collection', rate: 5.0 },
];

interface RecurringPaymentLine {
  id: string;
  item: string;
  description: string;
  qty: string;
  rate: string;
  amountOverride: string | null;
}

function createBlankLine(seed: number): RecurringPaymentLine {
  return {
    id: `rec-pay-line-${seed}-${Math.random().toString(36).slice(2, 6)}`,
    item: '',
    description: '',
    qty: '',
    rate: '',
    amountOverride: null,
  };
}

function computeLineAmount(line: RecurringPaymentLine): number {
  if (line.amountOverride !== null) {
    const parsed = parseFloat(line.amountOverride);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const q = parseFloat(line.qty);
  const r = parseFloat(line.rate);
  if (Number.isFinite(q) && Number.isFinite(r)) {
    return q * r;
  }
  return 0;
}

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function RecurringPaymentForm({
  initialCustomerId = '',
}: {
  initialCustomerId?: string;
}) {
  const router = useRouter();
  const { customers, recordRecurringTemplate, showToast } = useWorkspace();

  const activeCustomers = useMemo(
    () => customers.filter((c) => c.status === 'Active'),
    [customers]
  );

  const preselectedCustomer = useMemo(
    () => customers.find((c) => c.id === initialCustomerId) || null,
    [customers, initialCustomerId]
  );

  // Header template settings
  const [templateName, setTemplateName] = useState(() =>
    preselectedCustomer ? `${preselectedCustomer.displayName} Recurring Payment` : ''
  );
  const [templateType, setTemplateType] = useState<'Scheduled' | 'Reminder' | 'Unscheduled'>(
    'Scheduled'
  );
  const [createDaysInAdvance, setCreateDaysInAdvance] = useState('0');

  // Customer & Options
  const [customerId, setCustomerId] = useState(preselectedCustomer?.id || '');
  const [email, setEmail] = useState(preselectedCustomer?.email || '');
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [cc, setCc] = useState(preselectedCustomer?.cc || '');
  const [bcc, setBcc] = useState(preselectedCustomer?.bcc || '');
  const [autoSendEmails, setAutoSendEmails] = useState(false);
  const [printLater, setPrintLater] = useState(false);

  // Interval
  const [interval, setInterval] = useState<'Monthly' | 'Daily' | 'Weekly' | 'Yearly'>('Monthly');
  const [frequencyUnit, setFrequencyUnit] = useState('day');
  const [ordinalDay, setOrdinalDay] = useState('1st');
  const [everyCount, setEveryCount] = useState('1');
  const [startDate, setStartDate] = useState('2026-12-13');
  const [endType, setEndType] = useState<'None' | 'After' | 'By'>('None');
  const [endOccurrences, setEndOccurrences] = useState('12');
  const [endDate, setEndDate] = useState('2027-12-13');

  // Address & Payment
  const [billingAddress, setBillingAddress] = useState(() =>
    preselectedCustomer
      ? [
          preselectedCustomer.billingStreet1,
          preselectedCustomer.billingStreet2,
          [
            preselectedCustomer.billingCity,
            preselectedCustomer.billingState,
            preselectedCustomer.billingZip,
          ]
            .filter(Boolean)
            .join(', '),
        ]
          .filter(Boolean)
          .join('\n')
      : ''
  );
  const [paymentMethod, setPaymentMethod] = useState(
    preselectedCustomer?.paymentMethod || ''
  );
  const [referenceNo, setReferenceNo] = useState('');
  const [chartAccounts, setChartAccounts] = useState<ChartAccountOption[]>(INITIAL_CHART_ACCOUNTS);
  const [depositTo, setDepositTo] = useState('Undeposited Funds');
  const [depositDropdownOpen, setDepositDropdownOpen] = useState(false);
  const [addingAccount, setAddingAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');

  // Line Items
  const [lines, setLines] = useState<RecurringPaymentLine[]>(() => {
    if (preselectedCustomer && preselectedCustomer.openBalance > 0) {
      return [
        {
          id: 'rec-pay-line-init',
          item: 'Standing Invoice Balance',
          description: `Scheduled payment for ${preselectedCustomer.displayName}`,
          qty: '1',
          rate: preselectedCustomer.openBalance.toFixed(2),
          amountOverride: null,
        },
        createBlankLine(2),
      ];
    }
    return [createBlankLine(1), createBlankLine(2)];
  });

  // Bottom Messages & Tax
  const [receiptMessage, setReceiptMessage] = useState('');
  const [statementMessage, setStatementMessage] = useState('');
  const [taxRate, setTaxRate] = useState<number>(0);
  const [taxMenuOpen, setTaxMenuOpen] = useState(false);
  const [amountReceivedOverride, setAmountReceivedOverride] = useState<string | null>(null);

  // Customize & Modals
  const [showBillingField, setShowBillingField] = useState(true);
  const [showReceiptMessageField, setShowReceiptMessageField] = useState(true);
  const [showStatementField, setShowStatementField] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) || null,
    [customers, customerId]
  );

  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + computeLineAmount(l), 0),
    [lines]
  );
  const taxAmount = useMemo(() => subtotal * (taxRate / 100), [subtotal, taxRate]);
  const total = subtotal + taxAmount;
  const amountReceived = useMemo(() => {
    if (amountReceivedOverride !== null) {
      const parsed = parseFloat(amountReceivedOverride);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return total;
  }, [amountReceivedOverride, total]);
  const balanceDue = Math.max(0, total - amountReceived);

  const handleCustomerSelect = (nextId: string) => {
    setCustomerId(nextId);
    const match = customers.find((c) => c.id === nextId);
    if (match) {
      setEmail(match.email || '');
      setCc(match.cc || '');
      setBcc(match.bcc || '');
      const addrLines = [
        match.billingStreet1,
        match.billingStreet2,
        [match.billingCity, match.billingState, match.billingZip].filter(Boolean).join(', '),
      ]
        .filter(Boolean)
        .join('\n');
      setBillingAddress(addrLines);
      if (match.paymentMethod) {
        setPaymentMethod(match.paymentMethod);
      }
      if (!templateName.trim()) {
        setTemplateName(`${match.displayName} Recurring Payment`);
      }
      if (match.openBalance > 0 && lines.every((l) => !l.item && !l.rate)) {
        setLines([
          {
            id: `rec-pay-${Date.now()}`,
            item: 'Standing Invoice Balance',
            description: `Recurring collection for ${match.displayName}`,
            qty: '1',
            rate: match.openBalance.toFixed(2),
            amountOverride: null,
          },
          createBlankLine(2),
        ]);
      }
    }
  };

  const updateLine = (id: string, patch: Partial<RecurringPaymentLine>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handlePresetPick = (id: string, itemName: string) => {
    const preset = PAYMENT_LINE_PRESETS.find((p) => p.name === itemName);
    if (preset) {
      updateLine(id, {
        item: preset.name,
        description: preset.desc,
        qty: '1',
        rate: preset.rate.toFixed(2),
        amountOverride: null,
      });
    } else {
      updateLine(id, { item: itemName });
    }
  };

  const moveLine = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= lines.length) return;
    setLines((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleAddAccount = () => {
    const trimmed = newAccountName.trim();
    if (!trimmed) return;
    setChartAccounts((prev) => [{ name: trimmed, subtype: 'Bank' }, ...prev]);
    setDepositTo(trimmed);
    setNewAccountName('');
    setAddingAccount(false);
    setDepositDropdownOpen(false);
    showToast(`Added account "${trimmed}"`);
  };

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      setValidationError('Enter a template name before saving.');
      return;
    }
    setValidationError(null);

    recordRecurringTemplate({
      kind: 'payment',
      templateName: templateName.trim(),
      type: templateType,
      createDaysInAdvance: createDaysInAdvance || '0',
      customerId: selectedCustomer?.id || '',
      customerName: selectedCustomer?.displayName || 'Unassigned Customer',
      email: email.trim(),
      cc: cc.trim(),
      bcc: bcc.trim(),
      autoSendEmails,
      autoCharge: true,
      printLater,
      interval,
      frequencyUnit,
      ordinalDay,
      everyCount: everyCount || '1',
      startDate,
      endType,
      billingAddress: billingAddress.trim(),
      paymentMethod: paymentMethod || 'ACH Transfer',
      referenceNo: referenceNo.trim(),
      depositTo,
      memo: receiptMessage.trim(),
      total,
    });

    router.push(
      selectedCustomer ? `/customers/${selectedCustomer.id}?tab=recurring` : '/'
    );
  };

  const intervalUnitLabel =
    interval === 'Daily'
      ? 'day(s)'
      : interval === 'Weekly'
        ? 'week(s)'
        : interval === 'Yearly'
          ? 'year(s)'
          : 'month(s)';

  return (
    <div className="flex min-h-full flex-col bg-white">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-800">
            <DollarSign className="h-4 w-4" />
          </span>
          <div>
            <h1 className="text-[18px] font-semibold tracking-tight text-neutral-950">
              Recurring Payment
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-neutral-500">
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            title="Customize layout"
            aria-label="Customize recurring payment layout"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            title="Help"
            aria-label="Help"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100 hover:text-neutral-900"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => router.push('/')}
            title="Close"
            aria-label="Close Recurring Payment"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Canvas */}
      <div className="mx-auto w-full max-w-[1360px] flex-1 space-y-6 px-4 py-6 sm:px-8">
        {validationError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12.5px] text-red-800"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-red-600 hover:text-red-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Section 1: Recurring Payment Header */}
        <section className="space-y-3">
          <h2 className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
            Recurring Payment
          </h2>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-full sm:w-56">
              <label
                htmlFor="rec-pay-template-name"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Template name
              </label>
              <input
                id="rec-pay-template-name"
                type="text"
                value={templateName}
                onChange={(e) => {
                  setValidationError(null);
                  setTemplateName(e.target.value);
                }}
                placeholder="e.g. Monthly Retainer Payment"
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div className="w-40">
              <label
                htmlFor="rec-pay-type-select"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Type
              </label>
              <select
                id="rec-pay-type-select"
                value={templateType}
                onChange={(e) =>
                  setTemplateType(
                    e.target.value as 'Scheduled' | 'Reminder' | 'Unscheduled'
                  )
                }
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Reminder">Reminder</option>
                <option value="Unscheduled">Unscheduled</option>
              </select>
            </div>

            {templateType !== 'Unscheduled' && (
              <div className="flex items-end gap-2.5">
                <div className="w-24">
                  <label
                    htmlFor="rec-pay-create-days"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    Create
                  </label>
                  <input
                    id="rec-pay-create-days"
                    type="number"
                    min="0"
                    value={createDaysInAdvance}
                    onChange={(e) => setCreateDaysInAdvance(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-800 focus:outline-none"
                  />
                </div>
                <span className="pb-2 text-[13px] text-neutral-600">days in advance</span>
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Customer & Options Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label
              htmlFor="rec-pay-customer-select"
              className="mb-1.5 block text-[12px] font-medium text-neutral-700"
            >
              Customer
            </label>
            <select
              id="rec-pay-customer-select"
              value={customerId}
              onChange={(e) => handleCustomerSelect(e.target.value)}
              className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
            >
              <option value="">Choose a customer</option>
              {activeCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="rec-pay-email-input"
                className="text-[12px] font-medium text-neutral-700"
              >
                Email
              </label>
              <button
                type="button"
                onClick={() => setShowCcBcc((v) => !v)}
                className="text-[12px] font-medium text-blue-700 hover:underline"
              >
                {showCcBcc ? 'Hide Cc/Bcc' : 'Cc/Bcc'}
              </button>
            </div>
            <input
              id="rec-pay-email-input"
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (Separate emails with a comma)"
              className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
            />
            {showCcBcc && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  placeholder="Cc"
                  className="h-8 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] focus:border-emerald-800 focus:outline-none"
                />
                <input
                  type="text"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  placeholder="Bcc"
                  className="h-8 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] focus:border-emerald-800 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            <div className="mb-1.5 text-[12px] font-medium text-neutral-700">Options</div>
            <div className="space-y-1.5 pt-0.5">
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-neutral-800">
                <input
                  type="checkbox"
                  checked={autoSendEmails}
                  onChange={(e) => setAutoSendEmails(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-800 cursor-pointer"
                />
                <span>Automatically send emails</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-neutral-800">
                <input
                  type="checkbox"
                  checked={printLater}
                  onChange={(e) => setPrintLater(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-800 cursor-pointer"
                />
                <span>Print later</span>
              </label>
            </div>
          </div>
        </section>

        {/* Section 3: Interval Row */}
        {templateType !== 'Unscheduled' && (
          <section className="flex flex-wrap items-end gap-3 border-t border-neutral-200 pt-4">
            <div className="w-36">
              <label
                htmlFor="rec-pay-interval-select"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Interval
              </label>
              <select
                id="rec-pay-interval-select"
                value={interval}
                onChange={(e) =>
                  setInterval(
                    e.target.value as 'Monthly' | 'Daily' | 'Weekly' | 'Yearly'
                  )
                }
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
              >
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>

            {interval === 'Monthly' && (
              <>
                <div className="w-28">
                  <select
                    aria-label="Frequency unit"
                    value={frequencyUnit}
                    onChange={(e) => setFrequencyUnit(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
                  >
                    <option value="day">day</option>
                    <option value="first">first</option>
                    <option value="second">second</option>
                    <option value="third">third</option>
                    <option value="fourth">fourth</option>
                    <option value="last">last</option>
                  </select>
                </div>

                <div className="w-24">
                  <select
                    aria-label="Day of month"
                    value={ordinalDay}
                    onChange={(e) => setOrdinalDay(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
                  >
                    {[
                      '1st',
                      '2nd',
                      '3rd',
                      '4th',
                      '5th',
                      '6th',
                      '7th',
                      '8th',
                      '9th',
                      '10th',
                      '15th',
                      '20th',
                      '28th',
                    ].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <span className="pb-2 text-[13px] text-neutral-600">of every</span>

            <div className="w-20">
              <input
                aria-label="Repeat every count"
                type="number"
                min="1"
                value={everyCount}
                onChange={(e) => setEveryCount(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <span className="pb-2 text-[13px] text-neutral-600">{intervalUnitLabel}</span>

            <div className="w-40">
              <label
                htmlFor="rec-pay-start-date"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Start date
              </label>
              <input
                id="rec-pay-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div className="w-36">
              <label
                htmlFor="rec-pay-end-select"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                End
              </label>
              <select
                id="rec-pay-end-select"
                value={endType}
                onChange={(e) =>
                  setEndType(e.target.value as 'None' | 'After' | 'By')
                }
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
              >
                <option value="None">None</option>
                <option value="After">After</option>
                <option value="By">By</option>
              </select>
            </div>

            {endType === 'After' && (
              <div className="flex items-end gap-2">
                <input
                  type="number"
                  min="1"
                  value={endOccurrences}
                  onChange={(e) => setEndOccurrences(e.target.value)}
                  className="h-9 w-20 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                />
                <span className="pb-2 text-[13px] text-neutral-600">occurrences</span>
              </div>
            )}

            {endType === 'By' && (
              <div className="w-40">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                />
              </div>
            )}
          </section>
        )}

        {/* Section 4: Billing Address */}
        {showBillingField && (
          <section className="border-t border-neutral-200 pt-4">
            <label
              htmlFor="rec-pay-billing-addr"
              className="mb-1.5 block text-[12px] font-medium text-neutral-700"
            >
              Billing Address
            </label>
            <textarea
              id="rec-pay-billing-addr"
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
              placeholder="Street, City, State, ZIP"
              className="h-20 w-full max-w-sm resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
            />
          </section>
        )}

        {/* Section 5: Payment method, Reference no., Deposit To */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:max-w-3xl">
          <div>
            <label
              htmlFor="rec-pay-method"
              className="mb-1.5 block text-[12px] font-medium text-neutral-700"
            >
              Payment method
            </label>
            <select
              id="rec-pay-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
            >
              <option value="">Choose payment method</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rec-pay-ref-no"
              className="mb-1.5 block text-[12px] font-medium text-neutral-700"
            >
              Reference no.
            </label>
            <input
              id="rec-pay-ref-no"
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. AUTOPAY-01"
              className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
            />
          </div>

          <div className="relative">
            <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
              Deposit To
            </label>
            <button
              type="button"
              onClick={() => setDepositDropdownOpen((o) => !o)}
              className="flex h-9 w-full items-center justify-between rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 hover:border-neutral-400"
            >
              <span className="truncate">{depositTo}</span>
              <ChevronDown className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
            </button>

            {depositDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setDepositDropdownOpen(false)}
                />
                <div className="absolute left-0 top-16 z-30 max-h-64 w-full min-w-[260px] overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                  {!addingAccount ? (
                    <button
                      type="button"
                      onClick={() => setAddingAccount(true)}
                      className="flex w-full items-center gap-1.5 border-b border-neutral-200 px-3 py-2 text-left text-[12.5px] font-medium text-blue-700 hover:bg-neutral-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add new</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 border-b border-neutral-200 p-2">
                      <input
                        type="text"
                        value={newAccountName}
                        onChange={(e) => setNewAccountName(e.target.value)}
                        placeholder="Account name"
                        className="h-7 flex-1 rounded border border-neutral-300 px-2 text-[12px] focus:border-emerald-800 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddAccount}
                        className="rounded bg-emerald-800 px-2 py-1 text-[11px] font-medium text-white"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  {chartAccounts.map((acct) => {
                    const isSelected = depositTo === acct.name;
                    return (
                      <button
                        key={acct.name}
                        type="button"
                        onClick={() => {
                          setDepositTo(acct.name);
                          setDepositDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-[12.5px] transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 font-medium text-emerald-900'
                            : 'text-neutral-900 hover:bg-neutral-50'
                        }`}
                      >
                        <span className="truncate">{acct.name}</span>
                        <span className="ml-2 shrink-0 text-[11px] text-neutral-500">
                          {acct.subtype}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Section 6: Recurring Payment Line Items Table */}
        <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  <th className="w-14 px-2 py-3 text-center" />
                  <th className="w-10 px-2 py-3 text-center">#</th>
                  <th className="w-56 px-3 py-3">PRODUCT/SERVICE</th>
                  <th className="px-3 py-3">DESCRIPTION</th>
                  <th className="w-24 px-3 py-3">QTY</th>
                  <th className="w-28 px-3 py-3">RATE</th>
                  <th className="w-32 px-3 py-3 text-right">AMOUNT</th>
                  <th className="w-14 px-2 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {lines.map((line, index) => {
                  const computed = computeLineAmount(line);
                  const displayAmt =
                    line.amountOverride !== null
                      ? line.amountOverride
                      : computed > 0
                        ? computed.toFixed(2)
                        : '';
                  return (
                    <tr key={line.id} className="group hover:bg-neutral-50/50">
                      <td className="px-2 py-2 text-center">
                        <div className="flex items-center justify-center gap-0.5 text-neutral-400">
                          <GripVertical className="h-3.5 w-3.5" />
                          <button
                            type="button"
                            onClick={() => moveLine(index, -1)}
                            disabled={index === 0}
                            aria-label="Move row up"
                            className="rounded p-0.5 hover:bg-neutral-200 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveLine(index, 1)}
                            disabled={index === lines.length - 1}
                            aria-label="Move row down"
                            className="rounded p-0.5 hover:bg-neutral-200 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center text-[12px] text-neutral-500 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          list="recurring-payment-presets"
                          value={line.item}
                          onChange={(e) => handlePresetPick(line.id, e.target.value)}
                          placeholder="Payment item or invoice"
                          className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] text-neutral-900 focus:border-neutral-300 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={line.description}
                          onChange={(e) =>
                            updateLine(line.id, { description: e.target.value })
                          }
                          placeholder="Payment description"
                          className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] text-neutral-700 focus:border-neutral-300 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={line.qty}
                          onChange={(e) =>
                            updateLine(line.id, {
                              qty: e.target.value,
                              amountOverride: null,
                            })
                          }
                          placeholder="0"
                          className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] tabular-nums focus:border-neutral-300 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.rate}
                          onChange={(e) =>
                            updateLine(line.id, {
                              rate: e.target.value,
                              amountOverride: null,
                            })
                          }
                          placeholder="0.00"
                          className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] tabular-nums focus:border-neutral-300 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={displayAmt}
                          onChange={(e) =>
                            updateLine(line.id, { amountOverride: e.target.value })
                          }
                          placeholder="0.00"
                          className="h-8 w-full rounded border border-transparent px-1.5 text-right text-[13px] font-medium tabular-nums focus:border-neutral-300 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setLines((prev) =>
                              prev.length > 1
                                ? prev.filter((l) => l.id !== line.id)
                                : [createBlankLine(1)]
                            )
                          }
                          aria-label={`Delete row ${index + 1}`}
                          className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <datalist id="recurring-payment-presets">
              {PAYMENT_LINE_PRESETS.map((p) => (
                <option key={p.name} value={p.name} />
              ))}
            </datalist>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 bg-neutral-50/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [...prev, createBlankLine(prev.length + 1)])
                }
                className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Add lines
              </button>
              <button
                type="button"
                onClick={() => setLines([createBlankLine(1), createBlankLine(2)])}
                className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Clear all lines
              </button>
            </div>
            <span className="text-[12px] text-neutral-500 tabular-nums">
              {lines.length} line{lines.length === 1 ? '' : 's'}
            </span>
          </div>
        </section>

        {/* Section 7: Bottom Messages & Summary Totals */}
        <section className="flex flex-col justify-between gap-8 lg:flex-row">
          <div className="flex-1 space-y-4">
            {showReceiptMessageField && (
              <div>
                <label
                  htmlFor="rec-pay-receipt-msg"
                  className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                >
                  Message displayed on sales receipt
                </label>
                <textarea
                  id="rec-pay-receipt-msg"
                  value={receiptMessage}
                  onChange={(e) => setReceiptMessage(e.target.value)}
                  className="h-20 w-full max-w-sm resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>
            )}

            {showStatementField && (
              <div>
                <label
                  htmlFor="rec-pay-statement-msg"
                  className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                >
                  Message displayed on statement
                </label>
                <textarea
                  id="rec-pay-statement-msg"
                  value={statementMessage}
                  onChange={(e) => setStatementMessage(e.target.value)}
                  className="h-20 w-full max-w-sm resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="w-full max-w-xs space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between py-1">
              <span className="text-neutral-600">Subtotal</span>
              <span className="font-medium text-neutral-950 tabular-nums">
                {formatMoney(subtotal)}
              </span>
            </div>

            <div className="relative text-right">
              <button
                type="button"
                onClick={() => setTaxMenuOpen((v) => !v)}
                className="text-[12px] font-medium text-blue-700 hover:underline"
              >
                {taxRate > 0
                  ? `Sales tax (${taxRate}%): ${formatMoney(taxAmount)}`
                  : 'Add sales tax'}
              </button>

              {taxMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setTaxMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-6 z-30 w-44 rounded-lg border border-neutral-200 bg-white p-1.5 shadow-xl text-left">
                    {[0, 5, 7.5, 8.25, 10].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => {
                          setTaxRate(rate);
                          setTaxMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-[12px] hover:bg-neutral-100"
                      >
                        <span>{rate === 0 ? 'No tax (0%)' : `${rate}%`}</span>
                        {taxRate === rate && <Check className="h-3.5 w-3.5 text-emerald-700" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-neutral-300 pt-2.5 font-medium text-neutral-950">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(total)}</span>
            </div>

            <div className="flex items-center justify-between py-1">
              <span className="text-neutral-600">Amount received</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amountReceivedOverride !== null ? amountReceivedOverride : total.toFixed(2)}
                onChange={(e) => setAmountReceivedOverride(e.target.value)}
                className="h-7 w-24 rounded border border-neutral-200 bg-white px-2 text-right text-[13px] font-medium tabular-nums focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between border-t-2 border-neutral-900 pt-2.5 text-[14px] font-semibold text-neutral-950">
              <span>Balance due</span>
              <span className="tabular-nums">{formatMoney(balanceDue)}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Footer Bar */}
      <footer className="sticky bottom-0 z-20 flex items-center justify-between border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="text-[13px] font-medium text-blue-700 hover:underline"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={() => setLayoutCustomizeOpen(true)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-600 hover:text-neutral-950"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
          <span>Customize</span>
        </button>

        <button
          type="button"
          onClick={handleSaveTemplate}
          className="h-9 rounded-lg bg-emerald-900 px-4 text-[13px] font-medium text-white transition-colors hover:bg-emerald-950 whitespace-nowrap"
        >
          Save template
        </button>
      </footer>

      {/* Customize Modal */}
      <AnimatePresence>
        {customizeOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCustomizeOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Customize template fields
                </h3>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2.5 py-4 text-[13px]">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showCcBcc}
                    onChange={(e) => setShowCcBcc(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-800"
                  />
                  <span>Show Cc / Bcc email fields</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showBillingField}
                    onChange={(e) => setShowBillingField(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-800"
                  />
                  <span>Show Billing Address field</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showReceiptMessageField}
                    onChange={(e) => setShowReceiptMessageField(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-800"
                  />
                  <span>Show sales receipt message field</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showStatementField}
                    onChange={(e) => setShowStatementField(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-800"
                  />
                  <span>Show statement message field</span>
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[13px] font-medium text-white"
                >
                  Done
                </button>
              </div>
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
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm space-y-3 rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Recurring Payment Guide
                </h3>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[12.5px] leading-relaxed text-neutral-600">
                Name your recurring payment template, set Scheduled, Reminder, or Unscheduled
                cadence, choose the customer, payment method, and Deposit To account, add
                payment line items, and click <strong>Save template</strong>.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[12.5px] font-medium text-white"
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
        docType="Recurring Payment"
        docNumber={templateName || 'Template'}
        recipientName={selectedCustomer?.displayName || 'Customer'}
        docDate={startDate}
        lines={lines.map((l) => ({
          title: l.item || 'Payment item',
          description: l.description,
          qty: Number(l.qty) || 1,
          rate: Number(l.rate) || 0,
          amount: computeLineAmount(l),
        }))}
        subtotal={subtotal}
        total={total}
      />
    </div>
  );
}
