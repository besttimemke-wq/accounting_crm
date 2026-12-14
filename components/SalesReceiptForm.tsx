'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  RotateCcw,
  MessageSquare,
  Settings,
  HelpCircle,
  X,
  GripVertical,
  Trash2,
  Plus,
  ChevronDown,
  Printer,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

interface CustomerOption {
  id: string;
  name: string;
  email: string;
  address: string;
}

const CUSTOMERS: CustomerOption[] = [
  {
    id: 'cust-1',
    name: 'Walk Type customer 2026-12-13',
    email: 'walk.type.customer@example.com',
    address: '412 Market Street, Suite 300\nSan Francisco, CA 94105',
  },
  {
    id: 'cust-2',
    name: 'QA Gatepo',
    email: 'qa.gatepo.1797148174@example.com',
    address: '890 Harbor Way\nSeattle, WA 98101',
  },
  {
    id: 'cust-3',
    name: 'Northwind Studio LLC',
    email: 'billing@northwindstudio.com',
    address: '128 Mercer Street, Floor 4\nNew York, NY 10012',
  },
  {
    id: 'cust-4',
    name: 'Alder & Co. Retail',
    email: 'ap@alderretail.com',
    address: '740 Oakridge Blvd\nAustin, TX 78701',
  },
];

const PRODUCT_CATALOG = [
  { name: 'Design Consultation', desc: 'Hourly advisory & creative direction', rate: 150.0 },
  { name: 'Custom Retail Order', desc: 'Fulfilled retail merchandise', rate: 65.0 },
  { name: 'Packaging & Handling', desc: 'Standard fulfillment packaging', rate: 15.0 },
  { name: 'Monthly Retainer', desc: 'Ongoing workspace operations support', rate: 450.0 },
];

interface LineItem {
  id: string;
  product: string;
  description: string;
  qty: string;
  rate: string;
  amountOverride: string | null;
}

function createBlankLine(seed: number): LineItem {
  return {
    id: `line-${seed}-${Math.random().toString(36).slice(2, 6)}`,
    product: '',
    description: '',
    qty: '',
    rate: '',
    amountOverride: null,
  };
}

function computeLineAmount(item: LineItem): number {
  if (item.amountOverride !== null) {
    const parsed = parseFloat(item.amountOverride);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const q = parseFloat(item.qty);
  const r = parseFloat(item.rate);
  if (Number.isFinite(q) && Number.isFinite(r)) {
    return q * r;
  }
  return 0;
}

function formatMoney(n: number): string {
  return `$${n.toFixed(2)}`;
}

export default function SalesReceiptForm() {
  const router = useRouter();
  const { salesReceipts, recordSalesReceipt, showToast } = useWorkspace();

  const initialReceiptNo = String(1002 + salesReceipts.length);

  const [customerId, setCustomerId] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [sendLater, setSendLater] = useState<boolean>(false);
  const [receiptNo, setReceiptNo] = useState<string>(initialReceiptNo);
  const [paymentType, setPaymentType] = useState<'record' | 'charge'>('record');

  const [receiptDate, setReceiptDate] = useState<string>('2026-11-22');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [depositTo, setDepositTo] = useState<string>('Cash');
  const [cardholderName, setCardholderName] = useState<string>('');
  const [cardLast4, setCardLast4] = useState<string>('');
  const [billingAddress, setBillingAddress] = useState<string>('');

  const [lines, setLines] = useState<LineItem[]>(() => [
    createBlankLine(1),
    createBlankLine(2),
  ]);

  const [receiptMessage, setReceiptMessage] = useState<string>('');
  const [statementMessage, setStatementMessage] = useState<string>('');

  const [taxOpen, setTaxOpen] = useState<boolean>(false);
  const [taxRate, setTaxRate] = useState<number>(0);
  const [amountReceivedOverride, setAmountReceivedOverride] = useState<string | null>(null);

  // Utility Popovers / Modals
  const [showChargeHelp, setShowChargeHelp] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [recordMenuOpen, setRecordMenuOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  // Customize form visibility flags
  const [showRefField, setShowRefField] = useState(true);
  const [showSendLaterField, setShowSendLaterField] = useState(true);
  const [showStatementMsg, setShowStatementMsg] = useState(true);

  const subtotal = useMemo(() => {
    return lines.reduce((sum, item) => sum + computeLineAmount(item), 0);
  }, [lines]);

  const taxAmount = useMemo(() => {
    return subtotal * (taxRate / 100);
  }, [subtotal, taxRate]);

  const total = subtotal + taxAmount;

  const amountReceived = useMemo(() => {
    if (amountReceivedOverride !== null) {
      const parsed = parseFloat(amountReceivedOverride);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return total;
  }, [amountReceivedOverride, total]);

  const balanceDue = Math.max(0, total - amountReceived);

  const selectedCustomerName = useMemo(() => {
    const found = CUSTOMERS.find((c) => c.id === customerId);
    return found ? found.name : 'Walk-in customer';
  }, [customerId]);

  const handleSelectCustomer = (nextId: string) => {
    setCustomerId(nextId);
    const found = CUSTOMERS.find((c) => c.id === nextId);
    if (found) {
      setEmail(found.email);
      setBillingAddress(found.address);
    }
  };

  const updateLine = (id: string, patch: Partial<LineItem>) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;
        const next = { ...line, ...patch };
        if ('qty' in patch || 'rate' in patch) {
          next.amountOverride = null;
        }
        return next;
      })
    );
  };

  const handleSelectProductPreset = (id: string, productName: string) => {
    const preset = PRODUCT_CATALOG.find((p) => p.name === productName);
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;
        if (!preset) return { ...line, product: productName };
        return {
          ...line,
          product: preset.name,
          description: line.description || preset.desc,
          qty: line.qty || '1',
          rate: preset.rate.toFixed(2),
          amountOverride: null,
        };
      })
    );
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

  const resetForm = (incrementNumber = false) => {
    const nextNo = incrementNumber
      ? String((parseInt(receiptNo, 10) || 1002) + 1)
      : initialReceiptNo;
    setCustomerId('');
    setEmail('');
    setSendLater(false);
    setReceiptNo(nextNo);
    setReferenceNo('');
    setPaymentMethod('');
    setBillingAddress('');
    setLines([createBlankLine(1), createBlankLine(2)]);
    setReceiptMessage('');
    setStatementMessage('');
    setTaxRate(0);
    setTaxOpen(false);
    setAmountReceivedOverride(null);
  };

  const handleSaveReceipt = (mode: 'stay' | 'close' | 'new') => {
    if (total <= 0) {
      showToast('Add at least one line item with an amount above $0.00');
      return;
    }

    recordSalesReceipt({
      receiptNo: receiptNo.trim() || '1002',
      customerName: selectedCustomerName,
      email: email.trim(),
      date: receiptDate,
      paymentType,
      paymentMethod:
        paymentType === 'charge'
          ? 'Card / ACH'
          : paymentMethod || 'Cash',
      depositTo,
      total,
    });

    if (mode === 'close') {
      router.push('/');
    } else if (mode === 'new') {
      resetForm(true);
    } else {
      setReceiptNo(String((parseInt(receiptNo, 10) || 1002) + 1));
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
            <span className="font-medium text-neutral-900">Create sales receipt</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => resetForm(false)}
                title="Reset form"
                aria-label="Reset form"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                Sales Receipt # {receiptNo || '1002'}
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
                onClick={() => setCustomizeOpen(true)}
                title="Customize fields"
                aria-label="Customize fields"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
              >
                <Settings className="h-3.5 w-3.5" />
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

        {/* Help Banner Popover */}
        {helpOpen && (
          <div className="flex items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[12.5px] text-neutral-700">
            <div>
              <span className="font-semibold text-neutral-950">Sales Receipt Guide: </span>
              Use a sales receipt when your customer pays immediately at the time of sale. Recording
              this receipt automatically updates Paid, Deposited, Income, and Bank Register balances
              on your Dashboard.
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

        {/* White Paper Form Container */}
        <div className="rounded-xl border border-neutral-200 bg-white">
          {/* Top Form Section */}
          <div className="border-b border-neutral-200 p-5 sm:p-6 space-y-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:max-w-4xl">
                {/* Customer */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="sr-customer"
                    className="block text-[12px] font-medium text-neutral-700"
                  >
                    Customer
                  </label>
                  <select
                    id="sr-customer"
                    value={customerId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  >
                    <option value="">Choose a customer</option>
                    {CUSTOMERS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Email + Send later */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="sr-email"
                    className="block text-[12px] font-medium text-neutral-700"
                  >
                    Email
                  </label>
                  <input
                    id="sr-email"
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (Separate emails with a comma)"
                    className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                  />
                  {showSendLaterField && (
                    <label className="inline-flex cursor-pointer items-center gap-2 pt-0.5 text-[12px] text-neutral-700">
                      <input
                        type="checkbox"
                        checked={sendLater}
                        onChange={(e) => setSendLater(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-neutral-300 accent-neutral-900"
                      />
                      <span>Send later</span>
                    </label>
                  )}
                </div>

                {/* Sales Receipt no. */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="sr-number"
                    className="block text-[12px] font-medium text-neutral-700"
                  >
                    Sales Receipt no.
                  </label>
                  <input
                    id="sr-number"
                    type="text"
                    value={receiptNo}
                    onChange={(e) => setReceiptNo(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* Top-Right Amount Display */}
              <div className="flex flex-row items-baseline justify-between border-t border-neutral-100 pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0 lg:text-right shrink-0">
                <span className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  Amount
                </span>
                <span className="text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                  {formatMoney(total)}
                </span>
              </div>
            </div>

            {/* Middle Grid: Record or Charge + Addresses */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Card: Record or charge */}
              <div className="rounded-xl border border-neutral-200 bg-white lg:col-span-7">
                <div className="flex items-center gap-2 border-b border-neutral-200 px-5 py-3.5">
                  <span className="text-[13.5px] font-semibold text-neutral-900">
                    Record or charge
                  </span>
                  <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide text-white uppercase">
                    NEW
                  </span>
                </div>

                <div className="p-5 space-y-5">
                  {/* Radio Option Row */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3 transition-colors hover:bg-neutral-50/70 has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-50/40">
                      <input
                        type="radio"
                        name="paymentType"
                        checked={paymentType === 'record'}
                        onChange={() => setPaymentType('record')}
                        className="mt-0.5 h-4 w-4 accent-emerald-800 cursor-pointer"
                      />
                      <div>
                        <div className="text-[13px] font-semibold text-neutral-900">
                          Record payment
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-neutral-500">
                          Received via check, cash, other
                        </div>
                      </div>
                    </label>

                    <div className="relative flex items-start gap-3 rounded-lg border border-neutral-200 p-3 transition-colors hover:bg-neutral-50/70 has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-50/40">
                      <input
                        type="radio"
                        id="chargePaymentRadio"
                        name="paymentType"
                        checked={paymentType === 'charge'}
                        onChange={() => setPaymentType('charge')}
                        className="mt-0.5 h-4 w-4 accent-emerald-800 cursor-pointer"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor="chargePaymentRadio"
                            className="cursor-pointer text-[13px] font-semibold text-neutral-900"
                          >
                            Charge new payment
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowChargeHelp((v) => !v)}
                            aria-label="About charging payments"
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-neutral-300 text-[10px] text-neutral-500 hover:border-neutral-600 hover:text-neutral-900"
                          >
                            ?
                          </button>
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-neutral-500">
                          Process a card or ACH bank transfer
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {['VISA', 'MC', 'AMEX', 'BANK'].map((net) => (
                            <span
                              key={net}
                              className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-blue-700"
                            >
                              {net}
                            </span>
                          ))}
                        </div>
                      </div>

                      {showChargeHelp && (
                        <div className="absolute right-2 top-11 z-20 w-60 rounded-lg border border-neutral-200 bg-white p-3 text-[11.5px] text-neutral-600 shadow-lg">
                          Directly process credit card or ACH bank payments and deposit funds into
                          your selected register.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Inputs Grid */}
                  {paymentType === 'record' ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="sr-date"
                          className="block text-[12px] font-medium text-neutral-700"
                        >
                          Sales Receipt Date
                        </label>
                        <input
                          id="sr-date"
                          type="date"
                          value={receiptDate}
                          onChange={(e) => setReceiptDate(e.target.value)}
                          className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                        />
                      </div>

                      {showRefField && (
                        <div className="space-y-1.5">
                          <label
                            htmlFor="sr-ref"
                            className="block text-[12px] font-medium text-neutral-700"
                          >
                            Reference no.
                          </label>
                          <input
                            id="sr-ref"
                            type="text"
                            value={referenceNo}
                            onChange={(e) => setReferenceNo(e.target.value)}
                            placeholder="Optional check or ref #"
                            className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label
                          htmlFor="sr-method"
                          className="block text-[12px] font-medium text-neutral-700"
                        >
                          Payment method
                        </label>
                        <select
                          id="sr-method"
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                        >
                          <option value="">Select method</option>
                          <option value="Cash">Cash</option>
                          <option value="Check">Check</option>
                          <option value="Credit Card">Credit Card</option>
                          <option value="ACH Bank Transfer">ACH Bank Transfer</option>
                          <option value="Wire Transfer">Wire Transfer</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="sr-deposit"
                          className="block text-[12px] font-medium text-neutral-700"
                        >
                          Deposit To
                        </label>
                        <select
                          id="sr-deposit"
                          value={depositTo}
                          onChange={(e) => setDepositTo(e.target.value)}
                          className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                        >
                          <option value="Cash">Cash</option>
                          <option value="Operating Checking">Operating Checking</option>
                          <option value="Undeposited Funds">Undeposited Funds</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block text-[12px] font-medium text-neutral-700">
                          Cardholder / Account Name
                        </label>
                        <input
                          type="text"
                          value={cardholderName}
                          onChange={(e) => setCardholderName(e.target.value)}
                          placeholder="Name on card or bank account"
                          className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[12px] font-medium text-neutral-700">
                          Card / ACH Last 4
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          value={cardLast4}
                          onChange={(e) => setCardLast4(e.target.value)}
                          placeholder="e.g. 4242"
                          className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[12px] font-medium text-neutral-700">
                          Sales Receipt Date
                        </label>
                        <input
                          type="date"
                          value={receiptDate}
                          onChange={(e) => setReceiptDate(e.target.value)}
                          className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[12px] font-medium text-neutral-700">
                          Deposit To
                        </label>
                        <select
                          value={depositTo}
                          onChange={(e) => setDepositTo(e.target.value)}
                          className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                        >
                          <option value="Cash">Cash</option>
                          <option value="Operating Checking">Operating Checking</option>
                          <option value="Undeposited Funds">Undeposited Funds</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Card: Addresses */}
              <div className="flex flex-col rounded-xl border border-neutral-200 bg-white lg:col-span-5">
                <div className="border-b border-neutral-200 px-5 py-3.5 text-[13.5px] font-semibold text-neutral-900">
                  Addresses
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <label
                    htmlFor="sr-address"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    Billing Address
                  </label>
                  <textarea
                    id="sr-address"
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    placeholder="Street address, city, state, postal code"
                    className="min-h-[120px] flex-1 w-full resize-y rounded-lg border border-neutral-200 bg-white p-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Line Items Section */}
          <div className="p-5 sm:p-6">
            <div className="overflow-x-auto rounded-lg border border-neutral-200">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    <th className="w-12 px-2 py-2.5 text-center" aria-label="Reorder" />
                    <th className="w-10 px-2 py-2.5 text-center">#</th>
                    <th className="w-[28%] px-3 py-2.5">Product / Service</th>
                    <th className="w-[30%] px-3 py-2.5">Description</th>
                    <th className="w-[10%] px-3 py-2.5 text-right">Qty</th>
                    <th className="w-[12%] px-3 py-2.5 text-right">Rate</th>
                    <th className="w-[12%] px-3 py-2.5 text-right">Amount</th>
                    <th className="w-10 px-2 py-2.5" aria-label="Delete" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[13px]">
                  {lines.map((line, index) => {
                    const rowAmount = computeLineAmount(line);
                    const displayAmount =
                      line.amountOverride !== null
                        ? line.amountOverride
                        : rowAmount > 0
                          ? rowAmount.toFixed(2)
                          : '';

                    return (
                      <tr key={line.id} className="group hover:bg-neutral-50/50">
                        <td className="px-1 py-1 text-center">
                          <div className="flex items-center justify-center gap-0.5 text-neutral-300 group-hover:text-neutral-500">
                            <GripVertical className="h-3.5 w-3.5" />
                            <div className="flex flex-col">
                              <button
                                type="button"
                                onClick={() => moveLine(index, -1)}
                                disabled={index === 0}
                                aria-label="Move line up"
                                className="hover:text-neutral-900 disabled:opacity-25"
                              >
                                <ArrowUp className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveLine(index, 1)}
                                disabled={index === lines.length - 1}
                                aria-label="Move line down"
                                className="hover:text-neutral-900 disabled:opacity-25"
                              >
                                <ArrowDown className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-1 text-center text-[12px] text-neutral-500 tabular-nums">
                          {index + 1}
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            list="product-presets"
                            value={line.product}
                            onChange={(e) => handleSelectProductPreset(line.id, e.target.value)}
                            placeholder="Select or enter item"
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
                            step="any"
                            min="0"
                            value={line.qty}
                            onChange={(e) => updateLine(line.id, { qty: e.target.value })}
                            placeholder="0"
                            className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-right text-[13px] text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.rate}
                            onChange={(e) => updateLine(line.id, { rate: e.target.value })}
                            placeholder="0.00"
                            className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-right text-[13px] text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={displayAmount}
                            onChange={(e) =>
                              updateLine(line.id, { amountOverride: e.target.value })
                            }
                            placeholder="0.00"
                            className="h-9 w-full rounded-md border border-transparent bg-transparent px-2.5 text-right text-[13px] font-medium text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-1 text-center">
                          <button
                            type="button"
                            onClick={() => removeLine(line.id)}
                            aria-label={`Remove line ${index + 1}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <datalist id="product-presets">
                {PRODUCT_CATALOG.map((p) => (
                  <option key={p.name} value={p.name} />
                ))}
              </datalist>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLines((prev) => [...prev, createBlankLine(prev.length + 1)])}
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

            {/* Bottom Layout: Messages Left, Totals Right */}
            <div className="mt-8 flex flex-col gap-8 border-t border-neutral-100 pt-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="w-full max-w-md space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="sr-msg-receipt"
                    className="block text-[12px] font-medium text-neutral-700"
                  >
                    Message displayed on sales receipt
                  </label>
                  <textarea
                    id="sr-msg-receipt"
                    value={receiptMessage}
                    onChange={(e) => setReceiptMessage(e.target.value)}
                    placeholder="Thank you for your business"
                    className="h-20 w-full resize-y rounded-lg border border-neutral-200 bg-white p-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                {showStatementMsg && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="sr-msg-statement"
                      className="block text-[12px] font-medium text-neutral-700"
                    >
                      Message displayed on statement
                    </label>
                    <textarea
                      id="sr-msg-statement"
                      value={statementMessage}
                      onChange={(e) => setStatementMessage(e.target.value)}
                      className="h-20 w-full resize-y rounded-lg border border-neutral-200 bg-white p-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="w-full lg:w-80 space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600">Subtotal</span>
                  <span className="font-medium text-neutral-900 tabular-nums">
                    {formatMoney(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-end">
                  {!taxOpen ? (
                    <button
                      type="button"
                      onClick={() => {
                        setTaxOpen(true);
                        if (taxRate === 0) setTaxRate(8.25);
                      }}
                      className="text-[12px] font-medium text-blue-700 hover:underline"
                    >
                      Add sales tax
                    </button>
                  ) : (
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-neutral-600">Sales tax</span>
                        <select
                          value={taxRate}
                          onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                          aria-label="Sales tax rate"
                          className="h-7 rounded border border-neutral-200 bg-white px-1.5 text-[12px] tabular-nums"
                        >
                          <option value={0}>0%</option>
                          <option value={5}>5%</option>
                          <option value={7.25}>7.25%</option>
                          <option value={8.25}>8.25%</option>
                          <option value={10}>10%</option>
                        </select>
                      </div>
                      <span className="font-medium text-neutral-900 tabular-nums">
                        {formatMoney(taxAmount)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5 pt-1 text-[14px] font-semibold text-neutral-950">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMoney(total)}</span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-neutral-600">Amount received</span>
                  <span className="font-medium text-neutral-900 tabular-nums">
                    {formatMoney(amountReceived)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 text-[14px] font-semibold text-neutral-950">
                  <span>Balance due</span>
                  <span className="tabular-nums">{formatMoney(balanceDue)}</span>
                </div>
              </div>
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
            className="inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
          >
            Cancel
          </button>

          <div className="flex items-center gap-4 text-[13px] font-medium text-neutral-700">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-neutral-950 hover:underline whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 text-neutral-500" />
              <span>Print or Preview</span>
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

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSaveReceipt('stay')}
              className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap"
            >
              Record
            </button>

            <div className="relative inline-flex rounded-lg bg-emerald-800 text-white shadow-xs">
              <button
                type="button"
                onClick={() => handleSaveReceipt('close')}
                className="inline-flex h-9 items-center rounded-l-lg px-4 text-[13px] font-medium transition-colors hover:bg-emerald-900 whitespace-nowrap"
              >
                Record and close
              </button>
              <button
                type="button"
                onClick={() => setRecordMenuOpen((o) => !o)}
                aria-label="More record options"
                className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 px-2 transition-colors hover:bg-emerald-900"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {recordMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setRecordMenuOpen(false)}
                  />
                  <div className="absolute bottom-11 right-0 z-30 w-44 rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setRecordMenuOpen(false);
                        handleSaveReceipt('close');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                    >
                      <span>Record and close</span>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecordMenuOpen(false);
                        handleSaveReceipt('new');
                      }}
                      className="flex w-full items-center rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                    >
                      Record and new
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Print / Preview Modal */}
      <AnimatePresence>
        {previewOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewOpen(false)}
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
                    Print Preview
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950 tabular-nums">
                    Sales Receipt #{receiptNo}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="my-5 space-y-4 text-[13px]">
                <div className="flex justify-between">
                  <div>
                    <div className="text-xs text-neutral-500">Customer</div>
                    <div className="font-semibold text-neutral-900">{selectedCustomerName}</div>
                    {email && <div className="text-xs text-neutral-600">{email}</div>}
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-xs text-neutral-500">Date</div>
                    <div className="font-medium text-neutral-900">{receiptDate}</div>
                    <div className="text-xs text-neutral-500">Deposit to: {depositTo}</div>
                  </div>
                </div>

                <div className="rounded-lg border border-neutral-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 text-neutral-500">
                      <tr>
                        <th className="px-3 py-2">Item</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {lines.map((l) => (
                        <tr key={l.id}>
                          <td className="px-3 py-2 font-medium text-neutral-900">
                            {l.product || l.description || 'Untitled item'}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{l.qty || '—'}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {l.rate ? `$${parseFloat(l.rate).toFixed(2)}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-medium tabular-nums">
                            {formatMoney(computeLineAmount(l))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <div className="w-52 space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between text-neutral-600">
                      <span>Subtotal</span>
                      <span>{formatMoney(subtotal)}</span>
                    </div>
                    {taxRate > 0 && (
                      <div className="flex justify-between text-neutral-600">
                        <span>Tax ({taxRate}%)</span>
                        <span>{formatMoney(taxAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-neutral-200 pt-1.5 text-sm font-semibold text-neutral-950">
                      <span>Total</span>
                      <span>{formatMoney(total)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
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

      {/* Customize Receipt Fields Modal */}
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
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Customize receipt fields
                </h3>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="py-4 space-y-2.5 text-[13px]">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showSendLaterField}
                    onChange={(e) => setShowSendLaterField(e.target.checked)}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                  <span>Show &ldquo;Send later&rdquo; email option</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showRefField}
                    onChange={(e) => setShowRefField(e.target.checked)}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                  <span>Show Reference no. field</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showStatementMsg}
                    onChange={(e) => setShowStatementMsg(e.target.checked)}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                  <span>Show statement message field</span>
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[13px] font-medium text-white hover:bg-neutral-800"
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
                  placeholder="Share suggestions for the Sales Receipt workflow..."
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
        docType="Sales Receipt"
        docNumber={receiptNo}
        recipientName={selectedCustomerName}
        docDate={receiptDate}
        lines={lines.map((l) => ({
          title: l.product || 'Item',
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
