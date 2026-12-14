'use client';

import React, { createContext, useContext, useState, useSyncExternalStore } from 'react';
import {
  WIDGET_CATALOG,
  ACTION_CATALOG,
  INITIAL_REGISTER_ENTRIES,
  type RegisterEntry,
} from '@/lib/dashboard-data';
import { CheckCircle2 } from 'lucide-react';

export interface DashboardMetrics {
  notPaid: number;
  paid: number;
  deposited: number;
  bankBalance: number;
  cashAccountBalance: number;
  income: number;
  expenses: number;
}

export interface SalesReceiptRecord {
  id: string;
  receiptNo: string;
  customerName: string;
  email: string;
  date: string;
  paymentType: 'record' | 'charge';
  paymentMethod: string;
  depositTo: string;
  total: number;
  createdAt: string;
}

export interface BankDepositRecord {
  id: string;
  account: string;
  date: string;
  memo: string;
  otherFundsTotal: number;
  cashBackAmount: number;
  total: number;
  lineCount: number;
  createdAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  customerName: string;
  email: string;
  terms: string;
  invoiceDate: string;
  dueDate: string;
  total: number;
  depositAmount: number;
  balanceDue: number;
  status: 'draft' | 'sent';
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  payee: string;
  paymentAccount: string;
  paymentDate: string;
  paymentMethod: string;
  refNo: string;
  memo: string;
  total: number;
  primaryCategory: string;
  createdAt: string;
}

export interface EstimateRecord {
  id: string;
  estimateNo: string;
  customerName: string;
  email: string;
  estimateDate: string;
  expirationDate: string;
  acceptedBy: string;
  acceptedDate: string;
  total: number;
  status: 'draft' | 'sent' | 'accepted';
  createdAt: string;
}

export interface CustomerRecord {
  id: string;
  title: string;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  companyName: string;
  displayName: string;
  email: string;
  phone: string;
  cc: string;
  bcc: string;
  mobile: string;
  fax: string;
  other: string;
  website: string;
  printOnCheckName: string;
  isSubCustomer: boolean;
  marketingOptIn: boolean;
  billingStreet1: string;
  billingStreet2: string;
  billingCity: string;
  billingState: string;
  billingZip: string;
  billingCountry: string;
  shippingSameAsBilling: boolean;
  shippingStreet1: string;
  shippingCity: string;
  shippingState: string;
  shippingZip: string;
  notes: string;
  attachments: { id: string; name: string; sizeLabel: string }[];
  paymentMethod: string;
  terms: string;
  deliveryMethod: string;
  language: string;
  taxExemption: string;
  openBalance: number;
  overdueBalance: number;
  asOfDate: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface CustomerNoteRecord {
  id: string;
  customerId: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
}

export interface CustomerTaskRecord {
  id: string;
  customerId: string;
  name: string;
  description: string;
  assignedTo: string;
  dueDate: string;
  priority: '-' | 'High' | 'Medium' | 'Low';
  completed: boolean;
  attachments: { id: string; name: string; sizeLabel: string }[];
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  customerId: string;
  customerName: string;
  invoiceNo?: string;
  paymentType: 'record' | 'charge';
  paymentDate: string;
  referenceNo: string;
  paymentMethod: string;
  depositTo: string;
  amount: number;
  memo: string;
  attachments: { id: string; name: string; sizeLabel: string }[];
  createdAt: string;
}

export interface PaymentLinkRecord {
  id: string;
  stripeLinkId: string;
  url: string;
  title: string;
  amount: number;
  customerName: string;
  recipientEmail: string;
  recipientPhone: string;
  deliveryMode: 'now' | 'schedule';
  scheduledAt: string;
  status: 'Sent' | 'Scheduled';
  createdAt: string;
}

export interface RecurringTemplateRecord {
  id: string;
  kind?: 'sales-receipt' | 'payment';
  templateName: string;
  type: 'Scheduled' | 'Reminder' | 'Unscheduled';
  createDaysInAdvance: string;
  customerId: string;
  customerName: string;
  email: string;
  cc: string;
  bcc: string;
  autoSendEmails: boolean;
  autoCharge?: boolean;
  printLater: boolean;
  interval: 'Monthly' | 'Daily' | 'Weekly' | 'Yearly';
  frequencyUnit: string;
  ordinalDay: string;
  everyCount: string;
  startDate: string;
  endType: string;
  billingAddress: string;
  paymentMethod: string;
  referenceNo: string;
  depositTo: string;
  memo?: string;
  total: number;
  createdAt: string;
}

export interface StatementRecord {
  id: string;
  statementDate: string;
  statementType: 'Balance Forward' | 'Open Item (Last 365 days)' | 'Transaction Statement';
  balanceStatus: 'Open' | 'All' | 'Overdue';
  startDate: string;
  endDate: string;
  customerId: string;
  customerName: string;
  email: string;
  balance: number;
  status: 'saved' | 'sent';
  createdAt: string;
}

export interface BillLineItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  className?: string;
}

export interface BillRecord {
  id: string;
  billNo: string;
  vendor: string;
  source: string;
  terms: string;
  billDate: string;
  dueDate: string;
  mailingAddress: string;
  category: string;
  className: string;
  location: string;
  memo: string;
  amount: number;
  openBalance: number;
  credits: number;
  status: 'for-review' | 'unpaid' | 'paid';
  approvalStatus: string;
  attachmentsCount: number;
  lines: BillLineItem[];
  createdAt: string;
}

export interface BillPaymentRecord {
  id: string;
  refNo: string;
  payee: string;
  paymentAccount: string;
  mailingAddress: string;
  paymentDate: string;
  amount: number;
  memo: string;
  billIds: string[];
  status: 'Paid' | 'Scheduled' | 'Voided';
  createdAt: string;
}

export interface CheckRecord {
  id: string;
  checkNo: string;
  payee: string;
  payeeType: string;
  bankAccount: string;
  mailingAddress: string;
  paymentDate: string;
  printLater: boolean;
  memo: string;
  amount: number;
  lines: BillLineItem[];
  status: 'Saved' | 'Printed' | 'Voided';
  createdAt: string;
}

interface WorkspaceStateSnapshot {
  metrics: DashboardMetrics;
  entries: RegisterEntry[];
  salesReceipts: SalesReceiptRecord[];
  bankDeposits: BankDepositRecord[];
  invoices: InvoiceRecord[];
  recordedExpenses: ExpenseRecord[];
  estimates: EstimateRecord[];
  payments: PaymentRecord[];
  paymentLinks: PaymentLinkRecord[];
  recurringTemplates: RecurringTemplateRecord[];
  statements: StatementRecord[];
  bills: BillRecord[];
  billPayments: BillPaymentRecord[];
  checks: CheckRecord[];
  customers: CustomerRecord[];
  customerNotes: CustomerNoteRecord[];
  customerTasks: CustomerTaskRecord[];
}

const INITIAL_CUSTOMERS: CustomerRecord[] = [
  {
    id: 'sample-customer',
    title: '',
    firstName: 'Sample',
    middleName: '',
    lastName: 'Customer',
    suffix: '',
    companyName: '',
    displayName: 'Sample Customer',
    email: '',
    phone: '',
    cc: '',
    bcc: '',
    mobile: '',
    fax: '',
    other: '',
    website: '',
    printOnCheckName: 'Sample Customer',
    isSubCustomer: false,
    marketingOptIn: false,
    billingStreet1: '',
    billingStreet2: '',
    billingCity: '',
    billingState: '',
    billingZip: '',
    billingCountry: '',
    shippingSameAsBilling: true,
    shippingStreet1: '',
    shippingCity: '',
    shippingState: '',
    shippingZip: '',
    notes: '',
    attachments: [],
    paymentMethod: '',
    terms: '',
    deliveryMethod: 'None',
    language: 'English',
    taxExemption: '',
    openBalance: 5.0,
    overdueBalance: 0.0,
    asOfDate: '2026-11-22',
    status: 'Active',
    createdAt: '2026-11-01T10:00:00.000Z',
  },
  {
    id: 'cust-1',
    title: '',
    firstName: 'Walk',
    middleName: '',
    lastName: 'Customer',
    suffix: '',
    companyName: 'Retail Walk-In',
    displayName: 'Walk Type customer 2026-12-13',
    email: 'walk.type.customer@example.com',
    phone: '(415) 555-0142',
    cc: '',
    bcc: '',
    mobile: '',
    fax: '',
    other: '',
    website: '',
    printOnCheckName: 'Walk Type customer 2026-12-13',
    isSubCustomer: false,
    marketingOptIn: true,
    billingStreet1: '412 Market Street',
    billingStreet2: 'Suite 300',
    billingCity: 'San Francisco',
    billingState: 'CA',
    billingZip: '94105',
    billingCountry: 'US',
    shippingSameAsBilling: true,
    shippingStreet1: '412 Market Street',
    shippingCity: 'San Francisco',
    shippingState: 'CA',
    shippingZip: '94105',
    notes: 'Converted from Retail walk-in inquiry.',
    attachments: [],
    paymentMethod: 'Credit Card',
    terms: 'Due on receipt',
    deliveryMethod: 'Email',
    language: 'English',
    taxExemption: '',
    openBalance: 0.0,
    overdueBalance: 0.0,
    asOfDate: '2026-12-13',
    status: 'Active',
    createdAt: '2026-12-13T09:00:00.000Z',
  },
  {
    id: 'cust-2',
    title: '',
    firstName: 'Northwind',
    middleName: '',
    lastName: 'Billing',
    suffix: '',
    companyName: 'Northwind Studio LLC',
    displayName: 'Northwind Studio LLC',
    email: 'billing@northwindstudio.com',
    phone: '(212) 555-0194',
    cc: '',
    bcc: '',
    mobile: '',
    fax: '',
    other: '',
    website: 'https://northwindstudio.com',
    printOnCheckName: 'Northwind Studio LLC',
    isSubCustomer: false,
    marketingOptIn: true,
    billingStreet1: '128 Mercer Street',
    billingStreet2: 'Floor 4',
    billingCity: 'New York',
    billingState: 'NY',
    billingZip: '10012',
    billingCountry: 'US',
    shippingSameAsBilling: true,
    shippingStreet1: '128 Mercer Street',
    shippingCity: 'New York',
    shippingState: 'NY',
    shippingZip: '10012',
    notes: 'Net 30 retainer account.',
    attachments: [],
    paymentMethod: 'ACH Transfer',
    terms: 'Net 30',
    deliveryMethod: 'Email',
    language: 'English',
    taxExemption: '',
    openBalance: 0.0,
    overdueBalance: 0.0,
    asOfDate: '2026-12-01',
    status: 'Active',
    createdAt: '2026-12-01T08:30:00.000Z',
  },
];

const WIDGETS_STORAGE_KEY = 'unsaid_dashboard_widgets_v1';
const FAVORITES_STORAGE_KEY = 'unsaid_favorite_actions_v1';
const LEDGER_STORAGE_KEY = 'unsaid_ledger_state_v1';

const DEFAULT_WIDGET_STATE: Record<string, boolean> = Object.fromEntries(
  WIDGET_CATALOG.map((w) => [w.id, w.defaultEnabled])
);
const DEFAULT_WIDGET_JSON = JSON.stringify(DEFAULT_WIDGET_STATE);

const DEFAULT_FAVORITE_IDS: string[] = ACTION_CATALOG.filter((a) => a.defaultFavorite).map(
  (a) => a.id
);
const DEFAULT_FAVORITES_JSON = JSON.stringify(DEFAULT_FAVORITE_IDS);

const INITIAL_BILLS: BillRecord[] = [
  {
    id: 'bill-unpaid-101',
    billNo: '101',
    vendor: 'Microsoft',
    source: '',
    terms: 'Due on receipt',
    billDate: '11/22/2026',
    dueDate: '11/22/2026',
    mailingAddress: 'Microsoft',
    category: 'Cost of Goods Sold',
    className: '',
    location: '',
    memo: '',
    amount: 150.0,
    openBalance: 150.0,
    credits: 0,
    status: 'unpaid',
    approvalStatus: '',
    attachmentsCount: 0,
    lines: [
      {
        id: 'bill-line-101-1',
        category: 'Cost of Goods Sold',
        description: 'Cloud & workspace licensing',
        amount: 150.0,
      },
    ],
    createdAt: '2026-11-22T09:00:00.000Z',
  },
  {
    id: 'bill-paid-101',
    billNo: '101',
    vendor: 'Microsoft',
    source: '',
    terms: 'Due on receipt',
    billDate: '11/22/2026',
    dueDate: '11/22/2026',
    mailingAddress: 'Microsoft',
    category: 'Cost of Goods Sold',
    className: '',
    location: '',
    memo: '',
    amount: 150.0,
    openBalance: 0.0,
    credits: 0,
    status: 'paid',
    approvalStatus: 'Approved',
    attachmentsCount: 0,
    lines: [
      {
        id: 'bill-line-paid-101-1',
        category: 'Cost of Goods Sold',
        description: 'Enterprise subscription billing',
        amount: 150.0,
      },
    ],
    createdAt: '2026-11-22T08:30:00.000Z',
  },
];

const INITIAL_BILL_PAYMENTS: BillPaymentRecord[] = [
  {
    id: 'bp-101',
    refNo: 'To print',
    payee: 'Microsoft',
    paymentAccount: 'Offline | #To print',
    mailingAddress: 'Microsoft',
    paymentDate: '11/22/2026',
    amount: 150.0,
    memo: '',
    billIds: ['bill-paid-101'],
    status: 'Paid',
    createdAt: '2026-11-22T09:30:00.000Z',
  },
];

const DEFAULT_LEDGER_STATE: WorkspaceStateSnapshot = {
  metrics: {
    notPaid: 5.0,
    paid: 0.0,
    deposited: 0.0,
    bankBalance: 0.0,
    cashAccountBalance: -10.0,
    income: 0.0,
    expenses: 10.0,
  },
  entries: INITIAL_REGISTER_ENTRIES,
  salesReceipts: [],
  bankDeposits: [],
  invoices: [],
  recordedExpenses: [],
  estimates: [],
  payments: [],
  paymentLinks: [],
  recurringTemplates: [],
  statements: [],
  bills: INITIAL_BILLS,
  billPayments: INITIAL_BILL_PAYMENTS,
  checks: [],
  customers: INITIAL_CUSTOMERS,
  customerNotes: [],
  customerTasks: [],
};
const DEFAULT_LEDGER_JSON = JSON.stringify(DEFAULT_LEDGER_STATE);

function subscribeStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('unsaid-local-update', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('unsaid-local-update', callback);
  };
}

function getWidgetsSnapshot(): string {
  try {
    return localStorage.getItem(WIDGETS_STORAGE_KEY) || DEFAULT_WIDGET_JSON;
  } catch {
    return DEFAULT_WIDGET_JSON;
  }
}

function getFavoritesSnapshot(): string {
  try {
    return localStorage.getItem(FAVORITES_STORAGE_KEY) || DEFAULT_FAVORITES_JSON;
  } catch {
    return DEFAULT_FAVORITES_JSON;
  }
}

function getLedgerSnapshot(): string {
  try {
    return localStorage.getItem(LEDGER_STORAGE_KEY) || DEFAULT_LEDGER_JSON;
  } catch {
    return DEFAULT_LEDGER_JSON;
  }
}

interface WorkspaceContextValue {
  enabledWidgets: Record<string, boolean>;
  favoriteActionIds: string[];
  metrics: DashboardMetrics;
  entries: RegisterEntry[];
  salesReceipts: SalesReceiptRecord[];
  bankDeposits: BankDepositRecord[];
  invoices: InvoiceRecord[];
  recordedExpenses: ExpenseRecord[];
  estimates: EstimateRecord[];
  payments: PaymentRecord[];
  paymentLinks: PaymentLinkRecord[];
  recurringTemplates: RecurringTemplateRecord[];
  statements: StatementRecord[];
  bills: BillRecord[];
  billPayments: BillPaymentRecord[];
  checks: CheckRecord[];
  customers: CustomerRecord[];
  customerNotes: CustomerNoteRecord[];
  customerTasks: CustomerTaskRecord[];
  saveWidgets: (next: Record<string, boolean>) => void;
  saveFavorites: (ids: string[]) => void;
  submitQuickEntry: (payload: {
    actionId: string;
    title: string;
    amount: number;
    category: string;
  }) => void;
  recordSalesReceipt: (receipt: Omit<SalesReceiptRecord, 'id' | 'createdAt'>) => void;
  recordBankDeposit: (deposit: Omit<BankDepositRecord, 'id' | 'createdAt'>) => void;
  recordInvoice: (invoice: Omit<InvoiceRecord, 'id' | 'createdAt'>) => void;
  recordExpense: (expense: Omit<ExpenseRecord, 'id' | 'createdAt'>) => void;
  recordEstimate: (estimate: Omit<EstimateRecord, 'id' | 'createdAt'>) => void;
  recordCustomerPayment: (payment: Omit<PaymentRecord, 'id' | 'createdAt'>) => void;
  recordPaymentLink: (link: Omit<PaymentLinkRecord, 'id' | 'createdAt'>) => void;
  recordRecurringTemplate: (
    tpl: Omit<RecurringTemplateRecord, 'id' | 'createdAt'>
  ) => void;
  recordStatements: (
    items: Omit<StatementRecord, 'id' | 'createdAt'>[]
  ) => void;
  saveBill: (
    bill: Omit<BillRecord, 'id' | 'createdAt'> & { id?: string }
  ) => BillRecord;
  approveReviewBill: (billId: string) => void;
  deleteBill: (billId: string) => void;
  payBillsBatch: (payload: {
    paymentAccount: string;
    paymentDate: string;
    startingCheckNo: string;
    printLater: boolean;
    printNow?: boolean;
    memo?: string;
    items: { billId: string; amount: number }[];
  }) => BillPaymentRecord;
  updateBillPayment: (
    paymentId: string,
    patch: Partial<BillPaymentRecord>
  ) => void;
  voidBillPayment: (paymentId: string) => void;
  recordCheck: (check: Omit<CheckRecord, 'id' | 'createdAt'>) => CheckRecord;
  markChecksPrinted: (checkIds: string[]) => void;
  voidCheck: (checkId: string) => void;
  saveCustomer: (
    customer: Omit<CustomerRecord, 'id' | 'createdAt'> & { id?: string }
  ) => CustomerRecord;
  toggleCustomerStatus: (customerId: string) => void;
  addCustomerNote: (note: Omit<CustomerNoteRecord, 'id' | 'createdAt'>) => void;
  addCustomerTask: (task: Omit<CustomerTaskRecord, 'id' | 'createdAt'>) => void;
  toggleCustomerTask: (taskId: string) => void;
  deleteCustomerTask: (taskId: string) => void;
  exportSummaryCsv: () => void;
  showToast: (msg: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const widgetsRaw = useSyncExternalStore(
    subscribeStorage,
    getWidgetsSnapshot,
    () => DEFAULT_WIDGET_JSON
  );
  const favoritesRaw = useSyncExternalStore(
    subscribeStorage,
    getFavoritesSnapshot,
    () => DEFAULT_FAVORITES_JSON
  );
  const ledgerRaw = useSyncExternalStore(
    subscribeStorage,
    getLedgerSnapshot,
    () => DEFAULT_LEDGER_JSON
  );

  const enabledWidgets: Record<string, boolean> = (() => {
    try {
      return { ...DEFAULT_WIDGET_STATE, ...JSON.parse(widgetsRaw) };
    } catch {
      return DEFAULT_WIDGET_STATE;
    }
  })();

  const favoriteActionIds: string[] = (() => {
    try {
      return JSON.parse(favoritesRaw);
    } catch {
      return DEFAULT_FAVORITE_IDS;
    }
  })();

  const ledgerState: WorkspaceStateSnapshot = (() => {
    try {
      const parsed = JSON.parse(ledgerRaw);
      return {
        metrics: { ...DEFAULT_LEDGER_STATE.metrics, ...(parsed.metrics || {}) },
        entries: Array.isArray(parsed.entries) ? parsed.entries : INITIAL_REGISTER_ENTRIES,
        salesReceipts: Array.isArray(parsed.salesReceipts) ? parsed.salesReceipts : [],
        bankDeposits: Array.isArray(parsed.bankDeposits) ? parsed.bankDeposits : [],
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
        recordedExpenses: Array.isArray(parsed.recordedExpenses) ? parsed.recordedExpenses : [],
        estimates: Array.isArray(parsed.estimates) ? parsed.estimates : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        paymentLinks: Array.isArray(parsed.paymentLinks) ? parsed.paymentLinks : [],
        recurringTemplates: Array.isArray(parsed.recurringTemplates)
          ? parsed.recurringTemplates
          : [],
        statements: Array.isArray(parsed.statements) ? parsed.statements : [],
        bills:
          Array.isArray(parsed.bills) && parsed.bills.length > 0
            ? parsed.bills
            : INITIAL_BILLS,
        billPayments:
          Array.isArray(parsed.billPayments) && parsed.billPayments.length > 0
            ? parsed.billPayments
            : INITIAL_BILL_PAYMENTS,
        checks: Array.isArray(parsed.checks) ? parsed.checks : [],
        customers:
          Array.isArray(parsed.customers) && parsed.customers.length > 0
            ? parsed.customers
            : INITIAL_CUSTOMERS,
        customerNotes: Array.isArray(parsed.customerNotes) ? parsed.customerNotes : [],
        customerTasks: Array.isArray(parsed.customerTasks) ? parsed.customerTasks : [],
      };
    } catch {
      return DEFAULT_LEDGER_STATE;
    }
  })();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const persistLedger = (next: WorkspaceStateSnapshot) => {
    try {
      localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('unsaid-local-update'));
    } catch {
      // ignore
    }
  };

  const saveWidgets = (next: Record<string, boolean>) => {
    try {
      localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('unsaid-local-update'));
    } catch {
      // ignore
    }
    showToast('Dashboard layout saved');
  };

  const saveFavorites = (ids: string[]) => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
      window.dispatchEvent(new Event('unsaid-local-update'));
    } catch {
      // ignore
    }
    showToast('Quick actions updated');
  };

  const submitQuickEntry = (payload: {
    actionId: string;
    title: string;
    amount: number;
    category: string;
  }) => {
    const isExpense =
      payload.category === 'Cost of goods sold' ||
      payload.category === 'Operating expense' ||
      payload.actionId.includes('expense') ||
      payload.actionId.includes('bill');

    const isDeposit =
      payload.category === 'Bank deposit' || payload.actionId.includes('deposit');

    const signedAmount = isExpense ? -payload.amount : payload.amount;

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: '2026-12-13',
      description: payload.title,
      category: payload.category,
      amount: signedAmount,
    };

    const prev = ledgerState.metrics;
    const nextMetrics: DashboardMetrics = isExpense
      ? {
          ...prev,
          expenses: prev.expenses + payload.amount,
          cashAccountBalance: prev.cashAccountBalance - payload.amount,
          bankBalance: prev.bankBalance - payload.amount,
        }
      : isDeposit
        ? {
            ...prev,
            deposited: prev.deposited + payload.amount,
            paid: prev.paid + payload.amount,
            cashAccountBalance: prev.cashAccountBalance + payload.amount,
            bankBalance: prev.bankBalance + payload.amount,
            income: prev.income + payload.amount,
          }
        : {
            ...prev,
            notPaid: prev.notPaid + payload.amount,
          };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
    });

    showToast(`Recorded ${payload.title}`);
  };

  const recordSalesReceipt = (receipt: Omit<SalesReceiptRecord, 'id' | 'createdAt'>) => {
    const newReceipt: SalesReceiptRecord = {
      ...receipt,
      id: `sr-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: receipt.date || '2026-12-13',
      description: `Sales Receipt #${receipt.receiptNo} — ${receipt.customerName || 'Walk-in customer'}`,
      category: `Sales receipt (${receipt.depositTo || 'Cash'})`,
      amount: receipt.total,
    };

    const prev = ledgerState.metrics;
    const isCashOrBank =
      receipt.depositTo === 'Cash' || receipt.depositTo === 'Operating Checking';

    const nextMetrics: DashboardMetrics = {
      ...prev,
      paid: prev.paid + receipt.total,
      deposited: isCashOrBank ? prev.deposited + receipt.total : prev.deposited,
      income: prev.income + receipt.total,
      bankBalance: isCashOrBank ? prev.bankBalance + receipt.total : prev.bankBalance,
      cashAccountBalance:
        receipt.depositTo === 'Cash'
          ? prev.cashAccountBalance + receipt.total
          : prev.cashAccountBalance,
    };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      salesReceipts: [newReceipt, ...ledgerState.salesReceipts],
    });

    showToast(`Sales Receipt #${receipt.receiptNo} recorded`);
  };

  const recordBankDeposit = (deposit: Omit<BankDepositRecord, 'id' | 'createdAt'>) => {
    const newDeposit: BankDepositRecord = {
      ...deposit,
      id: `dep-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: deposit.date || '2026-12-13',
      description: `Bank Deposit (${deposit.account})${deposit.memo ? ` — ${deposit.memo}` : ''}`,
      category: `Bank deposit (${deposit.lineCount} ${deposit.lineCount === 1 ? 'item' : 'items'})`,
      amount: deposit.total,
    };

    const prev = ledgerState.metrics;
    const nextMetrics: DashboardMetrics = {
      ...prev,
      deposited: prev.deposited + deposit.total,
      paid: prev.paid + deposit.total,
      income: prev.income + deposit.otherFundsTotal,
      bankBalance: prev.bankBalance + deposit.total,
      cashAccountBalance:
        deposit.account === 'Cash'
          ? prev.cashAccountBalance + deposit.total
          : prev.cashAccountBalance,
    };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      salesReceipts: ledgerState.salesReceipts,
      bankDeposits: [newDeposit, ...ledgerState.bankDeposits],
    });

    showToast(`Bank deposit of $${deposit.total.toFixed(2)} saved to ${deposit.account}`);
  };

  const recordInvoice = (invoice: Omit<InvoiceRecord, 'id' | 'createdAt'>) => {
    const newInvoice: InvoiceRecord = {
      ...invoice,
      id: `inv-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: invoice.invoiceDate || '2026-12-13',
      description: `Invoice #${invoice.invoiceNo} — ${invoice.customerName || 'Customer'}`,
      category: invoice.status === 'sent' ? 'Pending receivable' : 'Invoice draft',
      amount: invoice.balanceDue,
    };

    const prev = ledgerState.metrics;
    const nextMetrics: DashboardMetrics = {
      ...prev,
      notPaid: prev.notPaid + invoice.balanceDue,
      paid: prev.paid + invoice.depositAmount,
      deposited: prev.deposited + invoice.depositAmount,
      bankBalance: prev.bankBalance + invoice.depositAmount,
    };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      invoices: [newInvoice, ...ledgerState.invoices],
    });

    showToast(
      invoice.status === 'sent'
        ? `Invoice #${invoice.invoiceNo} saved and sent`
        : `Invoice #${invoice.invoiceNo} saved`
    );
  };

  const recordExpense = (expense: Omit<ExpenseRecord, 'id' | 'createdAt'>) => {
    const newExpense: ExpenseRecord = {
      ...expense,
      id: `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: expense.paymentDate || '2026-12-13',
      description: `Expense — ${expense.payee || 'Vendor'}${expense.memo ? ` (${expense.memo})` : ''}`,
      category: expense.primaryCategory || 'Operating expense',
      amount: -expense.total,
    };

    const prev = ledgerState.metrics;
    const isCashOrBank =
      expense.paymentAccount === 'Cash' || expense.paymentAccount === 'Operating Checking';

    const nextMetrics: DashboardMetrics = {
      ...prev,
      expenses: prev.expenses + expense.total,
      bankBalance: isCashOrBank ? prev.bankBalance - expense.total : prev.bankBalance,
      cashAccountBalance:
        expense.paymentAccount === 'Cash'
          ? prev.cashAccountBalance - expense.total
          : prev.cashAccountBalance,
    };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      recordedExpenses: [newExpense, ...ledgerState.recordedExpenses],
    });

    showToast(`Recorded $${expense.total.toFixed(2)} expense`);
  };

  const recordEstimate = (estimate: Omit<EstimateRecord, 'id' | 'createdAt'>) => {
    const newEstimate: EstimateRecord = {
      ...estimate,
      id: `est-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: estimate.estimateDate || '2026-12-13',
      description: `Estimate #${estimate.estimateNo} — ${estimate.customerName || 'Customer'}`,
      category:
        estimate.status === 'accepted'
          ? 'Accepted estimate'
          : estimate.status === 'sent'
            ? 'Sent estimate'
            : 'Open estimate',
      amount: estimate.total,
    };

    persistLedger({
      ...ledgerState,
      entries: [newEntry, ...ledgerState.entries],
      estimates: [newEstimate, ...ledgerState.estimates],
    });

    showToast(
      estimate.status === 'sent'
        ? `Estimate #${estimate.estimateNo} saved and sent`
        : `Estimate #${estimate.estimateNo} saved`
    );
  };

  const recordCustomerPayment = (payment: Omit<PaymentRecord, 'id' | 'createdAt'>) => {
    const newPayment: PaymentRecord = {
      ...payment,
      id: `pay-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: payment.paymentDate || '2026-12-13',
      description: `Payment — ${payment.customerName}${payment.invoiceNo ? ` (Invoice #${payment.invoiceNo})` : ''}`,
      category: `Customer payment (${payment.depositTo || 'Cash'})`,
      amount: payment.amount,
    };

    const prev = ledgerState.metrics;
    const isCashOrBank =
      payment.depositTo === 'Cash' || payment.depositTo === 'Operating Checking';

    const nextMetrics: DashboardMetrics = {
      ...prev,
      notPaid: Math.max(0, prev.notPaid - payment.amount),
      paid: prev.paid + payment.amount,
      deposited: isCashOrBank ? prev.deposited + payment.amount : prev.deposited,
      income: prev.income + payment.amount,
      bankBalance: isCashOrBank ? prev.bankBalance + payment.amount : prev.bankBalance,
      cashAccountBalance:
        payment.depositTo === 'Cash'
          ? prev.cashAccountBalance + payment.amount
          : prev.cashAccountBalance,
    };

    const nextCustomers = ledgerState.customers.map((c) => {
      if (c.id === payment.customerId || c.displayName === payment.customerName) {
        return {
          ...c,
          openBalance: Math.max(0, c.openBalance - payment.amount),
          overdueBalance: Math.max(0, c.overdueBalance - payment.amount),
        };
      }
      return c;
    });

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      payments: [newPayment, ...ledgerState.payments],
      customers: nextCustomers,
    });

    showToast(
      `Recorded $${payment.amount.toFixed(2)} payment from ${payment.customerName}`
    );
  };

  const recordPaymentLink = (link: Omit<PaymentLinkRecord, 'id' | 'createdAt'>) => {
    const newLink: PaymentLinkRecord = {
      ...link,
      id: `plink-rec-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const recipient =
      [link.recipientEmail, link.recipientPhone].filter(Boolean).join(' · ') ||
      link.customerName ||
      'Customer';

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date:
        link.deliveryMode === 'schedule' && link.scheduledAt
          ? link.scheduledAt.slice(0, 10)
          : '2026-12-13',
      description: `Stripe Payment Link (${link.status}) — ${link.title} → ${recipient}`,
      category: 'Pending receivable',
      amount: link.amount,
    };

    const prev = ledgerState.metrics;
    const nextMetrics: DashboardMetrics = {
      ...prev,
      notPaid: prev.notPaid + link.amount,
    };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      paymentLinks: [newLink, ...ledgerState.paymentLinks],
    });

    showToast(
      link.deliveryMode === 'schedule'
        ? `Payment link scheduled for ${link.scheduledAt || 'later'} to ${recipient}`
        : `Stripe payment link sent to ${recipient}`
    );
  };

  const recordRecurringTemplate = (
    tpl: Omit<RecurringTemplateRecord, 'id' | 'createdAt'>
  ) => {
    const newTpl: RecurringTemplateRecord = {
      ...tpl,
      id: `rec-tpl-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const isPayment = tpl.kind === 'payment';
    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: tpl.startDate || '2026-12-13',
      description: `Recurring ${isPayment ? 'Payment' : 'Template'} "${tpl.templateName}" (${tpl.interval}) — ${tpl.customerName || 'Customer'}`,
      category: `${isPayment ? 'Recurring payment' : 'Recurring sales receipt'} (${tpl.type})`,
      amount: tpl.total,
    };

    persistLedger({
      ...ledgerState,
      entries: [newEntry, ...ledgerState.entries],
      recurringTemplates: [newTpl, ...ledgerState.recurringTemplates],
    });

    showToast(
      `Saved recurring ${isPayment ? 'payment' : 'sales receipt'} template "${tpl.templateName}"`
    );
  };

  const recordStatements = (items: Omit<StatementRecord, 'id' | 'createdAt'>[]) => {
    if (items.length === 0) return;
    const nowIso = new Date().toISOString();
    const created: StatementRecord[] = items.map((item, idx) => ({
      ...item,
      id: `stmt-${Date.now()}-${idx}`,
      createdAt: nowIso,
    }));

    const sentCount = created.filter((c) => c.status === 'sent').length;
    const newEntries: RegisterEntry[] = created.map((c, idx) => ({
      id: `reg-stmt-${Date.now()}-${idx}`,
      date: c.statementDate || '2026-12-13',
      description: `Customer Statement (${c.statementType}) — ${c.customerName}`,
      category: c.status === 'sent' ? 'Statement sent' : 'Statement draft',
      amount: c.balance,
    }));

    persistLedger({
      ...ledgerState,
      entries: [...newEntries, ...ledgerState.entries],
      statements: [...created, ...ledgerState.statements],
    });

    showToast(
      sentCount > 0
        ? `Saved and sent ${sentCount} statement${sentCount === 1 ? '' : 's'}`
        : `Saved ${created.length} customer statement${created.length === 1 ? '' : 's'}`
    );
  };

  const saveBill = (
    bill: Omit<BillRecord, 'id' | 'createdAt'> & { id?: string }
  ): BillRecord => {
    const existing = bill.id
      ? ledgerState.bills.find((b) => b.id === bill.id)
      : undefined;

    const record: BillRecord = existing
      ? { ...existing, ...bill, id: existing.id, createdAt: existing.createdAt }
      : {
          ...bill,
          id: `bill-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };

    const nextBills = existing
      ? ledgerState.bills.map((b) => (b.id === existing.id ? record : b))
      : [record, ...ledgerState.bills];

    const newEntry: RegisterEntry = {
      id: `reg-bill-${Date.now()}`,
      date: record.billDate || '2026-12-13',
      description: `Bill #${record.billNo || 'Draft'} — ${record.vendor}`,
      category: record.category || 'Accounts payable',
      amount: -record.amount,
    };

    persistLedger({
      ...ledgerState,
      entries: existing ? ledgerState.entries : [newEntry, ...ledgerState.entries],
      bills: nextBills,
    });

    showToast(
      existing
        ? `Updated Bill #${record.billNo || record.vendor}`
        : `Saved Bill #${record.billNo || 'new'} for ${record.vendor}`
    );
    return record;
  };

  const approveReviewBill = (billId: string) => {
    const target = ledgerState.bills.find((b) => b.id === billId);
    if (!target) return;
    persistLedger({
      ...ledgerState,
      bills: ledgerState.bills.map((b) =>
        b.id === billId ? { ...b, status: 'unpaid', approvalStatus: 'Approved' } : b
      ),
    });
    showToast(`Moved ${target.vendor} bill to Unpaid`);
  };

  const deleteBill = (billId: string) => {
    persistLedger({
      ...ledgerState,
      bills: ledgerState.bills.filter((b) => b.id !== billId),
    });
    showToast('Bill deleted');
  };

  const payBillsBatch = (payload: {
    paymentAccount: string;
    paymentDate: string;
    startingCheckNo: string;
    printLater: boolean;
    printNow?: boolean;
    memo?: string;
    items: { billId: string; amount: number }[];
  }): BillPaymentRecord => {
    const totalPaid = payload.items.reduce((sum, item) => sum + item.amount, 0);
    const firstBill = ledgerState.bills.find((b) => b.id === payload.items[0]?.billId);
    const paymentRecord: BillPaymentRecord = {
      id: `bp-${Date.now()}`,
      refNo: payload.printLater ? 'To print' : payload.startingCheckNo || '1',
      payee: firstBill?.vendor || 'Vendor',
      paymentAccount: payload.paymentAccount,
      mailingAddress: firstBill?.mailingAddress || firstBill?.vendor || '',
      paymentDate: payload.paymentDate || '12/13/2026',
      amount: totalPaid,
      memo: payload.memo || '',
      billIds: payload.items.map((i) => i.billId),
      status: 'Paid',
      createdAt: new Date().toISOString(),
    };

    const nextBills = ledgerState.bills.map((b) => {
      const matched = payload.items.find((i) => i.billId === b.id);
      if (!matched) return b;
      const remaining = Math.max(0, Number((b.openBalance - matched.amount).toFixed(2)));
      return {
        ...b,
        openBalance: remaining,
        status: remaining <= 0 ? ('paid' as const) : ('unpaid' as const),
      };
    });

    const isCashOrBank =
      payload.paymentAccount === 'Cash' || payload.paymentAccount === 'Operating Checking';
    const prev = ledgerState.metrics;
    const nextMetrics: DashboardMetrics = {
      ...prev,
      expenses: prev.expenses + totalPaid,
      bankBalance: isCashOrBank ? prev.bankBalance - totalPaid : prev.bankBalance,
      cashAccountBalance:
        payload.paymentAccount === 'Cash'
          ? prev.cashAccountBalance - totalPaid
          : prev.cashAccountBalance,
    };

    const newEntry: RegisterEntry = {
      id: `reg-bp-${Date.now()}`,
      date: payload.paymentDate || '2026-12-13',
      description: `Bill Payment (${paymentRecord.refNo}) — ${paymentRecord.payee}`,
      category: `Bill payment (${payload.paymentAccount})`,
      amount: -totalPaid,
    };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      bills: nextBills,
      billPayments: [paymentRecord, ...ledgerState.billPayments],
    });

    showToast(
      payload.printNow
        ? `Paid $${totalPaid.toFixed(2)} and queued print`
        : `Recorded $${totalPaid.toFixed(2)} bill payment`
    );
    return paymentRecord;
  };

  const updateBillPayment = (
    paymentId: string,
    patch: Partial<BillPaymentRecord>
  ) => {
    persistLedger({
      ...ledgerState,
      billPayments: ledgerState.billPayments.map((p) =>
        p.id === paymentId ? { ...p, ...patch } : p
      ),
    });
    showToast('Bill payment updated');
  };

  const voidBillPayment = (paymentId: string) => {
    const target = ledgerState.billPayments.find((p) => p.id === paymentId);
    if (!target) return;
    persistLedger({
      ...ledgerState,
      billPayments: ledgerState.billPayments.map((p) =>
        p.id === paymentId ? { ...p, status: 'Voided', amount: 0 } : p
      ),
      bills: ledgerState.bills.map((b) =>
        target.billIds.includes(b.id)
          ? { ...b, openBalance: b.amount, status: 'unpaid' }
          : b
      ),
    });
    showToast(`Voided bill payment ${target.refNo}`);
  };

  const recordCheck = (check: Omit<CheckRecord, 'id' | 'createdAt'>): CheckRecord => {
    const created: CheckRecord = {
      ...check,
      id: `chk-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const isCashOrBank =
      check.bankAccount === 'Cash' || check.bankAccount === 'Operating Checking';
    const prev = ledgerState.metrics;
    const nextMetrics: DashboardMetrics = {
      ...prev,
      expenses: prev.expenses + check.amount,
      bankBalance: isCashOrBank ? prev.bankBalance - check.amount : prev.bankBalance,
      cashAccountBalance:
        check.bankAccount === 'Cash'
          ? prev.cashAccountBalance - check.amount
          : prev.cashAccountBalance,
    };

    const newEntry: RegisterEntry = {
      id: `reg-chk-${Date.now()}`,
      date: check.paymentDate || '2026-12-13',
      description: `Check #${check.checkNo} — ${check.payee || 'Payee'}`,
      category: check.lines[0]?.category || 'Operating expense',
      amount: -check.amount,
    };

    persistLedger({
      ...ledgerState,
      metrics: nextMetrics,
      entries: [newEntry, ...ledgerState.entries],
      checks: [created, ...ledgerState.checks],
    });

    showToast(`Saved Check #${check.checkNo} ($${check.amount.toFixed(2)})`);
    return created;
  };

  const markChecksPrinted = (checkIds: string[]) => {
    persistLedger({
      ...ledgerState,
      checks: ledgerState.checks.map((c) =>
        checkIds.includes(c.id) ? { ...c, status: 'Printed', printLater: false } : c
      ),
    });
    showToast(`Marked ${checkIds.length} check${checkIds.length === 1 ? '' : 's'} printed`);
  };

  const voidCheck = (checkId: string) => {
    const target = ledgerState.checks.find((c) => c.id === checkId);
    if (!target) return;
    persistLedger({
      ...ledgerState,
      checks: ledgerState.checks.map((c) =>
        c.id === checkId ? { ...c, status: 'Voided', amount: 0 } : c
      ),
    });
    showToast(`Voided Check #${target.checkNo}`);
  };

  const saveCustomer = (
    customer: Omit<CustomerRecord, 'id' | 'createdAt'> & { id?: string }
  ): CustomerRecord => {
    const existing = customer.id
      ? ledgerState.customers.find((c) => c.id === customer.id)
      : undefined;

    const record: CustomerRecord = existing
      ? { ...existing, ...customer, id: existing.id, createdAt: existing.createdAt }
      : {
          ...customer,
          id: `cust-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };

    const nextCustomers = existing
      ? ledgerState.customers.map((c) => (c.id === existing.id ? record : c))
      : [record, ...ledgerState.customers];

    persistLedger({
      ...ledgerState,
      customers: nextCustomers,
    });

    showToast(
      existing
        ? `Updated ${record.displayName}`
        : `Added customer ${record.displayName}`
    );
    return record;
  };

  const toggleCustomerStatus = (customerId: string) => {
    const target = ledgerState.customers.find((c) => c.id === customerId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    persistLedger({
      ...ledgerState,
      customers: ledgerState.customers.map((c) =>
        c.id === customerId ? { ...c, status: nextStatus } : c
      ),
    });
    showToast(`${target.displayName} marked ${nextStatus.toLowerCase()}`);
  };

  const addCustomerNote = (note: Omit<CustomerNoteRecord, 'id' | 'createdAt'>) => {
    const newNote: CustomerNoteRecord = {
      ...note,
      id: `note-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    persistLedger({
      ...ledgerState,
      customerNotes: [newNote, ...ledgerState.customerNotes],
    });
    showToast('Customer note posted');
  };

  const addCustomerTask = (task: Omit<CustomerTaskRecord, 'id' | 'createdAt'>) => {
    const newTask: CustomerTaskRecord = {
      ...task,
      id: `task-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    persistLedger({
      ...ledgerState,
      customerTasks: [newTask, ...ledgerState.customerTasks],
    });
    showToast(`Task "${newTask.name}" added`);
  };

  const toggleCustomerTask = (taskId: string) => {
    persistLedger({
      ...ledgerState,
      customerTasks: ledgerState.customerTasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    });
  };

  const deleteCustomerTask = (taskId: string) => {
    persistLedger({
      ...ledgerState,
      customerTasks: ledgerState.customerTasks.filter((t) => t.id !== taskId),
    });
    showToast('Task removed');
  };

  const exportSummaryCsv = () => {
    const { metrics } = ledgerState;
    const csvRows = [
      ['Metric', 'Value'],
      ['Not Paid', metrics.notPaid.toFixed(2)],
      ['Paid', metrics.paid.toFixed(2)],
      ['Deposited', metrics.deposited.toFixed(2)],
      ['Total Bank Balance', metrics.bankBalance.toFixed(2)],
      ['Cash Account Balance', metrics.cashAccountBalance.toFixed(2)],
      ['Income', metrics.income.toFixed(2)],
      ['Expenses', metrics.expenses.toFixed(2)],
    ];
    const csvContent = csvRows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'unsaid-dashboard-overview.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported dashboard CSV');
  };

  return (
    <WorkspaceContext.Provider
      value={{
        enabledWidgets,
        favoriteActionIds,
        metrics: ledgerState.metrics,
        entries: ledgerState.entries,
        salesReceipts: ledgerState.salesReceipts,
        bankDeposits: ledgerState.bankDeposits,
        invoices: ledgerState.invoices,
        recordedExpenses: ledgerState.recordedExpenses,
        estimates: ledgerState.estimates,
        payments: ledgerState.payments,
        paymentLinks: ledgerState.paymentLinks,
        recurringTemplates: ledgerState.recurringTemplates,
        statements: ledgerState.statements,
        bills: ledgerState.bills,
        billPayments: ledgerState.billPayments,
        checks: ledgerState.checks,
        customers: ledgerState.customers,
        customerNotes: ledgerState.customerNotes,
        customerTasks: ledgerState.customerTasks,
        saveWidgets,
        saveFavorites,
        submitQuickEntry,
        recordSalesReceipt,
        recordBankDeposit,
        recordInvoice,
        recordExpense,
        recordEstimate,
        recordCustomerPayment,
        recordPaymentLink,
        recordRecurringTemplate,
        recordStatements,
        saveBill,
        approveReviewBill,
        deleteBill,
        payBillsBatch,
        updateBillPayment,
        voidBillPayment,
        recordCheck,
        markChecksPrinted,
        voidCheck,
        saveCustomer,
        toggleCustomerStatus,
        addCustomerNote,
        addCustomerTask,
        toggleCustomerTask,
        deleteCustomerTask,
        exportSummaryCsv,
        showToast,
      }}
    >
      {children}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-900 px-3.5 py-2 text-[12.5px] font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
