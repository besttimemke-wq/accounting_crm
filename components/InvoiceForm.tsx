'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Settings,
  Compass,
  MessageSquare,
  X,
  ChevronDown,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Paperclip,
  Printer,
  Download,
  Check,
  Eye,
  EyeOff,
  Mail,
  Send,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

type InvoiceViewMode = 'edit' | 'email' | 'pdf';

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

const PRODUCT_PRESETS = [
  { name: 'Managed Workspace Retainer', desc: 'Monthly platform & bookkeeping services', rate: 450.0 },
  { name: 'Advisory & Architecture', desc: 'Hourly engineering & systems consulting', rate: 175.0 },
  { name: 'Custom Retail Order', desc: 'Batch fulfillment & packaging', rate: 85.0 },
  { name: 'Onboarding Setup Fee', desc: 'Initial workspace configuration', rate: 250.0 },
];

const BUSINESS_ENTITIES = [
  { id: 'managekube', name: 'ManageKube LLC', email: 'billing@managekube.com' },
  { id: 'unsaid', name: 'Unsaid Workspace', email: 'accounts@unsaid.io' },
  { id: 'unsaid-eu', name: 'Unsaid EU GmbH', email: 'eu-billing@unsaid.io' },
];

interface InvoiceLine {
  id: string;
  product: string;
  description: string;
  qty: string;
  rate: string;
  amountOverride: string | null;
}

interface AttachedFile {
  id: string;
  name: string;
  sizeLabel: string;
}

function createBlankLine(seed: number): InvoiceLine {
  return {
    id: `inv-line-${seed}-${Math.random().toString(36).slice(2, 6)}`,
    product: '',
    description: '',
    qty: '',
    rate: '',
    amountOverride: null,
  };
}

function computeLineAmount(line: InvoiceLine): number {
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

function addDays(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return d.toISOString().slice(0, 10);
}

function getDaysForTerms(terms: string): number {
  if (terms === 'Due on receipt') return 0;
  if (terms === 'Net 15') return 15;
  if (terms === 'Net 30') return 30;
  if (terms === 'Net 60') return 60;
  return 30;
}

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function InvoiceForm() {
  const router = useRouter();
  const { invoices, recordInvoice, showToast } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialInvoiceNo = String(1023 + invoices.length);

  const [viewMode, setViewMode] = useState<InvoiceViewMode>('edit');
  const [businessEntity, setBusinessEntity] = useState(BUSINESS_ENTITIES[0]);
  const [businessMenuOpen, setBusinessMenuOpen] = useState(false);

  const [customerId, setCustomerId] = useState<string>('');
  const [customerMenuOpen, setCustomerMenuOpen] = useState(false);
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [billingAddress, setBillingAddress] = useState<string>('');

  const [invoiceNo, setInvoiceNo] = useState<string>(initialInvoiceNo);
  const [terms, setTerms] = useState<string>('Net 30');
  const [invoiceDate, setInvoiceDate] = useState<string>('2026-11-22');
  const [dueDate, setDueDate] = useState<string>('2026-12-22');

  const [hideBalanceOnCustomerCopy, setHideBalanceOnCustomerCopy] = useState<boolean>(true);
  const [lines, setLines] = useState<InvoiceLine[]>(() => [createBlankLine(1)]);

  const [paymentInstructions, setPaymentInstructions] = useState<string>('');
  const [noteToCustomer, setNoteToCustomer] = useState<string>('');
  const [statementMemo, setStatementMemo] = useState<string>('');
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);

  // Totals adjustments
  const [showDepositInput, setShowDepositInput] = useState<boolean>(false);
  const [depositInput, setDepositInput] = useState<string>('0.00');
  const [showEditTotals, setShowEditTotals] = useState<boolean>(false);
  const [discountPercent, setDiscountPercent] = useState<string>('0');
  const [taxPercent, setTaxPercent] = useState<string>('0');

  // Menus, validation & modals
  const [validationError, setValidationError] = useState<string | null>(null);
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [sendMenuOpen, setSendMenuOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [paymentsModalOpen, setPaymentsModalOpen] = useState(false);
  const [printDownloadOpen, setPrintDownloadOpen] = useState(false);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendAfterNavMode, setSendAfterNavMode] = useState<'close' | 'new'>('close');
  const [sendSubject, setSendSubject] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  // Manage toggles
  const [showStatementMemoField, setShowStatementMemoField] = useState(true);
  const [showPaymentLogos, setShowPaymentLogos] = useState(true);

  const selectedCustomer = useMemo(
    () => CUSTOMERS.find((c) => c.id === customerId) || null,
    [customerId]
  );

  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + computeLineAmount(l), 0),
    [lines]
  );

  const discountAmount = useMemo(() => {
    const pct = Math.max(0, Math.min(100, parseFloat(discountPercent) || 0));
    return subtotal * (pct / 100);
  }, [subtotal, discountPercent]);

  const taxAmount = useMemo(() => {
    const pct = Math.max(0, parseFloat(taxPercent) || 0);
    return Math.max(0, subtotal - discountAmount) * (pct / 100);
  }, [subtotal, discountAmount, taxPercent]);

  const invoiceTotal = Math.max(0, subtotal - discountAmount + taxAmount);

  const depositAmount = useMemo(() => {
    if (!showDepositInput) return 0;
    const val = parseFloat(depositInput) || 0;
    return Math.max(0, Math.min(invoiceTotal, val));
  }, [showDepositInput, depositInput, invoiceTotal]);

  const balanceDue = Math.max(0, invoiceTotal - depositAmount);

  const handleSelectCustomer = (c: CustomerOption) => {
    setCustomerId(c.id);
    setCustomerEmail(c.email);
    setBillingAddress(c.address);
    setCustomerMenuOpen(false);
    setValidationError(null);
  };

  const handleTermsChange = (nextTerms: string) => {
    setTerms(nextTerms);
    setDueDate(addDays(invoiceDate, getDaysForTerms(nextTerms)));
  };

  const handleInvoiceDateChange = (nextDate: string) => {
    setInvoiceDate(nextDate);
    setDueDate(addDays(nextDate, getDaysForTerms(terms)));
  };

  const updateLine = (id: string, patch: Partial<InvoiceLine>) => {
    setValidationError(null);
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch };
        if ('qty' in patch || 'rate' in patch) {
          next.amountOverride = null;
        }
        return next;
      })
    );
  };

  const addPresetLine = (preset?: (typeof PRODUCT_PRESETS)[number]) => {
    setValidationError(null);
    const newLine: InvoiceLine = preset
      ? {
          id: `inv-line-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          product: preset.name,
          description: preset.desc,
          qty: '1',
          rate: preset.rate.toFixed(2),
          amountOverride: null,
        }
      : createBlankLine(lines.length + 1);

    setLines((prev) => {
      if (
        preset &&
        prev.length === 1 &&
        !prev[0].product &&
        !prev[0].description &&
        !prev[0].qty &&
        !prev[0].rate
      ) {
        return [newLine];
      }
      return [...prev, newLine];
    });
    setProductMenuOpen(false);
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
      id: `inv-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: f.name,
      sizeLabel:
        f.size > 1024 * 1024
          ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const resetForm = (incrementNumber = false) => {
    setCustomerId('');
    setCustomerEmail('');
    setBillingAddress('');
    setInvoiceNo(
      incrementNumber
        ? String((parseInt(invoiceNo, 10) || 1023) + 1)
        : initialInvoiceNo
    );
    setLines([createBlankLine(1)]);
    setPaymentInstructions('');
    setNoteToCustomer('');
    setStatementMemo('');
    setAttachments([]);
    setShowDepositInput(false);
    setDepositInput('0.00');
    setDiscountPercent('0');
    setTaxPercent('0');
    setValidationError(null);
  };

  const validateBeforeSave = (): boolean => {
    if (invoiceTotal <= 0) {
      setValidationError(
        'Enter at least one product or service line with an amount greater than $0.00 before saving.'
      );
      return false;
    }
    setValidationError(null);
    return true;
  };

  const handleSaveDraft = (navMode: 'stay' | 'close') => {
    if (!validateBeforeSave()) return;
    recordInvoice({
      invoiceNo: invoiceNo.trim() || '1023',
      customerName: selectedCustomer?.name || 'Walk-in customer',
      email: customerEmail.trim(),
      terms,
      invoiceDate,
      dueDate,
      total: invoiceTotal,
      depositAmount,
      balanceDue,
      status: 'draft',
    });

    if (navMode === 'close') {
      router.push('/');
    } else {
      setInvoiceNo(String((parseInt(invoiceNo, 10) || 1023) + 1));
    }
  };

  const handleOpenSendModal = (navMode: 'close' | 'new') => {
    if (!validateBeforeSave()) return;
    setSendAfterNavMode(navMode);
    setSendSubject(`Invoice #${invoiceNo} from ${businessEntity.name}`);
    setSendMessage(
      noteToCustomer ||
        `Hello ${selectedCustomer?.name || 'there'},\n\nPlease find attached Invoice #${invoiceNo} (${terms}), due ${dueDate}, for ${formatMoney(balanceDue)}.`
    );
    setSendModalOpen(true);
  };

  const handleConfirmSend = (e: React.FormEvent) => {
    e.preventDefault();
    recordInvoice({
      invoiceNo: invoiceNo.trim() || '1023',
      customerName: selectedCustomer?.name || 'Walk-in customer',
      email: customerEmail.trim(),
      terms,
      invoiceDate,
      dueDate,
      total: invoiceTotal,
      depositAmount,
      balanceDue,
      status: 'sent',
    });
    setSendModalOpen(false);

    if (sendAfterNavMode === 'close') {
      router.push('/');
    } else {
      resetForm(true);
    }
  };

  const handleDownloadInvoice = () => {
    const linesText = lines
      .filter((l) => l.product || l.description || computeLineAmount(l) > 0)
      .map(
        (l, idx) =>
          `<tr>
            <td style="padding:8px;border-bottom:1px solid #eee;">${idx + 1}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;">${l.product || 'Item'}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;">${l.description || ''}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${l.qty || '1'}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${l.rate ? `$${parseFloat(l.rate).toFixed(2)}` : '—'}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${formatMoney(computeLineAmount(l))}</td>
          </tr>`
      )
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Invoice #${invoiceNo}</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px;color:#111;max-width:820px;margin:0 auto;">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #e5e7eb;padding-bottom:20px;margin-bottom:24px;">
    <div>
      <h1 style="margin:0 0 6px 0;font-size:22px;">Invoice #${invoiceNo}</h1>
      <div style="font-size:13px;color:#555;">From: ${businessEntity.name}</div>
    </div>
    <div style="text-align:right;font-size:13px;">
      <div><strong>Invoice date:</strong> ${invoiceDate}</div>
      <div><strong>Due date:</strong> ${dueDate} (${terms})</div>
      <div style="margin-top:8px;font-size:18px;"><strong>Balance due: ${formatMoney(balanceDue)}</strong></div>
    </div>
  </div>
  <div style="margin-bottom:24px;font-size:13px;">
    <strong>Bill To:</strong><br/>
    ${selectedCustomer?.name || 'Walk-in customer'}<br/>
    ${customerEmail ? `${customerEmail}<br/>` : ''}
    ${billingAddress ? billingAddress.replace(/\n/g, '<br/>') : ''}
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:24px;">
    <thead>
      <tr style="background:#f9fafb;border-bottom:1px solid #d1d5db;text-align:left;">
        <th style="padding:8px;">#</th>
        <th style="padding:8px;">Product/Service</th>
        <th style="padding:8px;">Description</th>
        <th style="padding:8px;text-align:right;">Qty</th>
        <th style="padding:8px;text-align:right;">Rate</th>
        <th style="padding:8px;text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${linesText || '<tr><td colspan="6" style="padding:12px;color:#777;">No line items</td></tr>'}</tbody>
  </table>
  <div style="display:flex;justify-content:flex-end;">
    <div style="width:260px;font-size:13px;">
      <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Subtotal</span><span>${formatMoney(subtotal)}</span></div>
      ${discountAmount > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Discount</span><span>-${formatMoney(discountAmount)}</span></div>` : ''}
      ${taxAmount > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Sales tax</span><span>${formatMoney(taxAmount)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid #d1d5db;font-weight:700;"><span>Invoice total</span><span>${formatMoney(invoiceTotal)}</span></div>
      ${depositAmount > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Deposit</span><span>-${formatMoney(depositAmount)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-weight:700;"><span>Balance due</span><span>${formatMoney(balanceDue)}</span></div>
    </div>
  </div>
  ${noteToCustomer ? `<p style="margin-top:24px;font-size:13px;color:#555;">${noteToCustomer}</p>` : ''}
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `invoice-${invoiceNo}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded invoice-${invoiceNo}.html`);
  };

  return (
    <div className="flex min-h-full flex-col justify-between">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 space-y-4">
        {/* Breadcrumb & Header Controls (NO invented Email/Payroll top bar) */}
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
            <span className="font-medium text-neutral-900">Create invoice</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
              Invoice #{invoiceNo || '1023'}
            </h1>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setManageOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 whitespace-nowrap"
              >
                <Settings className="h-3.5 w-3.5 text-neutral-500" />
                <span>Manage</span>
              </button>
              <button
                type="button"
                onClick={() => setTourOpen((t) => !t)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 whitespace-nowrap"
              >
                <Compass className="h-3.5 w-3.5 text-neutral-500" />
                <span className="hidden sm:inline">Take tour</span>
              </button>
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
                <span className="hidden sm:inline">Feedback</span>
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

        {/* Take Tour Banner */}
        {tourOpen && (
          <div className="flex items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[12.5px] text-neutral-700">
            <div>
              <span className="font-semibold text-neutral-950">Invoice Builder Tour: </span>
              Pick a customer to auto-fill billing details, choose payment terms to calculate the
              due date, switch views or print/download from the bottom bar, and click{' '}
              <strong>Save and send</strong> to record the receivable on your Dashboard.
            </div>
            <button
              type="button"
              onClick={() => setTourOpen(false)}
              className="text-neutral-400 hover:text-neutral-700"
              aria-label="Close tour"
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

        {/* EDIT / PDF VIEW */}
        {(viewMode === 'edit' || viewMode === 'pdf') && (
          <div className="mx-auto w-full max-w-[1100px] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
            {/* Warm Cream Header */}
            <div className="border-b border-neutral-200 bg-[#fcf8f2] p-6 sm:px-10 sm:py-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  {/* Business Info Dropdown */}
                  <div className="relative inline-block">
                    <button
                      type="button"
                      onClick={() => setBusinessMenuOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-neutral-950 hover:underline"
                    >
                      <span>Business info: {businessEntity.name}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-neutral-600" />
                    </button>

                    {businessMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setBusinessMenuOpen(false)}
                        />
                        <div className="absolute left-0 top-7 z-30 w-56 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg">
                          {BUSINESS_ENTITIES.map((ent) => (
                            <button
                              key={ent.id}
                              type="button"
                              onClick={() => {
                                setBusinessEntity(ent);
                                setBusinessMenuOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px] hover:bg-neutral-100"
                            >
                              <span className="font-medium text-neutral-900">{ent.name}</span>
                              {businessEntity.id === ent.id && (
                                <Check className="h-3.5 w-3.5 text-neutral-900" />
                              )}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Online payments row */}
                  {showPaymentLogos && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-600">
                      <span>Online payments</span>
                      <button
                        type="button"
                        onClick={() => setPaymentsModalOpen(true)}
                        className="font-semibold text-neutral-900 underline-offset-2 hover:underline"
                      >
                        Get started
                      </button>
                      <div className="flex flex-wrap items-center gap-1">
                        {['VISA', 'MC', 'AMEX', 'PayPal', 'venmo', 'affirm'].map((logo) => (
                          <span
                            key={logo}
                            className="rounded border border-neutral-300 bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-neutral-800"
                          >
                            {logo}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[12.5px] text-neutral-900">
                  <button
                    type="button"
                    onClick={() => setHideBalanceOnCustomerCopy((h) => !h)}
                    className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-950"
                    title="Toggle visibility on customer copy"
                  >
                    {hideBalanceOnCustomerCopy ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    <span>
                      Balance due {hideBalanceOnCustomerCopy ? '(hidden)' : ''}
                    </span>
                  </button>
                  <strong className="text-[15px] font-semibold tabular-nums">
                    {formatMoney(balanceDue)}
                  </strong>
                </div>
              </div>

              {/* Customer + Invoice Details Grid */}
              <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                {/* Left: Customer Selection */}
                <div className="w-full lg:w-[55%] space-y-2.5">
                  <div className="relative inline-block">
                    <button
                      type="button"
                      onClick={() => setCustomerMenuOpen((o) => !o)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white/80 px-3 text-[12px] font-medium text-neutral-900 transition-colors hover:bg-white"
                    >
                      <span>
                        {selectedCustomer ? selectedCustomer.name : 'Add customer'}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                    </button>

                    {customerMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setCustomerMenuOpen(false)}
                        />
                        <div className="absolute left-0 top-9 z-30 w-72 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">
                          <div className="px-2.5 py-1 text-[11px] font-medium text-neutral-400">
                            Select customer
                          </div>
                          {CUSTOMERS.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => handleSelectCustomer(c)}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-neutral-100"
                            >
                              <div>
                                <div className="text-[12.5px] font-medium text-neutral-900">
                                  {c.name}
                                </div>
                                <div className="text-[11px] text-neutral-500">{c.email}</div>
                              </div>
                              {customerId === c.id && (
                                <Check className="h-3.5 w-3.5 text-neutral-900" />
                              )}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {!selectedCustomer ? (
                    <div className="space-y-2 pt-1 max-w-md" aria-hidden="true">
                      <div className="h-3 w-full rounded bg-neutral-200/80" />
                      <div className="h-3 w-3/5 rounded bg-neutral-200/80" />
                      <div className="h-3 w-4/5 rounded bg-neutral-200/80" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-w-lg pt-1">
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="Customer email"
                        className="h-8 rounded-lg border border-neutral-300 bg-white px-2.5 text-[12px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      />
                      <textarea
                        value={billingAddress}
                        onChange={(e) => setBillingAddress(e.target.value)}
                        rows={2}
                        placeholder="Billing address"
                        className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-[12px] text-neutral-900 focus:border-neutral-900 focus:outline-none sm:col-span-2"
                      />
                    </div>
                  )}
                </div>

                {/* Right: Invoice Details Form */}
                <div className="w-full lg:w-[310px] space-y-2.5">
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="inv-no"
                      className="w-24 text-right text-[11.5px] font-medium text-neutral-700 shrink-0"
                    >
                      Invoice no.
                    </label>
                    <input
                      id="inv-no"
                      type="text"
                      value={invoiceNo}
                      onChange={(e) => setInvoiceNo(e.target.value)}
                      className="h-8 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="inv-terms"
                      className="w-24 text-right text-[11.5px] font-medium text-neutral-700 shrink-0"
                    >
                      Terms
                    </label>
                    <select
                      id="inv-terms"
                      value={terms}
                      onChange={(e) => handleTermsChange(e.target.value)}
                      className="h-8 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                    >
                      <option value="Due on receipt">Due on receipt</option>
                      <option value="Net 15">Net 15</option>
                      <option value="Net 30">Net 30</option>
                      <option value="Net 60">Net 60</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="inv-date"
                      className="w-24 text-right text-[11.5px] font-medium text-neutral-700 shrink-0"
                    >
                      Invoice date
                    </label>
                    <input
                      id="inv-date"
                      type="date"
                      value={invoiceDate}
                      onChange={(e) => handleInvoiceDateChange(e.target.value)}
                      className="h-8 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-700 tabular-nums focus:border-neutral-900 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="inv-due"
                      className="w-24 text-right text-[11.5px] font-medium text-neutral-700 shrink-0"
                    >
                      Due date
                    </label>
                    <input
                      id="inv-due"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="h-8 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-700 tabular-nums focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice Body */}
            <div className="p-6 sm:px-10 sm:py-7 space-y-6">
              <div>
                <h2 className="mb-3 text-[14px] font-semibold text-neutral-950">
                  Product or service
                </h2>

                <div
                  className={`overflow-x-auto rounded-lg border ${
                    validationError ? 'border-red-300' : 'border-neutral-200'
                  }`}
                >
                  <table className="w-full min-w-[700px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold text-neutral-500">
                        <th className="w-11 px-2 py-2.5 text-center" aria-label="Reorder" />
                        <th className="w-9 px-2 py-2.5 text-center">#</th>
                        <th className="w-[30%] px-2.5 py-2.5">Product/service</th>
                        <th className="w-[30%] px-2.5 py-2.5">Description</th>
                        <th className="w-[10%] px-2.5 py-2.5 text-right">Qty</th>
                        <th className="w-[12%] px-2.5 py-2.5 text-right">Rate</th>
                        <th className="w-[12%] px-2.5 py-2.5 text-right">Amount</th>
                        <th className="w-10 px-2 py-2.5" aria-label="Delete" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 text-[13px]">
                      {lines.map((line, idx) => {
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
                                list="invoice-product-presets"
                                value={line.product}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const match = PRODUCT_PRESETS.find((p) => p.name === val);
                                  if (match) {
                                    updateLine(line.id, {
                                      product: match.name,
                                      description: line.description || match.desc,
                                      qty: line.qty || '1',
                                      rate: match.rate.toFixed(2),
                                    });
                                  } else {
                                    updateLine(line.id, { product: val });
                                  }
                                }}
                                placeholder="Select or enter service"
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-neutral-50 focus:outline-none"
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
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-neutral-50 focus:outline-none"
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
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-right text-[13px] text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-neutral-50 focus:outline-none"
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
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-right text-[13px] text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-neutral-50 focus:outline-none"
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
                                className="h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-right text-[13px] font-medium text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-neutral-50 focus:outline-none"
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
                        );
                      })}
                    </tbody>
                  </table>
                  <datalist id="invoice-product-presets">
                    {PRODUCT_PRESETS.map((p) => (
                      <option key={p.name} value={p.name} />
                    ))}
                  </datalist>
                </div>

                {/* Table Actions */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setProductMenuOpen((o) => !o)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-900 hover:bg-neutral-50"
                    >
                      <span>Add product or service</span>
                      <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                    </button>

                    {productMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setProductMenuOpen(false)}
                        />
                        <div className="absolute left-0 top-9 z-30 w-64 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">
                          <button
                            type="button"
                            onClick={() => addPresetLine()}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium text-neutral-900 hover:bg-neutral-100"
                          >
                            <span>+ Blank line item</span>
                          </button>
                          <div className="my-1 border-t border-neutral-100" />
                          {PRODUCT_PRESETS.map((preset) => (
                            <button
                              key={preset.name}
                              type="button"
                              onClick={() => addPresetLine(preset)}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] hover:bg-neutral-100"
                            >
                              <span className="truncate font-medium text-neutral-800">
                                {preset.name}
                              </span>
                              <span className="ml-2 text-neutral-500 tabular-nums">
                                ${preset.rate.toFixed(0)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setLines([createBlankLine(1)])}
                    className="inline-flex h-8 items-center rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Clear all lines
                  </button>
                </div>
              </div>

              {/* Footer Layout: Notes Left, Totals Right */}
              <div className="flex flex-col gap-8 border-t border-neutral-100 pt-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="w-full max-w-lg space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="inv-instructions"
                      className="block text-[12px] font-medium text-neutral-800"
                    >
                      Payment instructions
                    </label>
                    <textarea
                      id="inv-instructions"
                      value={paymentInstructions}
                      onChange={(e) => setPaymentInstructions(e.target.value)}
                      placeholder="Tell your customer how you want to get paid."
                      className="min-h-[64px] w-full resize-y rounded-lg border border-neutral-200 bg-white p-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="inv-note"
                      className="block text-[12px] font-medium text-neutral-800"
                    >
                      Note to customer
                    </label>
                    <textarea
                      id="inv-note"
                      value={noteToCustomer}
                      onChange={(e) => setNoteToCustomer(e.target.value)}
                      placeholder="Thank you for your business."
                      className="min-h-[64px] w-full resize-y rounded-lg border border-neutral-200 bg-white p-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>

                  {showStatementMemoField && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="inv-memo"
                        className="block text-[12px] font-medium text-neutral-800"
                      >
                        Memo on statement (hidden)
                      </label>
                      <textarea
                        id="inv-memo"
                        value={statementMemo}
                        onChange={(e) => setStatementMemo(e.target.value)}
                        placeholder="This memo will not show up on your invoice, but will appear on the statement."
                        className="min-h-[64px] w-full resize-y rounded-lg border border-neutral-200 bg-white p-2.5 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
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
                      className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-5 text-center transition-colors hover:border-neutral-400 hover:bg-neutral-50/50"
                    >
                      <strong className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-neutral-900">
                        <Paperclip className="h-3.5 w-3.5 text-neutral-500" />
                        <span>Add attachment</span>
                      </strong>
                      <span className="mt-1 text-[11px] text-neutral-500">
                        Max file size: 20 MB
                      </span>
                    </div>

                    {attachments.length > 0 && (
                      <div className="mt-2 space-y-1.5">
                        {attachments.map((att) => (
                          <div
                            key={att.id}
                            className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[12px]"
                          >
                            <span className="truncate font-medium text-neutral-800">
                              {att.name}
                            </span>
                            <div className="ml-2 flex items-center gap-2 shrink-0">
                              <span className="text-neutral-500 tabular-nums">
                                {att.sizeLabel}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                                }
                                className="text-neutral-400 hover:text-red-600"
                                aria-label={`Remove ${att.name}`}
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Totals */}
                <div className="w-full lg:w-80 space-y-3 pt-1">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-neutral-600">Subtotal</span>
                    <span className="font-medium text-neutral-900 tabular-nums">
                      {formatMoney(subtotal)}
                    </span>
                  </div>

                  {showEditTotals && (
                    <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-600">Discount (%)</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={discountPercent}
                          onChange={(e) => setDiscountPercent(e.target.value)}
                          className="h-7 w-20 rounded border border-neutral-200 bg-white px-2 text-right tabular-nums"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-600">Sales tax (%)</span>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          step="0.25"
                          value={taxPercent}
                          onChange={(e) => setTaxPercent(e.target.value)}
                          className="h-7 w-20 rounded border border-neutral-200 bg-white px-2 text-right tabular-nums"
                        />
                      </div>
                    </div>
                  )}

                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between text-[12.5px] text-neutral-600">
                      <span>Discount ({discountPercent}%)</span>
                      <span className="tabular-nums">-{formatMoney(discountAmount)}</span>
                    </div>
                  )}

                  {taxAmount > 0 && (
                    <div className="flex items-center justify-between text-[12.5px] text-neutral-600">
                      <span>Sales tax ({taxPercent}%)</span>
                      <span className="tabular-nums">{formatMoney(taxAmount)}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-neutral-200 pt-2.5 text-[14px] font-semibold text-neutral-950">
                    <span>Invoice total</span>
                    <span className="tabular-nums">{formatMoney(invoiceTotal)}</span>
                  </div>

                  {showDepositInput && (
                    <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-neutral-700">Customer deposit</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={depositInput}
                          onChange={(e) => setDepositInput(e.target.value)}
                          className="h-7 w-24 rounded border border-neutral-200 bg-white px-2 text-right tabular-nums"
                        />
                      </div>
                      <div className="flex items-center justify-between font-semibold text-neutral-900">
                        <span>Balance due</span>
                        <span className="tabular-nums">{formatMoney(balanceDue)}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col items-end gap-1 pt-1 text-[12px]">
                    <button
                      type="button"
                      onClick={() => setShowDepositInput((d) => !d)}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {showDepositInput ? 'Remove deposit' : '+ Charge a deposit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEditTotals((t) => !t)}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {showEditTotals ? 'Done editing totals' : 'Edit totals'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EMAIL VIEW (switched via bottom bar) */}
        {viewMode === 'email' && (
          <div className="mx-auto w-full max-w-2xl rounded-xl border border-neutral-200 bg-white p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-neutral-600" />
                <h2 className="text-[15px] font-semibold text-neutral-950">
                  Email View — Invoice #{invoiceNo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Back to Edit
              </button>
            </div>

            <div className="space-y-3 text-[13px]">
              <div className="flex gap-2 border-b border-neutral-100 pb-2">
                <span className="w-16 text-neutral-500">To:</span>
                <span className="font-medium text-neutral-900">
                  {customerEmail || 'No customer email selected yet'}
                </span>
              </div>
              <div className="flex gap-2 border-b border-neutral-100 pb-2">
                <span className="w-16 text-neutral-500">Subject:</span>
                <span className="font-medium text-neutral-900">
                  Invoice #{invoiceNo} from {businessEntity.name}
                </span>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-4 space-y-3">
                <p className="text-neutral-700">
                  Hello {selectedCustomer?.name || 'Customer'},
                </p>
                <p className="text-neutral-700">
                  {noteToCustomer || 'Thank you for your business.'} Please review your invoice
                  summary below.
                </p>
                <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-3">
                  <div>
                    <div className="text-xs text-neutral-500">Due {dueDate}</div>
                    <div className="font-semibold text-neutral-950">
                      Invoice #{invoiceNo} ({terms})
                    </div>
                  </div>
                  <div className="text-lg font-semibold text-neutral-950 tabular-nums">
                    {formatMoney(balanceDue)}
                  </div>
                </div>
                {paymentInstructions && (
                  <p className="text-xs text-neutral-600">
                    <strong>Payment instructions:</strong> {paymentInstructions}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky Bar (with views + working Print or download + Save + Save and send) */}
      <footer className="sticky bottom-0 z-20 border-t border-neutral-200 bg-white/95 backdrop-blur-xs px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3">
          {/* Left: Cancel + Bottom View Switcher */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-3.5 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>

            <div className="hidden sm:flex items-center rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-[12px]">
              {(
                [
                  { id: 'edit', label: 'Edit' },
                  { id: 'email', label: 'Email view' },
                  { id: 'pdf', label: 'PDF view' },
                ] as { id: InvoiceViewMode; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                    viewMode === mode.id
                      ? 'bg-white text-neutral-950 shadow-2xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Center: Working Print or download + Customize */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPrintDownloadOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-100 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 text-neutral-500" />
              <span>Print or download</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutCustomizeOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-100 whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
              <span>Customize</span>
            </button>
          </div>

          {/* Right: Save & Save and send */}
          <div className="relative flex items-center gap-2">
            <div className="relative inline-flex rounded-lg border border-neutral-200 bg-white">
              <button
                type="button"
                onClick={() => handleSaveDraft('stay')}
                className="inline-flex h-9 items-center rounded-l-lg px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50 whitespace-nowrap"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setSaveMenuOpen((o) => !o)}
                aria-label="More save options"
                className="inline-flex h-9 items-center rounded-r-lg border-l border-neutral-200 px-2 text-neutral-600 hover:bg-neutral-50"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {saveMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setSaveMenuOpen(false)}
                  />
                  <div className="absolute bottom-11 right-0 z-30 w-40 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setSaveMenuOpen(false);
                        handleSaveDraft('stay');
                      }}
                      className="flex w-full rounded-lg px-3 py-2 text-left text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-100"
                    >
                      Save draft
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSaveMenuOpen(false);
                        handleSaveDraft('close');
                      }}
                      className="flex w-full rounded-lg px-3 py-2 text-left text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-100"
                    >
                      Save and close
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="relative inline-flex rounded-lg bg-emerald-800 text-white shadow-xs">
              <button
                type="button"
                onClick={() => handleOpenSendModal('close')}
                className="inline-flex h-9 items-center rounded-l-lg px-4 text-[13px] font-medium transition-colors hover:bg-emerald-900 whitespace-nowrap"
              >
                Save and send
              </button>
              <button
                type="button"
                onClick={() => setSendMenuOpen((o) => !o)}
                aria-label="More send options"
                className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 px-2 transition-colors hover:bg-emerald-900"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {sendMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setSendMenuOpen(false)}
                  />
                  <div className="absolute bottom-11 right-0 z-30 w-44 rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setSendMenuOpen(false);
                        handleOpenSendModal('close');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-neutral-100"
                    >
                      <span>Save and send</span>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSendMenuOpen(false);
                        handleOpenSendModal('new');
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

      {/* Print or Download Modal */}
      <AnimatePresence>
        {printDownloadOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPrintDownloadOpen(false)}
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
                    Invoice Preview
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950 tabular-nums">
                    Invoice #{invoiceNo} — {businessEntity.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintDownloadOpen(false)}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="my-5 space-y-4 text-[13px]">
                <div className="flex justify-between">
                  <div>
                    <div className="text-xs text-neutral-500">Bill to</div>
                    <div className="font-semibold text-neutral-900">
                      {selectedCustomer?.name || 'Walk-in customer'}
                    </div>
                    {customerEmail && <div className="text-xs text-neutral-600">{customerEmail}</div>}
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-xs text-neutral-500">Invoice date: {invoiceDate}</div>
                    <div className="text-xs text-neutral-500">
                      Due date: {dueDate} ({terms})
                    </div>
                    <div className="mt-1 font-semibold text-neutral-950">
                      Balance due: {formatMoney(balanceDue)}
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-lg border border-neutral-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 text-neutral-500">
                      <tr>
                        <th className="px-3 py-2">Product / Service</th>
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
                  <div className="w-56 space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between text-neutral-600">
                      <span>Subtotal</span>
                      <span>{formatMoney(subtotal)}</span>
                    </div>
                    <div className="flex justify-between border-t border-neutral-200 pt-1.5 text-sm font-semibold text-neutral-950">
                      <span>Balance due</span>
                      <span>{formatMoney(balanceDue)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4">
                <button
                  type="button"
                  onClick={() => setPrintDownloadOpen(false)}
                  className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleDownloadInvoice}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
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

      {/* Send Invoice Modal */}
      <AnimatePresence>
        {sendModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSendModalOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-neutral-200 pb-3">
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Send Invoice
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950 tabular-nums">
                    Invoice #{invoiceNo} · {formatMoney(balanceDue)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSendModalOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmSend} className="mt-4 space-y-3.5 text-[13px]">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">To</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={sendSubject}
                    onChange={(e) => setSendSubject(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    value={sendMessage}
                    onChange={(e) => setSendMessage(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 p-2.5 focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSendModalOpen(false)}
                    className="rounded-lg border border-neutral-200 px-4 py-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send and save</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manage Invoice Settings Modal */}
      <AnimatePresence>
        {manageOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setManageOpen(false)}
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
                  Manage invoice layout
                </h3>
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2.5 py-4 text-[13px]">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showPaymentLogos}
                    onChange={(e) => setShowPaymentLogos(e.target.checked)}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                  <span>Show online payment badges</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showStatementMemoField}
                    onChange={(e) => setShowStatementMemoField(e.target.checked)}
                    className="h-4 w-4 rounded accent-neutral-900"
                  />
                  <span>Show hidden statement memo</span>
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[13px] font-medium text-white"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Online Payments Modal */}
      <AnimatePresence>
        {paymentsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPaymentsModalOpen(false)}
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
                <h3 className="text-[15px] font-semibold text-neutral-950">Online payments</h3>
                <button
                  type="button"
                  onClick={() => setPaymentsModalOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[12.5px] leading-relaxed text-neutral-600">
                Online checkout links allow customers to settle invoices via Visa, Mastercard,
                Amex, PayPal, Venmo, or ACH directly from the emailed invoice.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentsModalOpen(false)}
                  className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-[12.5px] font-medium text-neutral-700"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentsModalOpen(false);
                    showToast('Online payments enabled for this invoice');
                  }}
                  className="rounded-lg bg-emerald-800 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                >
                  Enable for invoice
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
                  placeholder="Share suggestions for the Invoice workflow..."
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
        docType="Invoice"
        docNumber={invoiceNo}
        recipientName={selectedCustomer?.name || 'Customer'}
        docDate={invoiceDate}
        dueDate={dueDate}
        terms={terms}
        lines={lines.map((l) => ({
          title: l.product || 'Line item',
          description: l.description,
          qty: Number(l.qty) || 1,
          rate: Number(l.rate) || 0,
          amount: computeLineAmount(l),
        }))}
        subtotal={subtotal}
        total={invoiceTotal}
      />
    </div>
  );
}
