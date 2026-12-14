'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  RotateCcw,
  MessageSquare,
  HelpCircle,
  X,
  ChevronDown,
  Paperclip,
  Printer,
  Search,
  Check,
  ShieldCheck,
  AlertCircle,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

interface AttachedFile {
  id: string;
  name: string;
  sizeLabel: string;
}

const EXISTING_ATTACHMENTS: AttachedFile[] = [
  { id: 'pay-att-1', name: 'customer-remittance-advice.pdf', sizeLabel: '142 KB' },
  { id: 'pay-att-2', name: 'ach-confirmation-nov.pdf', sizeLabel: '88 KB' },
];

const PAYMENT_METHODS = [
  'Cash',
  'Check',
  'Credit Card',
  'Debit Card',
  'ACH Transfer',
  'Wire Transfer',
  'Other',
];

const DEPOSIT_ACCOUNTS = [
  'Cash',
  'Operating Checking',
  'Undeposited Funds',
  'Savings Reserve',
];

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function RecordPaymentForm({
  initialCustomerId = '',
}: {
  initialCustomerId?: string;
}) {
  const router = useRouter();
  const { customers, invoices, payments, recordCustomerPayment, showToast } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCustomers = useMemo(
    () => customers.filter((c) => c.status === 'Active'),
    [customers]
  );

  const preselectedCustomer = useMemo(
    () => customers.find((c) => c.id === initialCustomerId),
    [customers, initialCustomerId]
  );

  const [customerId, setCustomerId] = useState<string>(preselectedCustomer?.id || '');
  const [linkedInvoiceNo, setLinkedInvoiceNo] = useState<string>('');
  const [paymentType, setPaymentType] = useState<'record' | 'charge'>('record');
  const [paymentDate, setPaymentDate] = useState<string>('2026-11-22');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [chargeChannel, setChargeChannel] = useState<'card' | 'ach'>('card');
  const [cardholderName, setCardholderName] = useState<string>('');
  const [accountLast4, setAccountLast4] = useState<string>('');
  const [depositTo, setDepositTo] = useState<string>('Cash');

  const [amountInput, setAmountInput] = useState<string>(
    preselectedCustomer && preselectedCustomer.openBalance > 0
      ? preselectedCustomer.openBalance.toFixed(2)
      : '0.00'
  );
  const [memo, setMemo] = useState<string>('');
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [showExisting, setShowExisting] = useState<boolean>(false);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [chargeHelpOpen, setChargeHelpOpen] = useState<boolean>(false);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [findInvoiceOpen, setFindInvoiceOpen] = useState<boolean>(false);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState<string>('');
  const [saveMenuOpen, setSaveMenuOpen] = useState<boolean>(false);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [feedbackOpen, setFeedbackOpen] = useState<boolean>(false);
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [privacyOpen, setPrivacyOpen] = useState<boolean>(false);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState<boolean>(false);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) || null,
    [customers, customerId]
  );

  const parsedAmount = useMemo(() => {
    const cleaned = amountInput.replace(/[^0-9.]/g, '');
    const n = parseFloat(cleaned);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [amountInput]);

  const customerOpenBalance = selectedCustomer ? selectedCustomer.openBalance : 0;
  const projectedRemainingBalance = Math.max(0, customerOpenBalance - parsedAmount);

  const searchableInvoices = useMemo(() => {
    const seededDefault = [
      {
        id: 'default-inv-1042',
        invoiceNo: 'PR-1042',
        customerName: 'Sample Customer',
        date: '2026-12-10',
        balanceDue:
          customers.find((c) => c.id === 'sample-customer')?.openBalance ?? 5.0,
      },
    ];
    const fromStore = invoices
      .filter((inv) => inv.balanceDue > 0)
      .map((inv) => ({
        id: inv.id,
        invoiceNo: inv.invoiceNo,
        customerName: inv.customerName || 'Customer',
        date: inv.invoiceDate,
        balanceDue: inv.balanceDue,
      }));
    const combined = [...fromStore, ...seededDefault];
    const q = invoiceSearchQuery.trim().toLowerCase();
    if (!q) return combined;
    return combined.filter(
      (item) =>
        item.invoiceNo.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q)
    );
  }, [invoices, customers, invoiceSearchQuery]);

  const handleCustomerChange = (nextId: string) => {
    setCustomerId(nextId);
    setLinkedInvoiceNo('');
    setValidationError(null);
    const match = customers.find((c) => c.id === nextId);
    if (match && match.openBalance > 0 && parsedAmount === 0) {
      setAmountInput(match.openBalance.toFixed(2));
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: AttachedFile[] = Array.from(files).map((f) => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: f.name,
      sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const resetForNext = () => {
    setCustomerId('');
    setLinkedInvoiceNo('');
    setReferenceNo('');
    setPaymentMethod('');
    setCardholderName('');
    setAccountLast4('');
    setAmountInput('0.00');
    setMemo('');
    setAttachments([]);
    setValidationError(null);
  };

  const handleSavePayment = (mode: 'keep' | 'new' | 'close') => {
    if (!selectedCustomer) {
      setValidationError('Choose a customer before recording this payment.');
      return;
    }
    if (parsedAmount <= 0) {
      setValidationError('Enter an amount received greater than $0.00.');
      return;
    }
    setValidationError(null);

    const resolvedMethod =
      paymentType === 'charge'
        ? chargeChannel === 'ach'
          ? 'ACH Bank Transfer'
          : 'Card Charge'
        : paymentMethod || 'Other';

    recordCustomerPayment({
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.displayName,
      invoiceNo: linkedInvoiceNo || undefined,
      paymentType,
      paymentDate,
      referenceNo: referenceNo.trim(),
      paymentMethod: resolvedMethod,
      depositTo,
      amount: parsedAmount,
      memo: memo.trim(),
      attachments,
    });

    if (mode === 'close') {
      router.push('/');
    } else if (mode === 'new') {
      resetForNext();
    } else {
      resetForNext();
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-white">
      {/* Top Form Header Bar */}
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              title="Recent payments"
              aria-label="Recent payments"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            {historyOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setHistoryOpen(false)}
                />
                <div className="absolute left-0 top-10 z-30 w-72 rounded-xl border border-neutral-200 bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-neutral-900">
                      Recent payments
                    </span>
                    <span className="text-[11px] text-neutral-400 tabular-nums">
                      {payments.length} recorded
                    </span>
                  </div>
                  {payments.length === 0 ? (
                    <p className="py-2 text-[12px] text-neutral-500">
                      No payments recorded in this session yet.
                    </p>
                  ) : (
                    <div className="max-h-52 space-y-1.5 overflow-y-auto">
                      {payments.slice(0, 6).map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg border border-neutral-100 bg-neutral-50/70 px-2.5 py-2 text-[12px]"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-neutral-900">
                              {p.customerName}
                            </div>
                            <div className="text-[11px] text-neutral-500 tabular-nums">
                              {p.paymentDate} · {p.paymentMethod}
                            </div>
                          </div>
                          <span className="ml-2 font-semibold text-emerald-700 tabular-nums shrink-0">
                            {formatMoney(p.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          <h1 className="text-[18px] font-semibold tracking-tight text-neutral-950">
            Receive Payment
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-[12.5px] text-neutral-600">
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-colors hover:bg-neutral-100 hover:text-neutral-950 whitespace-nowrap"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Feedback</span>
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            title="Help"
            aria-label="Help"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => router.push('/')}
            title="Close"
            aria-label="Close Receive Payment"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Scrollable Canvas */}
      <div className="mx-auto w-full max-w-[1360px] flex-1 space-y-6 px-4 py-6 sm:px-6">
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

        {/* Top Controls Row */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full sm:w-72">
                <label
                  htmlFor="payment-customer-select"
                  className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                >
                  Customer
                </label>
                <select
                  id="payment-customer-select"
                  value={customerId}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="">Choose a customer</option>
                  {activeCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayName}
                      {c.openBalance > 0 ? ` (${formatMoney(c.openBalance)} open)` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setFindInvoiceOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 text-[12.5px] font-medium text-neutral-800 transition-colors hover:border-neutral-400 hover:bg-neutral-50 whitespace-nowrap shrink-0"
              >
                <Search className="h-3.5 w-3.5 text-neutral-500" />
                <span>Find by invoice no.</span>
              </button>
            </div>

            {linkedInvoiceNo && (
              <div className="flex items-center gap-2 text-[12px] text-neutral-600">
                <span>Applying to Invoice #{linkedInvoiceNo}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setLinkedInvoiceNo('')}
                  className="font-medium text-blue-700 hover:underline"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <div className="sm:text-right">
            <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
              Amount Received
            </div>
            <div className="mt-0.5 text-3xl font-medium tracking-tight text-neutral-950 tabular-nums">
              {formatMoney(parsedAmount)}
            </div>
            <div className="mt-1.5 text-[12px] text-neutral-500 tabular-nums">
              <div>Customer balance</div>
              <div className="font-medium text-neutral-800">
                {formatMoney(customerOpenBalance)}
                {selectedCustomer && parsedAmount > 0 && customerOpenBalance > 0 && (
                  <span className="text-neutral-500">
                    {' '}
                    → {formatMoney(projectedRemainingBalance)} after payment
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Middle Grid: Record or charge (Left) + Amount (Right) */}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* Left Card: Record or charge */}
          <section className="flex flex-col rounded-xl border border-neutral-200 bg-white lg:col-span-7">
            <div className="border-b border-neutral-200 px-5 py-3.5 text-[13.5px] font-semibold text-neutral-900">
              Record or charge
            </div>

            <div className="flex-1 space-y-5 p-5">
              {/* Radio Options */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3.5 transition-colors hover:bg-neutral-50/70 has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-50/50">
                  <input
                    type="radio"
                    name="receivePaymentType"
                    checked={paymentType === 'record'}
                    onChange={() => setPaymentType('record')}
                    className="mt-0.5 h-4 w-4 cursor-pointer accent-emerald-800"
                  />
                  <div>
                    <div className="text-[13.5px] font-medium text-neutral-950">
                      Record payment
                    </div>
                    <div className="mt-0.5 text-[12px] text-neutral-500">
                      Received via check, cash, other
                    </div>
                  </div>
                </label>

                <div className="relative flex items-start gap-3 rounded-lg border border-neutral-200 p-3.5 transition-colors hover:bg-neutral-50/70 has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-50/50">
                  <input
                    type="radio"
                    id="chargeNewPaymentRadio"
                    name="receivePaymentType"
                    checked={paymentType === 'charge'}
                    onChange={() => setPaymentType('charge')}
                    className="mt-0.5 h-4 w-4 cursor-pointer accent-emerald-800"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="chargeNewPaymentRadio"
                        className="cursor-pointer text-[13.5px] font-medium text-neutral-950"
                      >
                        Charge new payment
                      </label>
                      <button
                        type="button"
                        onClick={() => setChargeHelpOpen((v) => !v)}
                        aria-label="About charging payments"
                        className="text-neutral-400 hover:text-neutral-700"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-0.5 text-[12px] text-neutral-500">
                      Process a card or ACH bank transfer
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {['VISA', 'MC', 'DISCOVER', 'BANK'].map((badge) => (
                        <span
                          key={badge}
                          className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-blue-800"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>

                    {chargeHelpOpen && (
                      <div className="mt-2.5 rounded-lg border border-neutral-200 bg-white p-2.5 text-[11.5px] text-neutral-600 shadow-sm">
                        Process instant credit/debit card or ACH settlements directly into your
                        selected deposit account.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Payment Detail Inputs */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:pl-7">
                <div>
                  <label
                    htmlFor="payment-date-input"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    Payment Date
                  </label>
                  <input
                    id="payment-date-input"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="payment-ref-input"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    Reference no.
                  </label>
                  <input
                    id="payment-ref-input"
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="Optional check or ref #"
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                {paymentType === 'record' ? (
                  <div>
                    <label
                      htmlFor="payment-method-select"
                      className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                    >
                      Payment method
                    </label>
                    <select
                      id="payment-method-select"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                    >
                      <option value="">Select method</option>
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="charge-channel-select"
                      className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                    >
                      Charge method
                    </label>
                    <select
                      id="charge-channel-select"
                      value={chargeChannel}
                      onChange={(e) =>
                        setChargeChannel(e.target.value === 'ach' ? 'ach' : 'card')
                      }
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                    >
                      <option value="card">Credit / Debit Card</option>
                      <option value="ach">ACH Bank Transfer</option>
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="deposit-to-select"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    Deposit To
                  </label>
                  <select
                    id="deposit-to-select"
                    value={depositTo}
                    onChange={(e) => setDepositTo(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  >
                    {DEPOSIT_ACCOUNTS.map((acct) => (
                      <option key={acct} value={acct}>
                        {acct}
                      </option>
                    ))}
                  </select>
                </div>

                {paymentType === 'charge' && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                        {chargeChannel === 'ach' ? 'Account holder name' : 'Cardholder name'}
                      </label>
                      <input
                        type="text"
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        placeholder={selectedCustomer?.displayName || 'Full name'}
                        className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                        {chargeChannel === 'ach' ? 'Account last 4' : 'Card last 4'}
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        value={accountLast4}
                        onChange={(e) =>
                          setAccountLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="4242"
                        className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Right Card: Amount */}
          <section className="flex flex-col rounded-xl border border-neutral-200 bg-white lg:col-span-5">
            <div className="border-b border-neutral-200 px-5 py-3.5 text-[13.5px] font-semibold text-neutral-900">
              Amount
            </div>

            <div className="flex flex-1 flex-col justify-between space-y-5 p-5">
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="amount-received-input"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    Amount received
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-neutral-500">
                      $
                    </span>
                    <input
                      id="amount-received-input"
                      type="text"
                      inputMode="decimal"
                      value={amountInput}
                      onChange={(e) => {
                        setValidationError(null);
                        setAmountInput(e.target.value.replace(/[^0-9.]/g, ''));
                      }}
                      onBlur={() => {
                        setAmountInput(parsedAmount.toFixed(2));
                      }}
                      className="h-10 w-full rounded-lg border border-neutral-300 bg-white pl-7 pr-3 text-[14px] font-medium text-neutral-950 tabular-nums focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                </div>

                {selectedCustomer && selectedCustomer.openBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmountInput(selectedCustomer.openBalance.toFixed(2))}
                    className="text-[12px] font-medium text-blue-700 hover:underline"
                  >
                    Apply full open balance ({formatMoney(selectedCustomer.openBalance)})
                  </button>
                )}
              </div>

              <div className="space-y-2 border-t border-neutral-100 pt-4 text-[12.5px]">
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Selected customer</span>
                  <span className="font-medium text-neutral-900">
                    {selectedCustomer ? selectedCustomer.displayName : 'None selected'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Current open balance</span>
                  <span className="tabular-nums font-medium text-neutral-900">
                    {formatMoney(customerOpenBalance)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Payment applying</span>
                  <span className="tabular-nums font-medium text-emerald-700">
                    {formatMoney(parsedAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-neutral-100 pt-2 font-semibold text-neutral-950">
                  <span>Remaining balance</span>
                  <span className="tabular-nums">{formatMoney(projectedRemainingBalance)}</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Bottom Section: Memo & Attachments */}
        <section className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <label
                htmlFor="payment-memo"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Memo
              </label>
              <textarea
                id="payment-memo"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="Note"
                className="h-24 w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-7">
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                Attachments
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFilePick}
                className="hidden"
              />
              <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50/40 px-4 py-6 text-center">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700 hover:underline"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Add attachment</span>
                </button>
                <div className="mt-1 text-[11.5px] text-neutral-500">Max file size: 20 MB</div>
              </div>

              {attachments.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {attachments.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50/60 px-3 py-1.5 text-[12px]"
                    >
                      <span className="truncate font-medium text-neutral-800">{file.name}</span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-neutral-500 tabular-nums">{file.sizeLabel}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((a) => a.id !== file.id))
                          }
                          aria-label={`Remove ${file.name}`}
                          className="text-neutral-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-2.5 text-center">
                <button
                  type="button"
                  onClick={() => setShowExisting((v) => !v)}
                  className="text-[12.5px] font-medium text-blue-700 hover:underline"
                >
                  {showExisting ? 'Hide existing' : 'Show existing'}
                </button>
              </div>

              {showExisting && (
                <div className="mt-2.5 rounded-lg border border-neutral-200 bg-neutral-50/50 p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-neutral-500 uppercase">
                    Existing workspace files
                  </div>
                  {EXISTING_ATTACHMENTS.map((file) => {
                    const alreadyAdded = attachments.some((a) => a.id === file.id);
                    return (
                      <div
                        key={file.id}
                        className="flex items-center justify-between text-[12px]"
                      >
                        <span className="text-neutral-700">
                          {file.name}{' '}
                          <span className="text-neutral-400 tabular-nums">({file.sizeLabel})</span>
                        </span>
                        <button
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => setAttachments((prev) => [...prev, file])}
                          className="font-medium text-blue-700 hover:underline disabled:text-neutral-400 disabled:no-underline"
                        >
                          {alreadyAdded ? 'Attached' : 'Attach'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Privacy Link */}
        <div className="pb-2 text-center">
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-[12.5px] font-medium text-blue-700 hover:underline"
          >
            Privacy
          </button>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="rounded-lg px-4 py-1.5 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 whitespace-nowrap"
        >
          Cancel
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-100 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-neutral-500" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() => setLayoutCustomizeOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-100 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
            <span>Customize</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSavePayment('keep')}
            className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 transition-colors hover:bg-neutral-50 whitespace-nowrap"
          >
            Record
          </button>

          <div className="relative flex items-center">
            <button
              type="button"
              onClick={() => handleSavePayment('close')}
              className="h-9 rounded-l-lg bg-emerald-800 px-4 text-[13px] font-medium text-white transition-colors hover:bg-emerald-900 whitespace-nowrap"
            >
              Record and close
            </button>
            <button
              type="button"
              onClick={() => setSaveMenuOpen((o) => !o)}
              aria-label="More record options"
              className="flex h-9 w-8 items-center justify-center rounded-r-lg border-l border-emerald-700 bg-emerald-800 text-white transition-colors hover:bg-emerald-900"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {saveMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setSaveMenuOpen(false)}
                />
                <div className="absolute bottom-11 right-0 z-30 w-44 rounded-xl border border-neutral-200 bg-white p-1 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setSaveMenuOpen(false);
                      handleSavePayment('close');
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-100"
                  >
                    <span>Record and close</span>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveMenuOpen(false);
                      handleSavePayment('new');
                    }}
                    className="flex w-full rounded-lg px-3 py-2 text-left text-[12.5px] text-neutral-700 hover:bg-neutral-100"
                  >
                    Record and new
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Find by Invoice No. Modal */}
      <AnimatePresence>
        {findInvoiceOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFindInvoiceOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Find by invoice number
                </h3>
                <button
                  type="button"
                  onClick={() => setFindInvoiceOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={invoiceSearchQuery}
                    onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                    placeholder="Enter invoice no. or customer name..."
                    className="h-9 w-full rounded-lg border border-neutral-200 pl-8 pr-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div className="max-h-60 divide-y divide-neutral-100 overflow-y-auto rounded-lg border border-neutral-200">
                  {searchableInvoices.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[12.5px] text-neutral-500">
                      No matching open invoices found.
                    </div>
                  ) : (
                    searchableInvoices.map((inv) => (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => {
                          const matchedCustomer = customers.find(
                            (c) =>
                              c.displayName.toLowerCase() === inv.customerName.toLowerCase()
                          );
                          if (matchedCustomer) {
                            setCustomerId(matchedCustomer.id);
                          }
                          setLinkedInvoiceNo(inv.invoiceNo);
                          setAmountInput(inv.balanceDue.toFixed(2));
                          setValidationError(null);
                          setFindInvoiceOpen(false);
                          showToast(`Loaded Invoice #${inv.invoiceNo}`);
                        }}
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[12.5px] transition-colors hover:bg-neutral-50"
                      >
                        <div>
                          <div className="font-semibold text-neutral-900 tabular-nums">
                            Invoice #{inv.invoiceNo}
                          </div>
                          <div className="text-[11.5px] text-neutral-500">
                            {inv.customerName} · {inv.date}
                          </div>
                        </div>
                        <span className="font-semibold text-neutral-900 tabular-nums">
                          {formatMoney(inv.balanceDue)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Print Preview Modal */}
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
              className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Payment Receipt Preview
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950">
                    {selectedCustomer ? selectedCustomer.displayName : 'Unassigned Customer'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="my-5 space-y-2.5 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Payment date</span>
                  <span className="font-medium tabular-nums">{paymentDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Method</span>
                  <span className="font-medium">
                    {paymentType === 'charge'
                      ? chargeChannel === 'ach'
                        ? 'ACH Bank Transfer'
                        : 'Card Charge'
                      : paymentMethod || 'Not selected'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Deposit to</span>
                  <span className="font-medium">{depositTo}</span>
                </div>
                {referenceNo && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Reference no.</span>
                    <span className="font-medium tabular-nums">{referenceNo}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold text-neutral-950">
                  <span>Amount received</span>
                  <span className="tabular-nums">{formatMoney(parsedAmount)}</span>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="rounded-lg border border-neutral-200 px-4 py-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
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
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">Send feedback</h3>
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
                  placeholder="Share suggestions for Receive Payment..."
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
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Receive Payment Guide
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
                Choose a customer or click <strong>Find by invoice no.</strong> to auto-fill open
                balances, select whether to record a received payment or charge a card/ACH transfer,
                and click <strong>Record and close</strong> to update customer balances and dashboard
                cash figures.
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
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl space-y-3"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <h3 className="text-[15px] font-semibold text-neutral-950">Privacy &amp; Security</h3>
              </div>
              <p className="text-[12.5px] leading-relaxed text-neutral-600">
                Payment records, attachments, and customer balance updates are stored locally in
                your workspace ledger session and never transmit sensitive card details externally.
              </p>
              <div className="flex justify-end">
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

      <CustomizeLayoutModal
        open={layoutCustomizeOpen}
        onClose={() => setLayoutCustomizeOpen(false)}
        docType="Payment"
        docNumber={referenceNo || linkedInvoiceNo || 'PMT-1'}
        recipientName={selectedCustomer?.displayName || 'Customer'}
        docDate={paymentDate}
        lines={[
          {
            title: linkedInvoiceNo
              ? `Payment for Invoice #${linkedInvoiceNo}`
              : 'Customer Payment',
            description: paymentMethod || 'Payment received',
            qty: 1,
            rate: parsedAmount,
            amount: parsedAmount,
          },
        ]}
        subtotal={parsedAmount}
        total={parsedAmount}
      />
    </div>
  );
}
