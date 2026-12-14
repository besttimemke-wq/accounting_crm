'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCopy,
  Copy,
  Download,
  Filter,
  GripVertical,
  HelpCircle,
  Info,
  MessageSquare,
  Paperclip,
  Plus,
  Printer,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
  Check,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useWorkspace,
  type BillLineItem,
  type BillPaymentRecord,
  type BillRecord,
} from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

export type BillsViewMode =
  | 'landing'
  | 'create'
  | 'recurring'
  | 'pay'
  | 'payment-detail';

export type BillsTabId = 'tab-review' | 'tab-unpaid' | 'tab-paid';

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Advertising & marketing', type: 'Expense' },
  { name: 'Amortization expense', type: 'Expense' },
  { name: 'Bad debt expense', type: 'Expense' },
  { name: 'Building & land rent', type: 'Expense' },
  { name: 'Commissions & fees', type: 'Expense' },
  { name: 'Contract labor', type: 'Expense' },
  { name: 'Contributions to charities', type: 'Expense' },
  { name: 'Cost of Goods Sold', type: 'Expense' },
  { name: 'Depreciation expense', type: 'Expense' },
];

const DEFAULT_VENDORS = [
  'Microsoft',
  'Apex Fulfillment Co.',
  'CloudHost Infrastructure',
  'Metro Packaging Supply',
  'City Municipal Utilities',
];

const PAYMENT_ACCOUNTS = [
  { name: 'Cash', subtype: 'Bank' },
  { name: 'Operating Checking', subtype: 'Bank' },
  { name: 'Corporate Card', subtype: 'Credit Card' },
];

const INITIAL_BILL_COLUMNS = [
  { id: 'vendor', label: 'Vendor', visible: true },
  { id: 'source', label: 'Source', visible: true },
  { id: 'billno', label: 'Bill No.', visible: true },
  { id: 'billdate', label: 'Bill Date', visible: true },
  { id: 'category', label: 'Category', visible: true },
  { id: 'class', label: 'Class', visible: true },
  { id: 'location', label: 'Location', visible: true },
  { id: 'memo', label: 'Memo', visible: true },
  { id: 'duedate', label: 'Due Date', visible: true },
  { id: 'billamount', label: 'Bill Amount', visible: true },
  { id: 'attachments', label: 'Attachments', visible: true },
];

interface DraftLine {
  id: string;
  category: string;
  description: string;
  amount: string;
}

function createDraftLine(seed: number): DraftLine {
  return {
    id: `bill-draft-${seed}-${Math.random().toString(36).slice(2, 6)}`,
    category: '',
    description: '',
    amount: '',
  };
}

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function BillsPayBillsWorkflow({
  initialView = 'landing',
  initialTab = 'tab-unpaid',
}: {
  initialView?: BillsViewMode;
  initialTab?: BillsTabId;
}) {
  const router = useRouter();
  const {
    bills,
    billPayments,
    metrics,
    saveBill,
    approveReviewBill,
    deleteBill,
    payBillsBatch,
    updateBillPayment,
    voidBillPayment,
    recordRecurringTemplate,
    showToast,
  } = useWorkspace();

  const fileUploadRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Navigation Mode
  const [viewMode, setViewMode] = useState<BillsViewMode>(initialView);
  const [activeTab, setActiveTab] = useState<BillsTabId>(initialTab);

  // Landing & Table Filters / Customization
  const [addBillDropdownOpen, setAddBillDropdownOpen] = useState(false);
  const [filterVendor, setFilterVendor] = useState<string>('All');
  const [filterDateRange, setFilterDateRange] = useState<string>('This Year');
  const [dateChipVisible, setDateChipVisible] = useState(true);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [popoverStatusFilter, setPopoverStatusFilter] = useState<string>('All');
  const [popoverCategoryFilter, setPopoverCategoryFilter] = useState<string>('All');
  const [warningDismissed, setWarningDismissed] = useState(false);
  const [expandedPaidIds, setExpandedPaidIds] = useState<Record<string, boolean>>({});
  const [selectedLandingIds, setSelectedLandingIds] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState(1);

  // Modals & Drawers
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [emailSettingsOpen, setEmailSettingsOpen] = useState(false);
  const [forwardingEmail, setForwardingEmail] = useState(
    'expenses@managekube.com'
  );
  const [settingsDrawerOpen, setSettingsDrawerOpen] = useState(false);
  const [sortField, setSortField] = useState<'Bill Date' | 'Due Date' | 'Amount' | 'Vendor'>(
    'Bill Date'
  );
  const [sortDir, setSortDir] = useState<'Ascending' | 'Descending'>('Ascending');
  const [rowsPerPage, setRowsPerPage] = useState<number>(50);
  const [rowHeight, setRowHeight] = useState<'Cozy' | 'Compact'>('Cozy');
  const [alternateRows, setAlternateRows] = useState(false);
  const [columnsConfig, setColumnsConfig] = useState(INITIAL_BILL_COLUMNS);

  // Create / Edit Bill State
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [vendors, setVendors] = useState<string[]>(DEFAULT_VENDORS);
  const [categories, setCategories] = useState(DEFAULT_EXPENSE_CATEGORIES);
  const [billVendor, setBillVendor] = useState('Microsoft');
  const [vendorDropdownOpen, setVendorDropdownOpen] = useState(false);
  const [addingVendor, setAddingVendor] = useState(false);
  const [newVendorName, setNewVendorName] = useState('');
  const [vendorAchConfigured, setVendorAchConfigured] = useState(false);
  const [achModalOpen, setAchModalOpen] = useState(false);
  const [achRouting, setAchRouting] = useState('');
  const [achAccount, setAchAccount] = useState('');
  const [billTerms, setBillTerms] = useState('Due on receipt');
  const [billDate, setBillDate] = useState('11/22/2026');
  const [billDueDate, setBillDueDate] = useState('11/22/2026');
  const [billNo, setBillNo] = useState('101');
  const [billMailingAddr, setBillMailingAddr] = useState('Microsoft');
  const [billMemo, setBillMemo] = useState('');
  const [billAttachments, setBillAttachments] = useState<{ id: string; name: string }[]>([]);
  const [billLines, setBillLines] = useState<DraftLine[]>(() => [
    createDraftLine(1),
    createDraftLine(2),
  ]);
  const [openCategoryRowId, setOpenCategoryRowId] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [saveBillMenuOpen, setSaveBillMenuOpen] = useState(false);
  const [printBillModalOpen, setPrintBillModalOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  // Recurring Bill State
  const [recTemplateName, setRecTemplateName] = useState('');
  const [recType, setRecType] = useState<'Scheduled' | 'Reminder' | 'Unscheduled'>('Scheduled');
  const [recDaysAdvance, setRecDaysAdvance] = useState('0');
  const [recVendor, setRecVendor] = useState('');
  const [recTerms, setRecTerms] = useState('Due on receipt');
  const [recMailingAddr, setRecMailingAddr] = useState('');
  const [recInterval, setRecInterval] = useState<'Monthly' | 'Weekly' | 'Quarterly' | 'Yearly'>(
    'Monthly'
  );
  const [recFreqUnit, setRecFreqUnit] = useState('day');
  const [recOrdinalDay, setRecOrdinalDay] = useState('1st');
  const [recEveryCount, setRecEveryCount] = useState('1');
  const [recStartDate, setRecStartDate] = useState('12/13/2026');
  const [recEndType, setRecEndType] = useState('None');
  const [autopayBannerVisible, setAutopayBannerVisible] = useState(true);
  const [recMemo, setRecMemo] = useState('');
  const [recLines, setRecLines] = useState<DraftLine[]>(() => [
    createDraftLine(1),
    createDraftLine(2),
  ]);

  // Pay Bills State
  const [payAccounts, setPayAccounts] = useState(PAYMENT_ACCOUNTS);
  const [payAccount, setPayAccount] = useState('Cash');
  const [payAccountDropdownOpen, setPayAccountDropdownOpen] = useState(false);
  const [addingPayAccount, setAddingPayAccount] = useState(false);
  const [newPayAccountName, setNewPayAccountName] = useState('');
  const [payDate, setPayDate] = useState('11/22/2026');
  const [startingCheckNo, setStartingCheckNo] = useState('1');
  const [payPrintLater, setPayPrintLater] = useState(false);
  const [payDueFilter, setPayDueFilter] = useState('Last 12 months');
  const [payDueChipVisible, setPayDueChipVisible] = useState(true);
  const [selectedPayBillIds, setSelectedPayBillIds] = useState<Record<string, boolean>>({});
  const [payAmountsByBillId, setPayAmountsByBillId] = useState<Record<string, string>>({});
  const [openScheduleRowId, setOpenScheduleRowId] = useState<string | null>(null);

  // Bill Payment Detail State
  const [activePaymentId, setActivePaymentId] = useState<string>('bp-101');
  const [detailPayee, setDetailPayee] = useState('Microsoft');
  const [detailPayeeOpen, setDetailPayeeOpen] = useState(false);
  const [detailAccount, setDetailAccount] = useState('Cash');
  const [detailAddress, setDetailAddress] = useState('Microsoft');
  const [detailDate, setDetailDate] = useState('11/22/2026');
  const [detailRefNo, setDetailRefNo] = useState('To print');
  const [detailMemo, setDetailMemo] = useState('');
  const [detailSearchBillNo, setDetailSearchBillNo] = useState('');
  const [detailMoreOpen, setDetailMoreOpen] = useState(false);
  const [detailSaveMenuOpen, setDetailSaveMenuOpen] = useState(false);
  const [detailSelectedBillIds, setDetailSelectedBillIds] = useState<Record<string, boolean>>({});
  const [detailBillPaymentInputs, setDetailBillPaymentInputs] = useState<Record<string, string>>({});

  const availableVendors = useMemo(() => {
    const set = new Set(vendors);
    bills.forEach((b) => {
      if (b.vendor) set.add(b.vendor);
    });
    return Array.from(set);
  }, [vendors, bills]);

  // Filtered & Sorted Tab Lists
  const filteredTabBills = useMemo(() => {
    const statusTarget =
      activeTab === 'tab-review'
        ? 'for-review'
        : activeTab === 'tab-unpaid'
          ? 'unpaid'
          : 'paid';

    const list = bills.filter((b) => {
      if (b.status !== statusTarget) return false;
      if (filterVendor !== 'All' && b.vendor !== filterVendor) return false;
      if (popoverCategoryFilter !== 'All' && b.category !== popoverCategoryFilter) {
        return false;
      }
      if (
        popoverStatusFilter !== 'All' &&
        (b.approvalStatus || 'Pending') !== popoverStatusFilter
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'Vendor') cmp = a.vendor.localeCompare(b.vendor);
      else if (sortField === 'Amount') cmp = a.amount - b.amount;
      else if (sortField === 'Due Date') cmp = a.dueDate.localeCompare(b.dueDate);
      else cmp = a.billDate.localeCompare(b.billDate);
      return sortDir === 'Ascending' ? cmp : -cmp;
    });

    return sorted;
  }, [
    bills,
    activeTab,
    filterVendor,
    popoverCategoryFilter,
    popoverStatusFilter,
    sortField,
    sortDir,
  ]);

  const pagedTabBills = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredTabBills.slice(start, start + rowsPerPage);
  }, [filteredTabBills, currentPage, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredTabBills.length / rowsPerPage));

  const unpaidBillsForPay = useMemo(
    () => bills.filter((b) => b.status === 'unpaid' && b.openBalance > 0),
    [bills]
  );

  // Create Bill live total
  const createBillTotal = useMemo(() => {
    return billLines.reduce((sum, l) => {
      const val = parseFloat(l.amount.replace(/[^0-9.-]+/g, ''));
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [billLines]);

  const recurringBillTotal = useMemo(() => {
    return recLines.reduce((sum, l) => {
      const val = parseFloat(l.amount.replace(/[^0-9.-]+/g, ''));
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [recLines]);

  // Pay Bills live totals
  const payBillsTotalPayment = useMemo(() => {
    return unpaidBillsForPay.reduce((sum, b) => {
      const raw = payAmountsByBillId[b.id] ?? '0';
      const val = parseFloat(raw.replace(/[^0-9.-]+/g, ''));
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [unpaidBillsForPay, payAmountsByBillId]);

  const paySelectedCount = useMemo(() => {
    const activeIds = new Set<string>();
    unpaidBillsForPay.forEach((b) => {
      const val = parseFloat((payAmountsByBillId[b.id] || '0').replace(/[^0-9.-]+/g, ''));
      if (selectedPayBillIds[b.id] || (Number.isFinite(val) && val > 0)) {
        activeIds.add(b.id);
      }
    });
    return activeIds.size;
  }, [unpaidBillsForPay, selectedPayBillIds, payAmountsByBillId]);

  const payAccountBalance = useMemo(() => {
    if (payAccount === 'Cash') return metrics.cashAccountBalance;
    if (payAccount === 'Operating Checking') return metrics.bankBalance;
    return 0;
  }, [payAccount, metrics.cashAccountBalance, metrics.bankBalance]);

  // Bill Payment Detail transactions
  const outstandingDetailRows = useMemo(() => {
    const matching = bills.filter((b) => {
      if (detailPayee && b.vendor !== detailPayee) return false;
      if (
        detailSearchBillNo.trim() &&
        !b.billNo.toLowerCase().includes(detailSearchBillNo.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
    return matching;
  }, [bills, detailPayee, detailSearchBillNo]);

  const detailTotalPaid = useMemo(() => {
    return outstandingDetailRows.reduce((sum, b) => {
      const val = parseFloat((detailBillPaymentInputs[b.id] || '0').replace(/[^0-9.-]+/g, ''));
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [outstandingDetailRows, detailBillPaymentInputs]);

  // Handlers
  const openCreateBillView = (existing?: BillRecord) => {
    if (existing) {
      setEditingBillId(existing.id);
      setBillVendor(existing.vendor);
      setBillTerms(existing.terms || 'Due on receipt');
      setBillDate(existing.billDate || '11/22/2026');
      setBillDueDate(existing.dueDate || '11/22/2026');
      setBillNo(existing.billNo || '');
      setBillMailingAddr(existing.mailingAddress || existing.vendor);
      setBillMemo(existing.memo || '');
      setBillLines(
        existing.lines.length > 0
          ? existing.lines.map((l) => ({
              id: l.id,
              category: l.category,
              description: l.description,
              amount: l.amount ? l.amount.toFixed(2) : '',
            }))
          : [createDraftLine(1), createDraftLine(2)]
      );
    } else {
      setEditingBillId(null);
      setBillVendor('Microsoft');
      setBillTerms('Due on receipt');
      setBillDate('11/22/2026');
      setBillDueDate('11/22/2026');
      setBillNo(String(101 + bills.length));
      setBillMailingAddr('Microsoft');
      setBillMemo('');
      setBillLines([createDraftLine(1), createDraftLine(2)]);
    }
    setAddBillDropdownOpen(false);
    setViewMode('create');
  };

  const openBillPaymentDetail = (payment?: BillPaymentRecord, fallbackVendor?: string) => {
    if (payment) {
      setActivePaymentId(payment.id);
      setDetailPayee(payment.payee);
      setDetailAccount(
        payment.paymentAccount.includes('Cash') ? 'Cash' : 'Choose an account'
      );
      setDetailAddress(payment.mailingAddress || payment.payee);
      setDetailDate(payment.paymentDate || '11/22/2026');
      setDetailRefNo(payment.refNo || 'To print');
      setDetailMemo(payment.memo || '');
      const initialInputs: Record<string, string> = {};
      const initialChecked: Record<string, boolean> = {};
      payment.billIds.forEach((id) => {
        initialChecked[id] = true;
        initialInputs[id] = payment.amount.toFixed(2);
      });
      setDetailSelectedBillIds(initialChecked);
      setDetailBillPaymentInputs(initialInputs);
    } else {
      const targetVendor = fallbackVendor || 'Microsoft';
      setActivePaymentId('');
      setDetailPayee(targetVendor);
      setDetailAccount('Cash');
      setDetailAddress(targetVendor);
      setDetailDate(payDate || '11/22/2026');
      setDetailRefNo('To print');
      setDetailMemo('');
      setDetailSelectedBillIds({});
      setDetailBillPaymentInputs({});
    }
    setViewMode('payment-detail');
  };

  const handleSaveCreateBill = (action: 'save' | 'schedule' | 'paid' | 'new') => {
    const validLines: BillLineItem[] = billLines
      .map((l) => ({
        id: l.id,
        category: l.category.trim() || 'Cost of Goods Sold',
        description: l.description.trim(),
        amount: parseFloat(l.amount.replace(/[^0-9.-]+/g, '')) || 0,
      }))
      .filter((l) => l.amount > 0 || l.category || l.description);

    const amountTotal = validLines.reduce((s, l) => s + l.amount, 0);
    if (amountTotal <= 0) {
      showToast('Enter at least one line item amount greater than $0.00');
      return;
    }

    const saved = saveBill({
      id: editingBillId || undefined,
      billNo: billNo.trim() || String(101 + bills.length),
      vendor: billVendor.trim() || 'Vendor',
      source: '',
      terms: billTerms,
      billDate,
      dueDate: billDueDate,
      mailingAddress: billMailingAddr.trim(),
      category: validLines[0]?.category || 'Cost of Goods Sold',
      className: '',
      location: '',
      memo: billMemo.trim(),
      amount: amountTotal,
      openBalance: action === 'paid' ? 0 : amountTotal,
      credits: 0,
      status: action === 'paid' ? 'paid' : 'unpaid',
      approvalStatus: action === 'paid' ? 'Approved' : '',
      attachmentsCount: billAttachments.length,
      lines: validLines,
    });

    if (action === 'paid') {
      payBillsBatch({
        paymentAccount: 'Cash',
        paymentDate: billDate,
        startingCheckNo: startingCheckNo,
        printLater: false,
        items: [{ billId: saved.id, amount: amountTotal }],
      });
      setActiveTab('tab-paid');
      setViewMode('landing');
    } else if (action === 'schedule') {
      setSelectedPayBillIds({ [saved.id]: true });
      setPayAmountsByBillId({ [saved.id]: amountTotal.toFixed(2) });
      setViewMode('pay');
    } else if (action === 'new') {
      openCreateBillView();
    } else {
      setActiveTab('tab-unpaid');
      setViewMode('landing');
    }
  };

  const handleSaveRecurringBillTemplate = () => {
    const name =
      recTemplateName.trim() || `${recVendor || billVendor || 'Vendor'} Recurring Bill`;
    recordRecurringTemplate({
      kind: 'payment',
      templateName: name,
      type: recType,
      createDaysInAdvance: recDaysAdvance || '0',
      customerId: '',
      customerName: recVendor || billVendor || 'Vendor',
      email: '',
      cc: '',
      bcc: '',
      autoSendEmails: false,
      autoCharge: false,
      printLater: false,
      interval: recInterval === 'Quarterly' ? 'Monthly' : recInterval,
      frequencyUnit: recFreqUnit,
      ordinalDay: recOrdinalDay,
      everyCount: recInterval === 'Quarterly' ? '3' : recEveryCount || '1',
      startDate: recStartDate,
      endType: recEndType,
      billingAddress: recMailingAddr,
      paymentMethod: 'Bill Pay',
      referenceNo: billNo,
      depositTo: 'Accounts Payable',
      memo: recMemo,
      total: recurringBillTotal,
    });
    setViewMode('landing');
  };

  const handleUploadAutofillFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file, idx) => {
      const vendorGuess = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      saveBill({
        billNo: `RF-${100 + bills.length + idx}`,
        vendor: vendorGuess || 'Uploaded Vendor',
        source: 'Autofill',
        terms: 'Net 30',
        billDate: '12/13/2026',
        dueDate: '01/12/2027',
        mailingAddress: vendorGuess || 'Uploaded Vendor',
        category: 'Office Supplies',
        className: '',
        location: '',
        memo: `Autofilled from ${file.name}`,
        amount: 85.0,
        openBalance: 85.0,
        credits: 0,
        status: 'for-review',
        approvalStatus: 'Needs review',
        attachmentsCount: 1,
        lines: [
          {
            id: `autofill-line-${Date.now()}-${idx}`,
            category: 'Office Supplies',
            description: `Receipt import (${file.name})`,
            amount: 85.0,
          },
        ],
      });
    });
    setUploadModalOpen(false);
    setActiveTab('tab-review');
    showToast(`Created ${files.length} bill${files.length === 1 ? '' : 's'} for review`);
  };

  const handleExportBillsCsv = () => {
    const rows = [
      ['Vendor', 'Bill No', 'Bill Date', 'Due Date', 'Category', 'Amount', 'Open Balance', 'Status'],
      ...filteredTabBills.map((b) => [
        b.vendor,
        b.billNo,
        b.billDate,
        b.dueDate,
        b.category,
        b.amount.toFixed(2),
        b.openBalance.toFixed(2),
        b.status,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `bills-${activeTab}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported bills CSV');
  };

  const handleTogglePayRow = (bill: BillRecord) => {
    const isCurrentlySelected = !!selectedPayBillIds[bill.id];
    const nextSelected = !isCurrentlySelected;
    setSelectedPayBillIds((prev) => ({ ...prev, [bill.id]: nextSelected }));
    if (nextSelected) {
      const existingVal = parseFloat(payAmountsByBillId[bill.id] || '0');
      if (!existingVal) {
        setPayAmountsByBillId((prev) => ({
          ...prev,
          [bill.id]: bill.openBalance.toFixed(2),
        }));
      }
    } else {
      setPayAmountsByBillId((prev) => ({ ...prev, [bill.id]: '0.00' }));
    }
  };

  const handleTogglePayAll = (checked: boolean) => {
    if (!checked) {
      setSelectedPayBillIds({});
      setPayAmountsByBillId({});
      return;
    }
    const nextSel: Record<string, boolean> = {};
    const nextAmt: Record<string, string> = {};
    unpaidBillsForPay.forEach((b) => {
      nextSel[b.id] = true;
      nextAmt[b.id] = b.openBalance.toFixed(2);
    });
    setSelectedPayBillIds(nextSel);
    setPayAmountsByBillId(nextAmt);
  };

  const handleSubmitPayBills = (mode: 'save' | 'close' | 'print') => {
    const items = unpaidBillsForPay
      .map((b) => ({
        billId: b.id,
        amount: parseFloat((payAmountsByBillId[b.id] || '0').replace(/[^0-9.-]+/g, '')) || 0,
      }))
      .filter((i) => i.amount > 0);

    if (items.length === 0) {
      showToast('Select at least one bill with a payment amount greater than $0.00');
      return;
    }

    payBillsBatch({
      paymentAccount: payAccount,
      paymentDate: payDate,
      startingCheckNo,
      printLater: payPrintLater,
      printNow: mode === 'print',
      items,
    });

    setSelectedPayBillIds({});
    setPayAmountsByBillId({});

    if (mode === 'print') {
      window.print();
    }
    if (mode === 'close' || mode === 'print') {
      setActiveTab('tab-paid');
      setViewMode('landing');
    }
  };

  const moveColumn = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= columnsConfig.length) return;
    setColumnsConfig((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const rowPaddingClass = rowHeight === 'Compact' ? 'py-1.5' : 'py-2.5';

  return (
    <div className="flex min-h-full flex-col bg-white text-neutral-900">
      {/* ==============================================
          1. BILLS LANDING VIEW (For review / Unpaid / Paid)
         ============================================== */}
      {viewMode === 'landing' && (
        <div className="flex flex-1 flex-col bg-white px-4 py-5 sm:px-6 lg:px-8 space-y-5">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px]">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="text-neutral-500 hover:text-neutral-900 hover:underline"
            >
              Expenses &amp; Pay Bills
            </button>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">Bills</span>
          </nav>

          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">Bills</h1>

            <div className="relative flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setEmailSettingsOpen(true)}
                className="inline-flex h-9 items-center rounded-lg px-3 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950"
              >
                Manage email settings
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pay')}
                className="inline-flex h-9 items-center rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
              >
                Pay bills
              </button>

              <div className="relative inline-flex rounded-lg bg-emerald-900 text-white">
                <button
                  type="button"
                  onClick={() => openCreateBillView()}
                  className="inline-flex h-9 items-center rounded-l-lg px-4 text-[13px] font-medium hover:bg-emerald-950"
                >
                  Add bill
                </button>
                <button
                  type="button"
                  onClick={() => setAddBillDropdownOpen((o) => !o)}
                  aria-label="More add bill options"
                  className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-800 px-2.5 hover:bg-emerald-950"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {addBillDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setAddBillDropdownOpen(false)}
                    />
                    <div className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-1 text-neutral-900 shadow-lg">
                      <button
                        type="button"
                        onClick={() => openCreateBillView()}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                      >
                        Create bill
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddBillDropdownOpen(false);
                          setUploadModalOpen(true);
                        }}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                      >
                        Upload files (Autofill)
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-[13px] text-blue-950">
            <div className="flex items-center gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-blue-700" />
              <span>
                <strong>Anyone can autofill multiple receipts</strong> or create bills and expenses
                by sending files to: <strong>{forwardingEmail}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(forwardingEmail).catch(() => {});
                showToast('Copied forwarding email address');
              }}
              title="Copy email address"
              aria-label="Copy forwarding email"
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[12px] font-medium text-blue-800 hover:bg-blue-50"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-6 border-b border-neutral-200">
            {(
              [
                {
                  id: 'tab-review',
                  label: 'For review',
                  count: bills.filter((b) => b.status === 'for-review').length,
                },
                {
                  id: 'tab-unpaid',
                  label: 'Unpaid',
                  count: bills.filter((b) => b.status === 'unpaid').length,
                },
                {
                  id: 'tab-paid',
                  label: 'Paid',
                  count: bills.filter((b) => b.status === 'paid').length,
                },
              ] as { id: BillsTabId; label: string; count: number }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`flex items-center gap-2 border-b-2 pb-3 text-[13px] font-medium transition-colors ${
                    active
                      ? 'border-neutral-950 text-neutral-950'
                      : 'border-transparent text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="rounded-full border border-neutral-200 bg-white px-1.5 py-0.5 text-[11px] tabular-nums text-neutral-600">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Paid Tab Banner */}
          {activeTab === 'tab-paid' && !warningDismissed && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white px-4 py-3 text-[13px] text-neutral-800">
              <div className="flex items-center gap-2.5">
                <Info className="h-4 w-4 shrink-0 text-neutral-600" />
                <span>
                  You&apos;ve hit your monthly bills limit.{' '}
                  <button
                    type="button"
                    onClick={() => showToast('Workspace plan upgrade options opened')}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    Upgrade to add unlimited bills and sync your data directly with your bank.
                  </button>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setWarningDismissed(true)}
                aria-label="Dismiss limit notice"
                className="text-neutral-400 hover:text-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Filter Bar */}
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Vendor
                </label>
                <select
                  value={filterVendor}
                  onChange={(e) => {
                    setFilterVendor(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-9 min-w-[140px] rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
                >
                  <option value="All">All</option>
                  {availableVendors.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Bill Date
                </label>
                <select
                  value={filterDateRange}
                  onChange={(e) => {
                    setFilterDateRange(e.target.value);
                    setDateChipVisible(e.target.value !== 'All Dates');
                  }}
                  className="h-9 min-w-[140px] rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
                >
                  <option value="This Year">This Year</option>
                  <option value="Last 30 days">Last 30 days</option>
                  <option value="All Dates">All Dates</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setFilterPopoverOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filters</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExportBillsCsv}
                title="Export bills CSV"
                aria-label="Export bills CSV"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSettingsDrawerOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Customize</span>
              </button>
            </div>

            {/* Filter Popover */}
            {filterPopoverOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setFilterPopoverOpen(false)}
                />
                <div className="absolute left-40 top-16 z-30 w-72 rounded-xl border border-neutral-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 text-[13px] font-semibold">
                    <span>Filter By</span>
                    <button
                      type="button"
                      onClick={() => setFilterPopoverOpen(false)}
                      className="text-neutral-400 hover:text-neutral-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="space-y-3 p-4 text-[13px]">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                        Status
                      </label>
                      <select
                        value={popoverStatusFilter}
                        onChange={(e) => setPopoverStatusFilter(e.target.value)}
                        className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5"
                      >
                        <option value="All">All</option>
                        <option value="Approved">Approved</option>
                        <option value="Needs review">Needs review</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                        Category
                      </label>
                      <select
                        value={popoverCategoryFilter}
                        onChange={(e) => setPopoverCategoryFilter(e.target.value)}
                        className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5"
                      >
                        <option value="All">All</option>
                        {categories.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setPopoverStatusFilter('All');
                        setPopoverCategoryFilter('All');
                        setFilterVendor('All');
                      }}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterPopoverOpen(false)}
                      className="rounded-lg bg-emerald-900 px-3 py-1.5 text-[12px] font-medium text-white"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {dateChipVisible && (
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[12px] text-neutral-800">
                <span>Bill Date: 01/01/2026-12/31/2026</span>
                <button
                  type="button"
                  onClick={() => {
                    setDateChipVisible(false);
                    setFilterDateRange('All Dates');
                  }}
                  aria-label="Clear date filter"
                  className="text-neutral-400 hover:text-neutral-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
            {activeTab === 'tab-review' && (
              <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    <th className="w-10 px-4 py-3">
                      <input type="checkbox" aria-label="Select all review bills" />
                    </th>
                    <th className="px-4 py-3">VENDOR</th>
                    <th className="px-4 py-3">DUE DATE ↑</th>
                    <th className="px-4 py-3 text-right">BILL AMOUNT</th>
                    <th className="px-4 py-3 text-right">OPEN BALANCE</th>
                    <th className="px-4 py-3">STATUS</th>
                    <th className="px-4 py-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {pagedTabBills.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center">
                        <div className="mx-auto max-w-md space-y-2">
                          <h3 className="text-[17px] font-medium text-neutral-950">
                            No bills found
                          </h3>
                          <p className="text-[13px] text-neutral-500">
                            Remove filters to find bills or select Upload files to create bills
                            automatically.
                          </p>
                          <button
                            type="button"
                            onClick={() => setUploadModalOpen(true)}
                            className="mt-1 text-[13px] font-medium text-blue-700 hover:underline"
                          >
                            Upload files
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    pagedTabBills.map((bill, idx) => (
                      <tr
                        key={bill.id}
                        className={`${
                          alternateRows && idx % 2 === 1 ? 'bg-neutral-50/40' : 'bg-white'
                        } hover:bg-neutral-50`}
                      >
                        <td className={`px-4 ${rowPaddingClass}`}>
                          <input
                            type="checkbox"
                            checked={!!selectedLandingIds[bill.id]}
                            onChange={(e) =>
                              setSelectedLandingIds((prev) => ({
                                ...prev,
                                [bill.id]: e.target.checked,
                              }))
                            }
                          />
                        </td>
                        <td className={`px-4 font-medium text-neutral-950 ${rowPaddingClass}`}>
                          {bill.vendor}
                        </td>
                        <td className={`px-4 tabular-nums ${rowPaddingClass}`}>{bill.dueDate}</td>
                        <td className={`px-4 text-right tabular-nums ${rowPaddingClass}`}>
                          {formatMoney(bill.amount)}
                        </td>
                        <td className={`px-4 text-right tabular-nums ${rowPaddingClass}`}>
                          {formatMoney(bill.openBalance)}
                        </td>
                        <td className={`px-4 ${rowPaddingClass}`}>
                          <span className="rounded border border-neutral-200 bg-white px-2 py-0.5 text-[11.5px] font-medium text-neutral-700">
                            {bill.approvalStatus || 'For review'}
                          </span>
                        </td>
                        <td className={`px-4 text-right ${rowPaddingClass}`}>
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => approveReviewBill(bill.id)}
                              className="text-[12.5px] font-medium text-emerald-800 hover:underline"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => openCreateBillView(bill)}
                              className="text-[12.5px] font-medium text-blue-700 hover:underline"
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {activeTab === 'tab-unpaid' && (
              <table className="w-full min-w-[920px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    <th className="w-10 px-4 py-3">
                      <input type="checkbox" aria-label="Select all unpaid bills" />
                    </th>
                    <th className="px-4 py-3">BILL</th>
                    <th className="px-4 py-3">SOURCE</th>
                    <th className="px-4 py-3">VENDOR ↑</th>
                    <th className="px-4 py-3">BILL NO</th>
                    <th className="px-4 py-3">BILL DATE</th>
                    <th className="px-4 py-3">CATEGORY</th>
                    <th className="px-4 py-3">DUE DATE</th>
                    <th className="px-4 py-3 text-right">BILL AMOUNT</th>
                    <th className="px-4 py-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {pagedTabBills.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-6 py-16 text-center">
                        <div className="mx-auto max-w-md space-y-2">
                          <h3 className="text-[17px] font-medium text-neutral-950">
                            No bills found
                          </h3>
                          <p className="text-[13px] text-neutral-500">
                            Select Upload files to create bills automatically or add a bill manually.
                          </p>
                          <button
                            type="button"
                            onClick={() => setUploadModalOpen(true)}
                            className="mt-1 text-[13px] font-medium text-blue-700 hover:underline"
                          >
                            Upload files
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    pagedTabBills.map((bill, idx) => (
                      <tr
                        key={bill.id}
                        className={`${
                          alternateRows && idx % 2 === 1 ? 'bg-neutral-50/40' : 'bg-white'
                        } hover:bg-neutral-50`}
                      >
                        <td className={`px-4 ${rowPaddingClass}`}>
                          <input
                            type="checkbox"
                            checked={!!selectedLandingIds[bill.id]}
                            onChange={(e) =>
                              setSelectedLandingIds((prev) => ({
                                ...prev,
                                [bill.id]: e.target.checked,
                              }))
                            }
                          />
                        </td>
                        <td className={`px-4 ${rowPaddingClass}`}>
                          <button
                            type="button"
                            onClick={() => openCreateBillView(bill)}
                            className="font-medium text-blue-700 hover:underline"
                          >
                            Bill
                          </button>
                        </td>
                        <td className={`px-4 text-neutral-500 ${rowPaddingClass}`}>
                          {bill.source || '—'}
                        </td>
                        <td className={`px-4 font-medium text-neutral-950 ${rowPaddingClass}`}>
                          {bill.vendor}
                        </td>
                        <td className={`px-4 tabular-nums ${rowPaddingClass}`}>{bill.billNo}</td>
                        <td className={`px-4 tabular-nums ${rowPaddingClass}`}>{bill.billDate}</td>
                        <td className={`px-4 ${rowPaddingClass}`}>{bill.category}</td>
                        <td className={`px-4 tabular-nums ${rowPaddingClass}`}>{bill.dueDate}</td>
                        <td className={`px-4 text-right tabular-nums font-medium ${rowPaddingClass}`}>
                          {formatMoney(bill.openBalance)}
                        </td>
                        <td className={`px-4 text-right ${rowPaddingClass}`}>
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPayBillIds({ [bill.id]: true });
                                setPayAmountsByBillId({
                                  [bill.id]: bill.openBalance.toFixed(2),
                                });
                                setViewMode('pay');
                              }}
                              className="text-[12.5px] font-medium text-blue-700 hover:underline"
                            >
                              Schedule payment
                            </button>
                            <button
                              type="button"
                              onClick={() => openCreateBillView(bill)}
                              className="text-[12.5px] text-neutral-600 hover:text-neutral-950"
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {activeTab === 'tab-paid' && (
              <table className="w-full min-w-[1040px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    <th className="w-10 px-4 py-3">
                      <input type="checkbox" aria-label="Select all paid bills" />
                    </th>
                    {columnsConfig
                      .filter((c) => c.visible)
                      .map((col) => (
                        <th
                          key={col.id}
                          className={`px-4 py-3 ${
                            col.id === 'billamount' ? 'text-right' : ''
                          }`}
                        >
                          {col.label.toUpperCase()}
                          {col.id === 'billdate' ? ' ↑' : ''}
                        </th>
                      ))}
                    <th className="px-4 py-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {pagedTabBills.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columnsConfig.filter((c) => c.visible).length + 2}
                        className="px-6 py-16 text-center text-neutral-500"
                      >
                        No paid bills match the active filters.
                      </td>
                    </tr>
                  ) : (
                    pagedTabBills.map((bill, idx) => {
                      const isExpanded = !!expandedPaidIds[bill.id];
                      const matchedPayment =
                        billPayments.find((p) => p.billIds.includes(bill.id)) ||
                        billPayments[0];
                      return (
                        <React.Fragment key={bill.id}>
                          <tr
                            onClick={() =>
                              setExpandedPaidIds((prev) => ({
                                ...prev,
                                [bill.id]: !prev[bill.id],
                              }))
                            }
                            className={`cursor-pointer ${
                              alternateRows && idx % 2 === 1 ? 'bg-neutral-50/40' : 'bg-white'
                            } hover:bg-neutral-50`}
                          >
                            <td
                              className={`px-4 ${rowPaddingClass}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input type="checkbox" />
                            </td>
                            {columnsConfig
                              .filter((c) => c.visible)
                              .map((col) => {
                                if (col.id === 'vendor') {
                                  return (
                                    <td key={col.id} className={`px-4 ${rowPaddingClass}`}>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openCreateBillView(bill);
                                        }}
                                        className="font-medium text-blue-700 hover:underline"
                                      >
                                        {bill.vendor}
                                      </button>
                                    </td>
                                  );
                                }
                                if (col.id === 'source')
                                  return (
                                    <td key={col.id} className={`px-4 ${rowPaddingClass}`}>
                                      {bill.source}
                                    </td>
                                  );
                                if (col.id === 'billno')
                                  return (
                                    <td
                                      key={col.id}
                                      className={`px-4 tabular-nums ${rowPaddingClass}`}
                                    >
                                      {bill.billNo}
                                    </td>
                                  );
                                if (col.id === 'billdate')
                                  return (
                                    <td
                                      key={col.id}
                                      className={`px-4 tabular-nums ${rowPaddingClass}`}
                                    >
                                      {bill.billDate}
                                    </td>
                                  );
                                if (col.id === 'category')
                                  return (
                                    <td key={col.id} className={`px-4 ${rowPaddingClass}`}>
                                      {bill.category}
                                    </td>
                                  );
                                if (col.id === 'class')
                                  return (
                                    <td key={col.id} className={`px-4 ${rowPaddingClass}`}>
                                      {bill.className}
                                    </td>
                                  );
                                if (col.id === 'location')
                                  return (
                                    <td key={col.id} className={`px-4 ${rowPaddingClass}`}>
                                      {bill.location}
                                    </td>
                                  );
                                if (col.id === 'memo')
                                  return (
                                    <td key={col.id} className={`px-4 ${rowPaddingClass}`}>
                                      {bill.memo}
                                    </td>
                                  );
                                if (col.id === 'duedate')
                                  return (
                                    <td
                                      key={col.id}
                                      className={`px-4 tabular-nums ${rowPaddingClass}`}
                                    >
                                      {bill.dueDate}
                                    </td>
                                  );
                                if (col.id === 'billamount')
                                  return (
                                    <td
                                      key={col.id}
                                      className={`px-4 text-right tabular-nums ${rowPaddingClass}`}
                                    >
                                      {formatMoney(bill.amount)}
                                    </td>
                                  );
                                return (
                                  <td
                                    key={col.id}
                                    className={`px-4 tabular-nums ${rowPaddingClass}`}
                                  >
                                    {bill.attachmentsCount}
                                  </td>
                                );
                              })}
                            <td
                              className={`px-4 text-right whitespace-nowrap ${rowPaddingClass}`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedPaidIds((prev) => ({
                                    ...prev,
                                    [bill.id]: !prev[bill.id],
                                  }));
                                }}
                                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-blue-700 hover:underline"
                              >
                                <span>Show payments</span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3 w-3" />
                                ) : (
                                  <ChevronDown className="h-3 w-3" />
                                )}
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-white">
                              <td
                                colSpan={columnsConfig.filter((c) => c.visible).length + 2}
                                className="border-t border-neutral-100 px-12 py-3.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-4 text-[13px]">
                                  <div className="flex flex-wrap items-center gap-6">
                                    <span>
                                      <span className="text-neutral-500">Payment date: </span>
                                      <span className="font-medium text-neutral-950 tabular-nums">
                                        {matchedPayment?.paymentDate || bill.billDate}
                                      </span>
                                    </span>
                                    <span>
                                      <span className="text-neutral-500">Amount: </span>
                                      <span className="font-medium text-neutral-950 tabular-nums">
                                        {formatMoney(matchedPayment?.amount || bill.amount)}
                                      </span>
                                    </span>
                                    <span>
                                      <span className="text-neutral-500">Pay from: </span>
                                      <span className="font-medium text-neutral-950">
                                        {matchedPayment?.paymentAccount || 'Offline | #To print'}
                                      </span>
                                    </span>
                                    <span>
                                      <span className="text-neutral-500">Payment status: </span>
                                      <span className="font-medium text-emerald-800">
                                        {matchedPayment?.status || 'Paid'}
                                      </span>
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-4">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openBillPaymentDetail(matchedPayment, bill.vendor)
                                      }
                                      className="font-medium text-blue-700 hover:underline"
                                    >
                                      View details
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedPaidIds((prev) => ({
                                          ...prev,
                                          [bill.id]: false,
                                        }))
                                      }
                                      aria-label="Collapse payment row"
                                      className="text-neutral-400 hover:text-neutral-800"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-end gap-4 text-[12px] text-neutral-500">
            <span className="tabular-nums">
              {filteredTabBills.length === 0
                ? '0 - 0 of 0 items'
                : `${(currentPage - 1) * rowsPerPage + 1} - ${Math.min(
                    currentPage * rowsPerPage,
                    filteredTabBills.length
                  )} of ${filteredTabBills.length} items`}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-6 w-6 items-center justify-center rounded border border-neutral-300 bg-white disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span>Page</span>
              <span className="rounded border border-neutral-300 bg-white px-2 py-0.5 tabular-nums text-neutral-900">
                {currentPage}
              </span>
              <span>of {totalPages}</span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-6 w-6 items-center justify-center rounded border border-neutral-300 bg-white disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================
          2. CREATE / EDIT BILL VIEW
         ============================================== */}
      {viewMode === 'create' && (
        <div className="flex flex-1 flex-col bg-white">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                aria-label="Back to Bills"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="text-[18px] font-semibold tracking-tight text-neutral-950">
                {editingBillId ? `Bill #${billNo}` : 'Bill'}
              </h1>
            </div>

            <div className="flex items-center gap-2 text-[13px] text-neutral-700">
              <button
                type="button"
                onClick={() => {
                  setEditingBillId(null);
                  setBillNo(String(101 + bills.length));
                  showToast('Copied bill into new draft');
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 hover:bg-neutral-50"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 hover:bg-neutral-50"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Give feedback</span>
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label="Help"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                aria-label="Close Bill"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[1380px] flex-1 space-y-6 bg-white px-4 py-6 sm:px-8">
            {/* Top Bill Details Box */}
            <div className="flex flex-col justify-between gap-6 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 lg:flex-row">
              <div className="flex-1 space-y-4">
                <div className="relative max-w-sm">
                  <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                    Vendor
                  </label>
                  <div className="flex">
                    <input
                      type="text"
                      value={billVendor}
                      onFocus={() => setVendorDropdownOpen(true)}
                      onChange={(e) => {
                        setBillVendor(e.target.value);
                        setVendorDropdownOpen(true);
                      }}
                      className="h-9 flex-1 rounded-l-lg border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-800 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setVendorDropdownOpen((o) => !o)}
                      aria-label="Toggle vendor list"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-r-lg border border-l-0 border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {vendorDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setVendorDropdownOpen(false)}
                      />
                      <div className="absolute left-0 top-16 z-30 w-full rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                        {!addingVendor ? (
                          <button
                            type="button"
                            onClick={() => setAddingVendor(true)}
                            className="flex w-full items-center gap-1.5 border-b border-neutral-200 px-3 py-2 text-left text-[12.5px] font-medium text-blue-700 hover:bg-neutral-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add new</span>
                          </button>
                        ) : (
                          <div className="flex gap-1.5 border-b border-neutral-200 p-2">
                            <input
                              type="text"
                              value={newVendorName}
                              onChange={(e) => setNewVendorName(e.target.value)}
                              placeholder="Vendor name"
                              className="h-7 flex-1 rounded border border-neutral-300 px-2 text-[12px]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = newVendorName.trim();
                                if (!trimmed) return;
                                setVendors((prev) => [trimmed, ...prev]);
                                setBillVendor(trimmed);
                                setBillMailingAddr(trimmed);
                                setNewVendorName('');
                                setAddingVendor(false);
                                setVendorDropdownOpen(false);
                              }}
                              className="rounded bg-emerald-900 px-2.5 text-[11px] font-medium text-white"
                            >
                              Add
                            </button>
                          </div>
                        )}
                        {availableVendors.map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => {
                              setBillVendor(v);
                              setBillMailingAddr(v);
                              setVendorDropdownOpen(false);
                            }}
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] hover:bg-neutral-50"
                          >
                            <span>{v}</span>
                            <span className="text-[11px] text-neutral-500">Vendor</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Vendor ACH Info Box */}
                <div className="max-w-xs rounded-lg border border-neutral-200 bg-white p-3 text-[12px] space-y-0.5">
                  <div className="font-semibold text-neutral-900">{billVendor || 'Vendor'}</div>
                  <div className="text-neutral-600">Bill Pay ACH info</div>
                  <div className="text-neutral-600">
                    {vendorAchConfigured ? (
                      <span className="font-medium text-emerald-800">
                        Verified ACH ending in {achAccount.slice(-4) || '8420'}
                      </span>
                    ) : (
                      <>
                        Missing{' '}
                        <button
                          type="button"
                          onClick={() => setAchModalOpen(true)}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          Add payment info
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Terms / Dates / Bill No */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Terms
                    </label>
                    <select
                      value={billTerms}
                      onChange={(e) => setBillTerms(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                    >
                      <option value="Due on receipt">Due on receipt</option>
                      <option value="Net 15">Net 15</option>
                      <option value="Net 30">Net 30</option>
                      <option value="Net 60">Net 60</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Bill date
                    </label>
                    <input
                      type="text"
                      value={billDate}
                      onChange={(e) => setBillDate(e.target.value)}
                      placeholder="MM/DD/YYYY"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Due date
                    </label>
                    <input
                      type="text"
                      value={billDueDate}
                      onChange={(e) => setBillDueDate(e.target.value)}
                      placeholder="MM/DD/YYYY"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Bill no.
                    </label>
                    <input
                      type="text"
                      value={billNo}
                      onChange={(e) => setBillNo(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                    />
                  </div>
                </div>

                <div className="max-w-sm">
                  <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                    Mailing address
                  </label>
                  <textarea
                    value={billMailingAddr}
                    onChange={(e) => setBillMailingAddr(e.target.value)}
                    className="h-20 w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px]"
                  />
                </div>
              </div>

              <div className="flex flex-col items-end justify-between gap-4 lg:min-w-[240px]">
                <div className="text-right">
                  <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Balance due
                  </div>
                  <div className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {formatMoney(createBillTotal)}
                  </div>
                </div>

                {createBillTotal > 0 && (
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveCreateBill('schedule')}
                      className="h-9 rounded-lg bg-emerald-900 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-950"
                    >
                      Schedule online payment
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveCreateBill('paid')}
                      className="h-9 rounded-lg border border-neutral-300 bg-white px-3.5 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      Mark as paid
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bill Line Items Table */}
            <div className="overflow-visible rounded-xl border border-neutral-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      <th className="w-10 px-2 py-3 text-center" />
                      <th className="w-10 px-2 py-3 text-center">#</th>
                      <th className="w-64 px-3 py-3">CATEGORY</th>
                      <th className="px-3 py-3">DESCRIPTION</th>
                      <th className="w-36 px-3 py-3 text-right">AMOUNT</th>
                      <th className="w-20 px-2 py-3 text-right" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {billLines.map((line, index) => (
                      <tr key={line.id} className="hover:bg-neutral-50/40">
                        <td className="px-2 py-2 text-center text-neutral-400">
                          <GripVertical className="mx-auto h-3.5 w-3.5" />
                        </td>
                        <td className="px-2 py-2 text-center text-[12px] text-neutral-500 tabular-nums">
                          {index + 1}
                        </td>
                        <td className="relative px-3 py-2">
                          <input
                            type="text"
                            value={line.category}
                            placeholder="Add new"
                            onFocus={() => setOpenCategoryRowId(line.id)}
                            onChange={(e) =>
                              setBillLines((prev) =>
                                prev.map((l) =>
                                  l.id === line.id ? { ...l, category: e.target.value } : l
                                )
                              )
                            }
                            className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] focus:border-emerald-800 focus:bg-white focus:outline-none"
                          />
                          {openCategoryRowId === line.id && (
                            <>
                              <div
                                className="fixed inset-0 z-20"
                                onClick={() => setOpenCategoryRowId(null)}
                              />
                              <div className="absolute left-3 top-11 z-30 max-h-60 w-72 overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                                <div className="flex gap-1 border-b border-neutral-200 p-2">
                                  <input
                                    type="text"
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    placeholder="+ Add new category"
                                    className="h-7 flex-1 rounded border border-neutral-300 px-2 text-[12px]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const trimmed = newCategoryName.trim();
                                      if (!trimmed) return;
                                      setCategories((prev) => [
                                        { name: trimmed, type: 'Expense' },
                                        ...prev,
                                      ]);
                                      setBillLines((prev) =>
                                        prev.map((l) =>
                                          l.id === line.id ? { ...l, category: trimmed } : l
                                        )
                                      );
                                      setNewCategoryName('');
                                      setOpenCategoryRowId(null);
                                    }}
                                    className="rounded bg-emerald-900 px-2 text-[11px] text-white"
                                  >
                                    Add
                                  </button>
                                </div>
                                {categories.map((cat) => (
                                  <button
                                    key={cat.name}
                                    type="button"
                                    onClick={() => {
                                      setBillLines((prev) =>
                                        prev.map((l) =>
                                          l.id === line.id ? { ...l, category: cat.name } : l
                                        )
                                      );
                                      setOpenCategoryRowId(null);
                                    }}
                                    className="flex w-full items-center justify-between px-3 py-2 text-left text-[12.5px] hover:bg-neutral-50"
                                  >
                                    <span>{cat.name}</span>
                                    <span className="text-[11px] text-neutral-500">{cat.type}</span>
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={line.description}
                            placeholder="Description"
                            onChange={(e) =>
                              setBillLines((prev) =>
                                prev.map((l) =>
                                  l.id === line.id ? { ...l, description: e.target.value } : l
                                )
                              )
                            }
                            className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] focus:border-emerald-800 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.amount}
                            placeholder="$0.00"
                            onChange={(e) =>
                              setBillLines((prev) =>
                                prev.map((l) =>
                                  l.id === line.id ? { ...l, amount: e.target.value } : l
                                )
                              )
                            }
                            className="h-8 w-full rounded border border-transparent px-1.5 text-right text-[13px] tabular-nums focus:border-emerald-800 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2 text-right">
                          <div className="inline-flex items-center gap-1.5 text-neutral-400">
                            <button
                              type="button"
                              title="Split / duplicate line"
                              onClick={() =>
                                setBillLines((prev) => [
                                  ...prev,
                                  {
                                    ...line,
                                    id: `bill-split-${Date.now()}`,
                                  },
                                ])
                              }
                              className="rounded p-1 hover:bg-neutral-100 hover:text-neutral-800"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete line"
                              onClick={() =>
                                setBillLines((prev) =>
                                  prev.length > 1
                                    ? prev.filter((l) => l.id !== line.id)
                                    : [createDraftLine(1)]
                                )
                              }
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setBillLines((prev) => [...prev, createDraftLine(prev.length + 1)])
                    }
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Add lines
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillLines([createDraftLine(1), createDraftLine(2)])}
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Clear all lines
                  </button>
                </div>
                <div className="flex items-center gap-4 text-[13.5px] font-semibold text-neutral-950">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMoney(createBillTotal)}</span>
                </div>
              </div>
            </div>

            {/* Memo & Attachments */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Memo
                </label>
                <textarea
                  value={billMemo}
                  onChange={(e) => setBillMemo(e.target.value)}
                  className="h-24 w-full resize-y rounded-lg border border-neutral-300 bg-white p-3 text-[13px]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Attachments
                </label>
                <input
                  ref={attachmentInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = e.target.files;
                    if (!files) return;
                    setBillAttachments((prev) => [
                      ...prev,
                      ...Array.from(files).map((f) => ({
                        id: `att-${Date.now()}-${f.name}`,
                        name: f.name,
                      })),
                    ]);
                  }}
                />
                <div
                  onClick={() => attachmentInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') attachmentInputRef.current?.click();
                  }}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white p-5 text-center hover:border-neutral-400"
                >
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700 hover:underline">
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>Add attachment</span>
                  </span>
                  <span className="mt-1 text-[11px] text-neutral-500">
                    Max file size: 20 MB
                  </span>
                </div>
                {billAttachments.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {billAttachments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded border border-neutral-200 px-3 py-1 text-[12px]"
                      >
                        <span>{a.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setBillAttachments((prev) => prev.filter((x) => x.id !== a.id))
                          }
                          className="text-neutral-400 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => openCreateBillView()}
                className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Clear
              </button>
            </div>

            <div className="relative flex items-center gap-5 text-[12.5px] font-medium text-neutral-700">
              <button
                type="button"
                onClick={() => setPrintBillModalOpen(true)}
                className="hover:text-neutral-950 hover:underline"
              >
                Print
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecVendor(billVendor);
                  setRecTerms(billTerms);
                  setRecMailingAddr(billMailingAddr);
                  setRecLines(billLines.map((l) => ({ ...l })));
                  setViewMode('recurring');
                }}
                className="hover:text-neutral-950 hover:underline"
              >
                Make recurring
              </button>
              <button
                type="button"
                onClick={() => setLayoutCustomizeOpen(true)}
                className="inline-flex items-center gap-1.5 hover:text-neutral-950 hover:underline"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
                <span>Customize</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((o) => !o)}
                  className="hover:text-neutral-950 hover:underline"
                >
                  <span className="inline-flex items-center gap-1">
                    <span>More</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </span>
                </button>
                {moreMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setMoreMenuOpen(false)}
                    />
                    <div className="absolute bottom-8 right-0 z-30 w-52 rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setEditingBillId(null);
                          setBillNo(String(101 + bills.length));
                          showToast('Copied bill');
                        }}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          if (editingBillId) deleteBill(editingBillId);
                          setViewMode('landing');
                        }}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] text-red-600 hover:bg-neutral-50"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          router.push('/vendor-credit');
                        }}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                      >
                        Copy to vendor credit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          showToast('Transaction journal balanced');
                        }}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                      >
                        Transaction journal
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSaveCreateBill('save')}
                className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
              >
                Save bill
              </button>
              <div className="relative inline-flex rounded-lg bg-emerald-900 text-white">
                <button
                  type="button"
                  onClick={() => handleSaveCreateBill('schedule')}
                  className="h-9 rounded-l-lg px-4 text-[13px] font-medium hover:bg-emerald-950"
                >
                  Save and schedule payment
                </button>
                <button
                  type="button"
                  onClick={() => setSaveBillMenuOpen((o) => !o)}
                  aria-label="More save actions"
                  className="h-9 rounded-r-lg border-l border-emerald-800 px-2.5 hover:bg-emerald-950"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {saveBillMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setSaveBillMenuOpen(false)}
                    />
                    <div className="absolute bottom-11 right-0 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 text-neutral-900 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setSaveBillMenuOpen(false);
                          handleSaveCreateBill('new');
                        }}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                      >
                        Save and new
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSaveBillMenuOpen(false);
                          handleSaveCreateBill('paid');
                        }}
                        className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                      >
                        Save and mark paid
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* ==============================================
          3. RECURRING BILL VIEW
         ============================================== */}
      {viewMode === 'recurring' && (
        <div className="flex flex-1 flex-col bg-white">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('create')}
                aria-label="Back to Bill"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="text-[18px] font-semibold tracking-tight text-neutral-950">Bill</h1>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('create')}
              aria-label="Close Recurring Bill"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="mx-auto w-full max-w-[1380px] flex-1 space-y-6 bg-white px-4 py-6 sm:px-8">
            <div className="flex flex-wrap items-end gap-4 border-b border-neutral-200 pb-5">
              <div className="mr-4 pb-1 text-[17px] font-medium text-neutral-950">
                Recurring Bill
              </div>
              <div className="w-52">
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Template name
                </label>
                <input
                  type="text"
                  value={recTemplateName}
                  onChange={(e) => setRecTemplateName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                />
              </div>
              <div className="w-40">
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Type
                </label>
                <select
                  value={recType}
                  onChange={(e) =>
                    setRecType(e.target.value as 'Scheduled' | 'Reminder' | 'Unscheduled')
                  }
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Reminder">Reminder</option>
                  <option value="Unscheduled">Unscheduled</option>
                </select>
              </div>
              <div className="flex items-end gap-2">
                <div className="w-20">
                  <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                    Create
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={recDaysAdvance}
                    onChange={(e) => setRecDaysAdvance(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px] tabular-nums"
                  />
                </div>
                <span className="pb-2 text-[13px] text-neutral-600">days in advance</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Vendor
                </label>
                <select
                  value={recVendor}
                  onChange={(e) => {
                    setRecVendor(e.target.value);
                    setRecMailingAddr(e.target.value);
                  }}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                >
                  <option value="">Choose a vendor</option>
                  {availableVendors.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Terms
                </label>
                <select
                  value={recTerms}
                  onChange={(e) => setRecTerms(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                >
                  <option value="Due on receipt">Due on receipt</option>
                  <option value="Net 15">Net 15</option>
                  <option value="Net 30">Net 30</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Mailing address
                </label>
                <textarea
                  value={recMailingAddr}
                  onChange={(e) => setRecMailingAddr(e.target.value)}
                  className="h-20 w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3 border-b border-neutral-200 pb-5">
              <div className="w-32">
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Interval
                </label>
                <select
                  value={recInterval}
                  onChange={(e) =>
                    setRecInterval(
                      e.target.value as 'Monthly' | 'Weekly' | 'Quarterly' | 'Yearly'
                    )
                  }
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px]"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Yearly">Yearly</option>
                </select>
              </div>
              <select
                value={recFreqUnit}
                onChange={(e) => setRecFreqUnit(e.target.value)}
                className="h-9 rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px]"
              >
                <option value="day">day</option>
                <option value="week">week</option>
              </select>
              <select
                value={recOrdinalDay}
                onChange={(e) => setRecOrdinalDay(e.target.value)}
                className="h-9 rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px]"
              >
                <option value="1st">1st</option>
                <option value="2nd">2nd</option>
                <option value="15th">15th</option>
              </select>
              <span className="pb-2 text-[13px] text-neutral-600">of every</span>
              <input
                type="number"
                min="1"
                value={recEveryCount}
                onChange={(e) => setRecEveryCount(e.target.value)}
                className="h-9 w-16 rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px] tabular-nums"
              />
              <span className="pb-2 text-[13px] text-neutral-600">month(s)</span>
              <div className="w-36">
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  Start date
                </label>
                <input
                  type="text"
                  value={recStartDate}
                  onChange={(e) => setRecStartDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                />
              </div>
              <div className="w-28">
                <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                  End
                </label>
                <select
                  value={recEndType}
                  onChange={(e) => setRecEndType(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px]"
                >
                  <option value="None">None</option>
                  <option value="After">After</option>
                  <option value="By">By</option>
                </select>
              </div>
            </div>

            {autopayBannerVisible && (
              <div className="flex items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-4">
                <div className="space-y-1.5">
                  <span className="inline-block rounded bg-pink-600 px-1.5 py-0.5 text-[9.5px] font-bold tracking-wider text-white uppercase">
                    NEW
                  </span>
                  <div className="text-[13px] font-semibold text-neutral-950">Autopay</div>
                  <p className="text-[12.5px] text-neutral-600">
                    Automate your spend. Set up automatic bill payments using Bill Pay.
                  </p>
                  <button
                    type="button"
                    onClick={() => showToast('Bill Pay Autopay enabled for this template')}
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium text-neutral-900 hover:bg-neutral-50"
                  >
                    Get Bill Pay
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setAutopayBannerVisible(false)}
                  className="text-neutral-400 hover:text-neutral-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    <th className="w-10 px-2 py-3 text-center">#</th>
                    <th className="w-64 px-3 py-3">CATEGORY</th>
                    <th className="px-3 py-3">DESCRIPTION</th>
                    <th className="w-36 px-3 py-3 text-right">AMOUNT</th>
                    <th className="w-16 px-2 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {recLines.map((line, index) => (
                    <tr key={line.id}>
                      <td className="px-2 py-2 text-center text-[12px] text-neutral-500 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          list="rec-bill-categories"
                          value={line.category}
                          placeholder="Add new"
                          onChange={(e) =>
                            setRecLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, category: e.target.value } : l
                              )
                            )
                          }
                          className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] focus:border-emerald-800 focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={line.description}
                          placeholder="Description"
                          onChange={(e) =>
                            setRecLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, description: e.target.value } : l
                              )
                            )
                          }
                          className="h-8 w-full rounded border border-transparent px-1.5 text-[13px] focus:border-emerald-800 focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          step="0.01"
                          value={line.amount}
                          placeholder="$0.00"
                          onChange={(e) =>
                            setRecLines((prev) =>
                              prev.map((l) =>
                                l.id === line.id ? { ...l, amount: e.target.value } : l
                              )
                            )
                          }
                          className="h-8 w-full rounded border border-transparent px-1.5 text-right text-[13px] tabular-nums focus:border-emerald-800 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setRecLines((prev) =>
                              prev.length > 1
                                ? prev.filter((l) => l.id !== line.id)
                                : [createDraftLine(1)]
                            )
                          }
                          className="rounded p-1 text-neutral-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <datalist id="rec-bill-categories">
                {categories.map((c) => (
                  <option key={c.name} value={c.name} />
                ))}
              </datalist>

              <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-4 py-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRecLines((prev) => [...prev, createDraftLine(prev.length + 1)])
                    }
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium"
                  >
                    Add lines
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecLines([createDraftLine(1), createDraftLine(2)])}
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-[12px] font-medium"
                  >
                    Clear all lines
                  </button>
                </div>
                <div className="text-[13.5px] font-semibold tabular-nums">
                  Total {formatMoney(recurringBillTotal)}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                Memo
              </label>
              <textarea
                value={recMemo}
                onChange={(e) => setRecMemo(e.target.value)}
                className="h-24 w-full max-w-lg resize-y rounded-lg border border-neutral-300 bg-white p-3 text-[13px]"
              />
            </div>
          </div>

          <footer className="sticky bottom-0 z-20 flex items-center justify-between border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('create')}
                className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setViewMode('create')}
                className="text-[13px] font-medium text-blue-700 hover:underline"
              >
                Cancel make recurring
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLayoutCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-700 hover:text-neutral-950"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
              <span>Customize</span>
            </button>
            <button
              type="button"
              onClick={handleSaveRecurringBillTemplate}
              className="h-9 rounded-lg bg-emerald-900 px-4 text-[13px] font-medium text-white hover:bg-emerald-950"
            >
              Save template
            </button>
          </footer>
        </div>
      )}

      {/* ==============================================
          4. PAY BILLS VIEW
         ============================================== */}
      {viewMode === 'pay' && (
        <div className="flex flex-1 flex-col bg-white">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                aria-label="Back to Bills"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="text-[18px] font-semibold tracking-tight text-neutral-950">
                Pay Bills
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Give feedback</span>
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label="Help"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                aria-label="Close Pay Bills"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[1380px] flex-1 space-y-5 bg-white px-4 py-6 sm:px-8">
            {/* Top Pay Bills Controls */}
            <div className="flex flex-col justify-between gap-5 rounded-xl border border-neutral-200 bg-white p-5 lg:flex-row lg:items-start">
              <div className="flex flex-wrap items-start gap-5">
                <div className="relative w-56">
                  <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                    Payment account
                  </label>
                  <button
                    type="button"
                    onClick={() => setPayAccountDropdownOpen((o) => !o)}
                    className="flex h-9 w-full items-center justify-between rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                  >
                    <span>{payAccount}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                  </button>
                  <div className="mt-1 text-[11.5px] text-neutral-500 tabular-nums">
                    Balance: {formatMoney(payAccountBalance)}
                  </div>

                  {payAccountDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setPayAccountDropdownOpen(false)}
                      />
                      <div className="absolute left-0 top-16 z-30 w-64 rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                        {!addingPayAccount ? (
                          <button
                            type="button"
                            onClick={() => setAddingPayAccount(true)}
                            className="flex w-full items-center gap-1.5 border-b border-neutral-200 px-3 py-2 text-left text-[12.5px] font-medium text-blue-700 hover:bg-neutral-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add new</span>
                          </button>
                        ) : (
                          <div className="flex gap-1 border-b border-neutral-200 p-2">
                            <input
                              type="text"
                              value={newPayAccountName}
                              onChange={(e) => setNewPayAccountName(e.target.value)}
                              placeholder="Account name"
                              className="h-7 flex-1 rounded border border-neutral-300 px-2 text-[12px]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = newPayAccountName.trim();
                                if (!trimmed) return;
                                setPayAccounts((prev) => [
                                  { name: trimmed, subtype: 'Bank' },
                                  ...prev,
                                ]);
                                setPayAccount(trimmed);
                                setNewPayAccountName('');
                                setAddingPayAccount(false);
                                setPayAccountDropdownOpen(false);
                              }}
                              className="rounded bg-emerald-900 px-2 text-[11px] text-white"
                            >
                              Add
                            </button>
                          </div>
                        )}
                        {payAccounts.map((acc) => (
                          <button
                            key={acc.name}
                            type="button"
                            onClick={() => {
                              setPayAccount(acc.name);
                              setPayAccountDropdownOpen(false);
                            }}
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-[12.5px] hover:bg-neutral-50"
                          >
                            <span>{acc.name}</span>
                            <span className="text-[11px] text-neutral-500">{acc.subtype}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="w-40">
                  <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                    Payment date
                  </label>
                  <input
                    type="text"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                  />
                </div>

                <div className="w-36">
                  <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                    Starting check no.
                  </label>
                  <input
                    type="text"
                    value={startingCheckNo}
                    onChange={(e) => setStartingCheckNo(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-7 text-[13px] text-neutral-800">
                  <input
                    type="checkbox"
                    checked={payPrintLater}
                    onChange={(e) => setPayPrintLater(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-800"
                  />
                  <span>Print later</span>
                </label>
              </div>

              <div className="text-right">
                <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  Total payment amount
                </div>
                <div className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                  {formatMoney(payBillsTotalPayment)}
                </div>
              </div>
            </div>

            {/* Filter Row */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                    Due Date
                  </label>
                  <select
                    value={payDueFilter}
                    onChange={(e) => {
                      setPayDueFilter(e.target.value);
                      setPayDueChipVisible(e.target.value !== 'All Dates');
                    }}
                    className="h-9 min-w-[160px] rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                  >
                    <option value="Last 12 months">Last 12 months</option>
                    <option value="Due today">Due today</option>
                    <option value="All Dates">All Dates</option>
                  </select>
                </div>
                {payDueChipVisible && (
                  <span className="inline-flex h-9 items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 text-[12px]">
                    <span>Due Date: 11/22/2025-11/22/2026</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPayDueChipVisible(false);
                        setPayDueFilter('All Dates');
                      }}
                      className="text-neutral-400 hover:text-neutral-900"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSettingsDrawerOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-medium"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Customize</span>
              </button>
            </div>

            {/* Multi-select floating bar */}
            {paySelectedCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-neutral-900 px-5 py-3 text-white shadow-lg">
                <div>
                  <div className="text-[13px] font-semibold">
                    {paySelectedCount} item{paySelectedCount === 1 ? '' : 's'} selected
                  </div>
                  <div className="text-[11.5px] text-neutral-400">
                    You can schedule up to 20 bills at a time.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const firstId = Object.keys(selectedPayBillIds).find(
                        (k) => selectedPayBillIds[k]
                      );
                      const first = unpaidBillsForPay.find((b) => b.id === firstId);
                      openBillPaymentDetail(undefined, first?.vendor);
                    }}
                    className="rounded-lg border border-neutral-600 px-3 py-1.5 text-[12px] font-medium hover:bg-neutral-800"
                  >
                    Schedule payment
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitPayBills('close')}
                    className="rounded-lg border border-neutral-600 px-3 py-1.5 text-[12px] font-medium hover:bg-neutral-800"
                  >
                    Save and close
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitPayBills('save')}
                    className="rounded-lg border border-neutral-600 px-3 py-1.5 text-[12px] font-medium hover:bg-neutral-800"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitPayBills('print')}
                    className="rounded-lg bg-emerald-800 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-emerald-700"
                  >
                    Save and print
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPayBillIds({});
                      setPayAmountsByBillId({});
                    }}
                    aria-label="Clear selection"
                    className="ml-2 text-neutral-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Pay Bills Table */}
            <div className="overflow-visible rounded-xl border border-neutral-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          checked={
                            unpaidBillsForPay.length > 0 &&
                            unpaidBillsForPay.every((b) => selectedPayBillIds[b.id])
                          }
                          onChange={(e) => handleTogglePayAll(e.target.checked)}
                          aria-label="Select all bills"
                        />
                      </th>
                      <th className="px-4 py-3">PAYEE</th>
                      <th className="px-4 py-3">REF NO.</th>
                      <th className="px-4 py-3">DUE DATE ↑</th>
                      <th className="px-4 py-3">STATUS</th>
                      <th className="px-4 py-3">BILL APPROVAL</th>
                      <th className="px-4 py-3 text-right">OPEN BALANCE</th>
                      <th className="px-4 py-3 text-right">CREDITS</th>
                      <th className="px-4 py-3 text-right">PAYMENT</th>
                      <th className="px-4 py-3 text-right">TOTAL AMOUNT</th>
                      <th className="px-4 py-3 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {unpaidBillsForPay.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="px-6 py-12 text-center text-neutral-500">
                          All unpaid bills have been settled.{' '}
                          <button
                            type="button"
                            onClick={() => openCreateBillView()}
                            className="font-medium text-blue-700 hover:underline"
                          >
                            Create another bill
                          </button>
                        </td>
                      </tr>
                    ) : (
                      unpaidBillsForPay.map((bill) => {
                        const isSelected = !!selectedPayBillIds[bill.id];
                        const paymentInput = payAmountsByBillId[bill.id] ?? '0.00';
                        const numericPay =
                          parseFloat(paymentInput.replace(/[^0-9.-]+/g, '')) || 0;
                        return (
                          <tr
                            key={bill.id}
                            onClick={() => handleTogglePayRow(bill)}
                            className={`cursor-pointer ${
                              isSelected ? 'bg-emerald-50/60' : 'bg-white hover:bg-neutral-50'
                            }`}
                          >
                            <td
                              className="px-4 py-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleTogglePayRow(bill)}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openBillPaymentDetail(undefined, bill.vendor);
                                }}
                                className="font-medium text-blue-700 hover:underline"
                              >
                                {bill.vendor}
                              </button>
                            </td>
                            <td className="px-4 py-3 tabular-nums">{bill.billNo}</td>
                            <td className="px-4 py-3 tabular-nums">{bill.dueDate}</td>
                            <td className="px-4 py-3 font-medium text-amber-700">Due today</td>
                            <td className="px-4 py-3 text-neutral-500">
                              {bill.approvalStatus || '—'}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {formatMoney(bill.openBalance)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {bill.credits > 0 ? formatMoney(bill.credits) : '-'}
                            </td>
                            <td
                              className="px-4 py-3 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                max={bill.openBalance}
                                value={paymentInput}
                                onFocus={() =>
                                  setSelectedPayBillIds((prev) => ({
                                    ...prev,
                                    [bill.id]: true,
                                  }))
                                }
                                onChange={(e) =>
                                  setPayAmountsByBillId((prev) => ({
                                    ...prev,
                                    [bill.id]: e.target.value,
                                  }))
                                }
                                className={`h-8 w-24 rounded-md border bg-white px-2 text-right text-[13px] tabular-nums focus:outline-none ${
                                  numericPay > 0
                                    ? 'border-emerald-800'
                                    : 'border-neutral-300'
                                }`}
                              />
                            </td>
                            <td className="px-4 py-3 text-right font-medium tabular-nums">
                              {formatMoney(numericPay)}
                            </td>
                            <td
                              className="relative px-4 py-3 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenScheduleRowId((curr) =>
                                    curr === bill.id ? null : bill.id
                                  )
                                }
                                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline whitespace-nowrap"
                              >
                                <span>Schedule payment</span>
                                <ChevronDown className="h-3 w-3" />
                              </button>

                              {openScheduleRowId === bill.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-20"
                                    onClick={() => setOpenScheduleRowId(null)}
                                  />
                                  <div className="absolute right-4 top-10 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-xl">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenScheduleRowId(null);
                                        openBillPaymentDetail(undefined, bill.vendor);
                                      }}
                                      className="flex w-full px-3.5 py-2 text-[13px] hover:bg-neutral-50"
                                    >
                                      Open Bill Payment
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenScheduleRowId(null);
                                        payBillsBatch({
                                          paymentAccount: payAccount,
                                          paymentDate: payDate,
                                          startingCheckNo,
                                          printLater: payPrintLater,
                                          items: [
                                            {
                                              billId: bill.id,
                                              amount: bill.openBalance,
                                            },
                                          ],
                                        });
                                        setActiveTab('tab-paid');
                                        setViewMode('landing');
                                      }}
                                      className="flex w-full px-3.5 py-2 text-[13px] hover:bg-neutral-50"
                                    >
                                      Save and close
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenScheduleRowId(null);
                                        payBillsBatch({
                                          paymentAccount: payAccount,
                                          paymentDate: payDate,
                                          startingCheckNo,
                                          printLater: payPrintLater,
                                          items: [
                                            {
                                              billId: bill.id,
                                              amount: bill.openBalance,
                                            },
                                          ],
                                        });
                                      }}
                                      className="flex w-full px-3.5 py-2 text-[13px] hover:bg-neutral-50"
                                    >
                                      Save
                                    </button>
                                  </div>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}

                    <tr className="border-t border-neutral-200 bg-white font-semibold text-neutral-950">
                      <td colSpan={6} className="px-4 py-3">
                        Total payment
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatMoney(
                          unpaidBillsForPay.reduce((s, b) => s + b.openBalance, 0)
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">$0.00</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatMoney(payBillsTotalPayment)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatMoney(payBillsTotalPayment)}
                      </td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <footer className="sticky bottom-0 z-20 flex items-center justify-between border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
            <button
              type="button"
              onClick={() => setViewMode('landing')}
              className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSubmitPayBills('save')}
                className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => handleSubmitPayBills('close')}
                className="h-9 rounded-lg bg-emerald-900 px-4 text-[13px] font-medium text-white hover:bg-emerald-950"
              >
                Save and close
              </button>
            </div>
          </footer>
        </div>
      )}

      {/* ==============================================
          5. BILL PAYMENT DETAIL VIEW
         ============================================== */}
      {viewMode === 'payment-detail' && (
        <div className="flex flex-1 flex-col bg-white">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                aria-label="Back to Bills"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="text-[18px] font-semibold tracking-tight text-neutral-950">
                Bill Payment #{detailRefNo || 'To print'}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Give feedback</span>
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label="Help"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                aria-label="Close Bill Payment"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[1380px] flex-1 space-y-6 bg-white px-4 py-6 sm:px-8">
            <div className="flex flex-col justify-between gap-6 rounded-xl border border-neutral-200 bg-white p-5 lg:flex-row">
              <div className="flex-1 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="relative">
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Payee
                    </label>
                    <div className="flex">
                      <input
                        type="text"
                        value={detailPayee}
                        onFocus={() => setDetailPayeeOpen(true)}
                        onChange={(e) => setDetailPayee(e.target.value)}
                        className="h-9 flex-1 rounded-l-lg border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={() => setDetailPayeeOpen((o) => !o)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-r-lg border border-l-0 border-neutral-300 bg-white"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {detailPayeeOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setDetailPayeeOpen(false)}
                        />
                        <div className="absolute left-0 top-16 z-30 w-full rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                          {availableVendors.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => {
                                setDetailPayee(v);
                                setDetailAddress(v);
                                setDetailPayeeOpen(false);
                              }}
                              className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] hover:bg-neutral-50"
                            >
                              <span>{v}</span>
                              <span className="text-[11px] text-neutral-500">Vendor</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Bank/Credit account
                    </label>
                    <select
                      value={detailAccount}
                      onChange={(e) => setDetailAccount(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                    >
                      <option value="Choose an account">Choose an account</option>
                      <option value="Cash">Cash</option>
                      <option value="Operating Checking">Operating Checking</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-2 text-[13px] text-neutral-700 tabular-nums">
                    Balance {formatMoney(detailAccount === 'Cash' ? metrics.cashAccountBalance : 0)}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Mailing address
                    </label>
                    <textarea
                      value={detailAddress}
                      onChange={(e) => setDetailAddress(e.target.value)}
                      className="h-20 w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Payment date
                    </label>
                    <input
                      type="text"
                      value={detailDate}
                      onChange={(e) => setDetailDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                      Ref no.
                    </label>
                    <input
                      type="text"
                      value={detailRefNo}
                      onChange={(e) => setDetailRefNo(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                </div>
              </div>

              <div className="text-right lg:min-w-[200px]">
                <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  Amount paid
                </div>
                <div className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                  {formatMoney(detailTotalPaid)}
                </div>
              </div>
            </div>

            {/* Outstanding Transactions Table */}
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 bg-white px-4 py-3.5">
                <h2 className="text-[15px] font-semibold text-neutral-950">
                  Outstanding Transactions
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-neutral-500">Amount</span>
                  <input
                    type="text"
                    readOnly
                    value={formatMoney(detailTotalPaid)}
                    className="h-9 w-32 rounded-lg border border-neutral-300 bg-white px-3 text-right text-[13px] font-medium tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-white px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={detailSearchBillNo}
                    onChange={(e) => setDetailSearchBillNo(e.target.value)}
                    placeholder="Find Bill No."
                    className="h-8 w-44 rounded-lg border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                  <span className="inline-flex h-8 items-center rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700">
                    All
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsDrawerOpen(true)}
                  aria-label="Table settings"
                  className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      <th className="w-10 px-4 py-3">
                        <input type="checkbox" aria-label="Select all transactions" />
                      </th>
                      <th className="px-4 py-3">DESCRIPTION</th>
                      <th className="px-4 py-3">DUE DATE ▲</th>
                      <th className="px-4 py-3 text-right">ORIGINAL AMOUNT</th>
                      <th className="px-4 py-3 text-right">OPEN BALANCE</th>
                      <th className="px-4 py-3 text-right">PAYMENT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {outstandingDetailRows.map((bill) => (
                      <tr key={bill.id} className="hover:bg-neutral-50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={!!detailSelectedBillIds[bill.id]}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setDetailSelectedBillIds((prev) => ({
                                ...prev,
                                [bill.id]: checked,
                              }));
                              setDetailBillPaymentInputs((prev) => ({
                                ...prev,
                                [bill.id]: checked
                                  ? (bill.openBalance > 0 ? bill.openBalance : bill.amount).toFixed(2)
                                  : '',
                              }));
                            }}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => openCreateBillView(bill)}
                            className="font-medium text-blue-700 hover:underline"
                          >
                            Bill # {bill.billNo} ({bill.billDate})
                          </button>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{bill.dueDate}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatMoney(bill.amount)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatMoney(bill.openBalance > 0 ? bill.openBalance : 140)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={detailBillPaymentInputs[bill.id] || ''}
                            onChange={(e) => {
                              const v = e.target.value;
                              setDetailBillPaymentInputs((prev) => ({
                                ...prev,
                                [bill.id]: v,
                              }));
                              setDetailSelectedBillIds((prev) => ({
                                ...prev,
                                [bill.id]: parseFloat(v) > 0,
                              }));
                            }}
                            className="h-8 w-28 rounded-lg border border-neutral-300 bg-white px-2 text-right text-[13px] tabular-nums focus:border-emerald-800 focus:outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="max-w-lg">
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                Memo
              </label>
              <textarea
                value={detailMemo}
                onChange={(e) => setDetailMemo(e.target.value)}
                className="h-24 w-full resize-y rounded-lg border border-neutral-300 bg-white p-3 text-[13px]"
              />
            </div>
          </div>

          <footer className="sticky bottom-0 z-20 flex items-center justify-between border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
            <button
              type="button"
              onClick={() => setViewMode('landing')}
              className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800"
            >
              Cancel
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setDetailMoreOpen((o) => !o)}
                className="text-[13px] font-medium text-neutral-700 hover:underline"
              >
                More
              </button>
              {detailMoreOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setDetailMoreOpen(false)}
                  />
                  <div className="absolute bottom-8 left-1/2 z-30 w-48 -translate-x-1/2 rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setDetailMoreOpen(false);
                        if (activePaymentId) voidBillPayment(activePaymentId);
                        setViewMode('landing');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Void
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDetailMoreOpen(false);
                        showToast('Transaction journal balanced');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Transaction journal
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="relative inline-flex rounded-lg bg-emerald-900 text-white">
              <button
                type="button"
                onClick={() => {
                  if (activePaymentId) {
                    updateBillPayment(activePaymentId, {
                      payee: detailPayee,
                      paymentAccount: detailAccount,
                      mailingAddress: detailAddress,
                      paymentDate: detailDate,
                      refNo: detailRefNo,
                      memo: detailMemo,
                      amount: detailTotalPaid,
                    });
                  } else {
                    const paidItems = outstandingDetailRows
                      .map((b) => ({
                        billId: b.id,
                        amount:
                          parseFloat(detailBillPaymentInputs[b.id] || '0') || 0,
                      }))
                      .filter((i) => i.amount > 0);
                    if (paidItems.length > 0) {
                      payBillsBatch({
                        paymentAccount: detailAccount === 'Choose an account' ? 'Cash' : detailAccount,
                        paymentDate: detailDate,
                        startingCheckNo: detailRefNo,
                        printLater: detailRefNo.toLowerCase().includes('print'),
                        memo: detailMemo,
                        items: paidItems,
                      });
                    } else {
                      showToast('Bill payment saved');
                    }
                  }
                  setActiveTab('tab-paid');
                  setViewMode('landing');
                }}
                className="h-9 rounded-l-lg px-4 text-[13px] font-medium hover:bg-emerald-950"
              >
                Save and close
              </button>
              <button
                type="button"
                onClick={() => setDetailSaveMenuOpen((o) => !o)}
                aria-label="More save options"
                className="h-9 rounded-r-lg border-l border-emerald-800 px-2.5 hover:bg-emerald-950"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {detailSaveMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setDetailSaveMenuOpen(false)}
                  />
                  <div className="absolute bottom-11 right-0 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 text-neutral-900 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setDetailSaveMenuOpen(false);
                        window.print();
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Save and print
                    </button>
                  </div>
                </>
              )}
            </div>
          </footer>
        </div>
      )}

      {/* ==============================================
          TABLE SETTINGS SLIDE-OVER DRAWER
         ============================================== */}
      <AnimatePresence>
        {settingsDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSettingsDrawerOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2 }}
              className="relative z-10 flex h-full w-80 flex-col border-l border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
                <h2 className="text-[15px] font-semibold text-neutral-950">Table settings</h2>
                <button
                  type="button"
                  onClick={() => setSettingsDrawerOpen(false)}
                  className="text-neutral-400 hover:text-neutral-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 divide-y divide-neutral-200 overflow-y-auto px-5">
                <div className="space-y-3 py-5">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-neutral-900">
                    <SlidersHorizontal className="h-4 w-4" />
                    <span>Sort</span>
                  </div>
                  <div className="space-y-2 rounded-lg border border-neutral-200 p-3">
                    <select
                      value={sortField}
                      onChange={(e) =>
                        setSortField(
                          e.target.value as 'Bill Date' | 'Due Date' | 'Amount' | 'Vendor'
                        )
                      }
                      className="h-8 w-full rounded border border-neutral-300 bg-white px-2 text-[12.5px]"
                    >
                      <option value="Bill Date">Bill Date</option>
                      <option value="Due Date">Due Date</option>
                      <option value="Vendor">Vendor</option>
                      <option value="Amount">Amount</option>
                    </select>
                    <select
                      value={sortDir}
                      onChange={(e) =>
                        setSortDir(e.target.value as 'Ascending' | 'Descending')
                      }
                      className="h-8 w-full rounded border border-neutral-300 bg-white px-2 text-[12.5px]"
                    >
                      <option value="Ascending">Ascending</option>
                      <option value="Descending">Descending</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3 py-5 text-[13px]">
                  <div className="font-semibold text-neutral-900">Rows</div>
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-500">
                      Rows per page
                    </label>
                    <select
                      value={rowsPerPage}
                      onChange={(e) => setRowsPerPage(Number(e.target.value))}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5"
                    >
                      <option value={50}>50</option>
                      <option value={75}>75</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-500">Row height</label>
                    <select
                      value={rowHeight}
                      onChange={(e) => setRowHeight(e.target.value as 'Cozy' | 'Compact')}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5"
                    >
                      <option value="Cozy">Cozy</option>
                      <option value="Compact">Compact</option>
                    </select>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      checked={alternateRows}
                      onChange={(e) => setAlternateRows(e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-800"
                    />
                    <span>Alternate row color</span>
                  </label>
                </div>

                <div className="space-y-3 py-5 text-[13px]">
                  <div className="font-semibold text-neutral-900">Columns</div>
                  <p className="text-[12px] text-neutral-500">
                    Reorder or toggle visible table columns
                  </p>
                  <div className="space-y-2">
                    {columnsConfig.map((col, idx) => (
                      <div key={col.id} className="flex items-center justify-between gap-2">
                        <label className="flex flex-1 cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={col.visible}
                            onChange={(e) =>
                              setColumnsConfig((prev) =>
                                prev.map((c) =>
                                  c.id === col.id ? { ...c, visible: e.target.checked } : c
                                )
                              )
                            }
                            className="h-4 w-4 rounded accent-emerald-800"
                          />
                          <span>{col.label}</span>
                        </label>
                        <div className="flex items-center gap-0.5 text-neutral-400">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveColumn(idx, -1)}
                            className="rounded p-1 hover:bg-neutral-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === columnsConfig.length - 1}
                            onClick={() => moveColumn(idx, 1)}
                            className="rounded p-1 hover:bg-neutral-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==============================================
          AUTOFILL UPLOAD MODAL
         ============================================== */}
      <AnimatePresence>
        {uploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setUploadModalOpen(false)}
              className="fixed inset-0 bg-black/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 text-center shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="absolute right-4 top-4 text-neutral-400 hover:text-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center justify-center gap-2 text-lg font-semibold text-neutral-950">
                <Sparkles className="h-4 w-4 text-blue-700" />
                <span>Autofill multiple bills</span>
              </div>
              <p className="mt-1 text-[13px] text-neutral-500">
                Each document you add becomes one new bill for review
              </p>

              <input
                ref={fileUploadRef}
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.heic"
                onChange={(e) => handleUploadAutofillFiles(e.target.files)}
                className="hidden"
              />

              <div className="my-5 flex flex-col items-center gap-3 rounded-lg border border-dashed border-neutral-300 bg-white p-8">
                <Upload className="h-6 w-6 text-neutral-400" />
                <p className="text-[13px] text-neutral-800">
                  Drag and drop documents here or select files from your device
                </p>
                <p className="text-[11px] text-neutral-500">
                  Supported formats: PDF, PNG, JPEG, HEIC.
                </p>
                <button
                  type="button"
                  onClick={() => fileUploadRef.current?.click()}
                  className="mt-1 rounded-lg bg-emerald-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-emerald-950"
                >
                  Upload from this device
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Email Settings Modal */}
      {emailSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="text-[15px] font-semibold">Manage email settings</h3>
              <button type="button" onClick={() => setEmailSettingsOpen(false)}>
                <X className="h-4 w-4 text-neutral-400" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-neutral-700">
                Receipt &amp; bill intake address
              </label>
              <input
                type="text"
                value={forwardingEmail}
                onChange={(e) => setForwardingEmail(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-300 px-3 text-[13px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmailSettingsOpen(false)}
                className="rounded-lg border border-neutral-300 px-3.5 py-1.5 text-[12.5px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmailSettingsOpen(false);
                  showToast('Email intake settings saved');
                }}
                className="rounded-lg bg-emerald-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Vendor ACH Modal */}
      {achModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="text-[15px] font-semibold">Add Bill Pay ACH Info</h3>
              <button type="button" onClick={() => setAchModalOpen(false)}>
                <X className="h-4 w-4 text-neutral-400" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[12px] text-neutral-700">Routing number</label>
                <input
                  type="text"
                  value={achRouting}
                  onChange={(e) => setAchRouting(e.target.value)}
                  placeholder="9 digits"
                  className="h-9 w-full rounded-lg border border-neutral-300 px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-neutral-700">Account number</label>
                <input
                  type="text"
                  value={achAccount}
                  onChange={(e) => setAchAccount(e.target.value)}
                  placeholder="Account number"
                  className="h-9 w-full rounded-lg border border-neutral-300 px-3 text-[13px]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAchModalOpen(false)}
                className="rounded-lg border border-neutral-300 px-3.5 py-1.5 text-[12.5px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setVendorAchConfigured(true);
                  setAchModalOpen(false);
                  showToast('Saved vendor ACH payment info');
                }}
                className="rounded-lg bg-emerald-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Save ACH
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Bill Preview Modal */}
      {printBillModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <h3 className="text-[15px] font-semibold">Bill #{billNo} Voucher</h3>
              <button type="button" onClick={() => setPrintBillModalOpen(false)}>
                <X className="h-4 w-4 text-neutral-400" />
              </button>
            </div>
            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-neutral-500">Vendor</span>
                <span className="font-medium">{billVendor}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Due Date</span>
                <span className="tabular-nums">{billDueDate}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold">
                <span>Balance Due</span>
                <span className="tabular-nums">{formatMoney(createBillTotal)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPrintBillModalOpen(false)}
                className="rounded-lg border border-neutral-300 px-3.5 py-1.5 text-[12.5px]"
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
          </div>
        </div>
      )}

      {/* Feedback & Help Modals */}
      {feedbackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">Give feedback</h3>
              <button type="button" onClick={() => setFeedbackOpen(false)}>
                <X className="h-4 w-4 text-neutral-400" />
              </button>
            </div>
            <textarea
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Share feedback on Bills & Pay Bills..."
              className="h-24 w-full resize-none rounded-lg border border-neutral-300 p-3 text-[13px]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="rounded-lg border border-neutral-300 px-3.5 py-1.5 text-[12.5px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedbackText('');
                  setFeedbackOpen(false);
                  showToast('Feedback submitted');
                }}
                className="rounded-lg bg-emerald-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">Bills &amp; Pay Bills Guide</h3>
              <button type="button" onClick={() => setHelpOpen(false)}>
                <X className="h-4 w-4 text-neutral-400" />
              </button>
            </div>
            <p className="text-[12.5px] leading-relaxed text-neutral-600">
              Use <strong>Add bill</strong> to record vendor bills, <strong>Pay bills</strong> to
              select and settle open bills across accounts, and click <strong>Show payments</strong>{' '}
              → <strong>View details</strong> on Paid rows to inspect individual bill payments.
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
          </div>
        </div>
      )}

      <CustomizeLayoutModal
        open={layoutCustomizeOpen}
        onClose={() => setLayoutCustomizeOpen(false)}
        docType={viewMode === 'recurring' ? 'Recurring Bill' : 'Bill'}
        docNumber={viewMode === 'recurring' ? recTemplateName || 'Template' : billNo}
        recipientName={
          viewMode === 'recurring'
            ? recVendor || billVendor || 'Vendor'
            : billVendor || 'Vendor'
        }
        docDate={viewMode === 'recurring' ? recStartDate : billDate}
        dueDate={billDueDate}
        terms={viewMode === 'recurring' ? recTerms : billTerms}
        lines={(viewMode === 'recurring' ? recLines : billLines).map((l) => {
          const amt = parseFloat(l.amount.replace(/[^0-9.-]+/g, '')) || 0;
          return {
            title: l.category || 'Expense',
            description: l.description,
            qty: 1,
            rate: amt,
            amount: amt,
          };
        })}
        subtotal={viewMode === 'recurring' ? recurringBillTotal : createBillTotal}
        total={viewMode === 'recurring' ? recurringBillTotal : createBillTotal}
      />
    </div>
  );
}
