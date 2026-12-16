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
  kind?: 'sales-receipt' | 'payment' | 'journal-entry';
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

export interface VendorRecord {
  id: string;
  companyName: string;
  displayName: string;
  title: string;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  email: string;
  phone: string;
  cc: string;
  bcc: string;
  mobile: string;
  fax: string;
  other: string;
  website: string;
  printOnCheckName: string;
  street1: string;
  street2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  notes: string;
  attachments: { id: string; name: string; sizeLabel: string }[];
  bankAccountNo: string;
  routingNo: string;
  taxId: string;
  terms: string;
  accountNo: string;
  defaultExpenseCategory: string;
  track1099: boolean;
  openingBalance: number;
  asOfDate: string;
  openBalance: number;
  overdueBalance: number;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface VendorNoteRecord {
  id: string;
  vendorId: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
}

export interface VendorCreditRecord {
  id: string;
  vendor: string;
  mailingAddress: string;
  paymentDate: string;
  refNo: string;
  memo: string;
  amount: number;
  tags?: string;
  lines: BillLineItem[];
  attachmentsCount: number;
  createdAt: string;
}

export interface EmployeeNoteRecord {
  id: string;
  text: string;
  createdAt: string;
}

export interface EmployeeTimeOffRecord {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  hours: number;
  status: 'Approved' | 'Pending';
}

export interface EmployeePerformanceRecord {
  id: string;
  date: string;
  reviewer: string;
  summary: string;
  rating: string;
}

export interface EmployeeDocumentRecord {
  id: string;
  name: string;
  category: string;
  uploadedAt: string;
}

export interface EmployeeRecord {
  id: string;
  firstName: string;
  middleInitial: string;
  lastName: string;
  preferredFirstName: string;
  displayName: string;
  email: string;
  phone: string;
  mobile?: string;
  address?: string;
  hireDate: string;
  employeeId: string;
  printOnCheckName: string;
  jobTitle: string;
  manager: string;
  employmentType: string;
  department: string;
  title: string;
  gender: string;
  ssnMasked: string;
  birthdate: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  status: 'Active' | 'Inactive';
  notes: EmployeeNoteRecord[];
  timeOff: EmployeeTimeOffRecord[];
  performance: EmployeePerformanceRecord[];
  documents: EmployeeDocumentRecord[];
  createdAt: string;
}

export interface ProductServiceRecord {
  id: string;
  name: string;
  itemType: 'Service' | 'Inventory' | 'Non-inventory';
  sku: string;
  category: string;
  salesDescription: string;
  price: number;
  cost: number;
  incomeAccount: string;
  purchaseFromVendor: boolean;
  purchaseDescription: string;
  expenseAccount: string;
  preferredVendor: string;
  qtyOnHand: number;
  asOfDate: string;
  reorderPoint: number;
  inventoryAssetAccount: string;
  imageUrl?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface ProductCategoryRecord {
  id: string;
  name: string;
  parentId: string | null;
}

export interface InventoryAdjustmentLine {
  id: string;
  variantName: string;
  sku: string;
  qtyOnHand: number;
  newQty: number;
}

export interface InventoryAdjustmentRecord {
  id: string;
  refNo: string;
  adjustmentDate: string;
  store: string;
  reason: string;
  adjustmentAccount: string;
  lines: InventoryAdjustmentLine[];
  createdAt: string;
}

export interface SalesOrderLine {
  id: string;
  itemName: string;
  variant: string;
  qty: number;
  available: number;
  price: number;
  discountPct: number;
  taxPct: number;
  total: number;
}

export interface SalesOrderRecord {
  id: string;
  orderNo: string;
  issueDate: string;
  shipmentDate: string;
  customerName: string;
  email: string;
  billTo: string;
  shipTo: string;
  shipFrom: string;
  channel: 'Shopify' | 'eBay' | 'Direct';
  channelTag?: string;
  currency: string;
  totalsAre: string;
  lines: SalesOrderLine[];
  subtotal: number;
  taxAmount: number;
  total: number;
  invoicedAmount: number;
  paidAmount: number;
  fulfilledUnits: number;
  status: 'Finalized' | 'Draft' | 'Invoiced' | 'Void';
  createdAt: string;
}

export interface JournalEntryLine {
  id: string;
  account: string;
  debit: number;
  credit: number;
  description: string;
  name: string;
}

export interface JournalEntryRecord {
  id: string;
  journalNo: string;
  journalDate: string;
  memo: string;
  lines: JournalEntryLine[];
  totalDebits: number;
  totalCredits: number;
  attachmentsCount: number;
  createdAt: string;
}

export interface FormLayoutConfig {
  templateName: 'Airy' | 'Modern' | 'Classic' | 'Friendly';
  accentColor: string;
  fontFamily: 'System Sans' | 'Helvetica' | 'Georgia Serif' | 'Monospace';
  showLogo: boolean;
  logoText: string;
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  showDateCol: boolean;
  showQtyCol: boolean;
  showSubtotal: boolean;
  showTaxLine: boolean;
  printMargins: 'Standard' | 'Narrow' | 'Wide';
  emailFormat: 'full' | 'summarized' | 'pdf';
  emailSubject: string;
  useGreeting: boolean;
  greetingSalutation: string;
  greetingNameToken: string;
  emailMessage: string;
}

export interface ChartAccountRecord {
  id: string;
  name: string;
  accountType: string;
  detailType: string;
  statementBadge: 'BAL' | 'P&L';
  workspaceBalance: number | null;
  bankBalance: number | null;
  isSubaccount: boolean;
  parentName?: string;
  description?: string;
  locked?: boolean;
  status: 'Active' | 'Inactive';
  accountNumber?: string;
}

export interface BankRegisterTxRecord {
  id: string;
  accountName: string;
  date: string;
  refNo: string;
  txType:
    | 'Expense'
    | 'Check'
    | 'Deposit'
    | 'Transfer'
    | 'Journal'
    | 'Bill'
    | 'Bill Payment'
    | 'Invoice'
    | 'Payment';
  payee: string;
  accountCategory: string;
  memo: string;
  dueDate?: string;
  splitRow?: boolean;
  className: string;
  location: string;
  foreignCurrency: string;
  exchangeRate: string;
  payment: number;
  deposit: number;
  reconcileStatus: '' | 'C' | 'R';
  createdAt: string;
}

export interface ReconciliationRecord {
  id: string;
  accountName: string;
  statementEndingDate: string;
  beginningBalance: number;
  endingBalance: number;
  clearedCount: number;
  serviceCharge: number;
  serviceChargeAccount: string;
  interestEarned: number;
  interestEarnedAccount: string;
  reconciledAt: string;
}

export interface ConnectedBankAccountRecord {
  id: string;
  institutionName: string;
  accountName: string;
  bankBalance: number;
  postedBalance: number;
  connectedAt: string;
}

export interface BankFeedTxRecord {
  id: string;
  bankAccountName: string;
  date: string;
  description: string;
  spent: number;
  received: number;
  attachmentCount: number;
  memo: string;
  fromTo: string;
  category: string;
  txType: 'Expense' | 'Deposit' | 'Transfer' | 'Match';
  matchedLabel?: string;
  matchedSubtext?: string;
  matchedRuleName?: string;
  isDuplicateCandidate?: boolean;
  status: 'pending' | 'posted' | 'excluded';
}

export interface BankRuleCondition {
  id: string;
  field: 'Description' | 'Bank text' | 'Amount';
  operator: 'Contains' | 'Does not contain' | 'Is exactly' | 'Greater than' | 'Less than';
  value: string;
}

export interface BankRuleRecord {
  id: string;
  priority: number;
  name: string;
  forDirection: 'Money out' | 'Money in';
  bankScope: string;
  conditionMatch: 'all' | 'any';
  conditions: BankRuleCondition[];
  txType: 'Expense' | 'Check' | 'Transfer' | 'Deposit';
  payee: string;
  category: string;
  splitEnabled?: boolean;
  splitLines?: { id: string; category: string; percentage: number }[];
  memo: string;
  applyMode: 'auto' | 'review';
  active: boolean;
  createdAt: string;
}

export interface ReceiptDocumentRecord {
  id: string;
  fileName: string;
  fileSizeLabel: string;
  date: string;
  vendor: string;
  paymentAccount: string;
  amount: number;
  tax: number;
  category: string;
  memo: string;
  status: 'for-review' | 'reviewed';
  createdAt: string;
}

export interface CustomReportRecord {
  id: string;
  name: string;
  baseReportId: string;
  group: string;
  dateRange: 'since_90_days' | 'this_month' | 'this_quarter' | 'ytd' | 'all';
  createdBy: string;
  createdAt: string;
}

export type RoleCategory = 'Members' | 'Team' | 'Employees' | 'Contractors';

export interface RolePermissionRow {
  id: string;
  label: string;
  access: boolean;
  view?: boolean;
  create?: boolean;
  edit?: boolean;
  del?: boolean;
  pay?: boolean;
  approve?: boolean;
  submit?: boolean;
  note?: string;
}

export interface AccessRoleRecord {
  id: string;
  name: string;
  description: string;
  category: RoleCategory;
  sections: Record<string, RolePermissionRow[]>;
  updatedAt: string;
}

export type ShopAutomationMode =
  | 'Manual'
  | 'Automatically (1hr)'
  | 'Automatically (24hr)'
  | 'Automatically — Set time';

export interface TimeEntryRecord {
  id: string;
  date: string;
  person: string;
  customerOrProject: string;
  hours: string;
  billable: boolean;
  notes: string;
}

export interface WorkspaceSettingsState {
  profile: {
    name: string;
    dateOfBirth: string;
    occupation: string;
    address: string;
    email: string;
    phone: string;
    userId: string;
    twoFactorEnabled: boolean;
    passkeyEnabled: boolean;
  };
  businessInfo: {
    businessName: string;
    businessEmail: string;
    businessAddress: string;
  };
  shop: {
    defaultMarkupPct: string;
    defaultProfitMarginPct: string;
    shipFromAddress: string;
    returnPolicyDays: string;
    orderSubmissionMode: ShopAutomationMode;
    orderSubmissionScheduledTime: string;
    personalizedOrderMode: ShopAutomationMode;
    personalizedScheduledTime: string;
    packageInsertsEnabled: boolean;
    giftMessagesEnabled: boolean;
    brandingEnabled: boolean;
  };
  marketingSocial: {
    appearance: 'Light monochrome' | 'Compact feed';
    timeZone: string;
    timeFormat: '12-hour' | '24-hour';
  };
  support: {
    defaultPriority: 'Low' | 'Normal' | 'High' | 'Urgent';
    defaultTicketType: 'Question' | 'Incident' | 'Order Issue' | 'Billing';
    emailCustomerOnOpen: boolean;
    autoAssign: boolean;
    trackServiceLevels: boolean;
    allowResetSla: boolean;
    autocloseDays: string;
    helpCenterPublic: boolean;
    helpCenterGreeting: string;
    helpCenterSubtitle: string;
  };
  notifications: {
    teamActivity: boolean;
    ordersProducts: boolean;
    accountSecurity: boolean;
    social: boolean;
    support: boolean;
  };
  timeEntries: TimeEntryRecord[];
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
  vendors: VendorRecord[];
  vendorNotes: VendorNoteRecord[];
  vendorCredits: VendorCreditRecord[];
  customers: CustomerRecord[];
  customerNotes: CustomerNoteRecord[];
  customerTasks: CustomerTaskRecord[];
  employees: EmployeeRecord[];
  products: ProductServiceRecord[];
  productCategories: ProductCategoryRecord[];
  inventoryAdjustmentLines: InventoryAdjustmentLine[];
  inventoryAdjustments: InventoryAdjustmentRecord[];
  salesOrders: SalesOrderRecord[];
  journalEntries: JournalEntryRecord[];
  chartAccounts: ChartAccountRecord[];
  bankRegisterTxs: BankRegisterTxRecord[];
  reconciliations: ReconciliationRecord[];
  connectedBanks: ConnectedBankAccountRecord[];
  bankFeedTxs: BankFeedTxRecord[];
  bankRules: BankRuleRecord[];
  receiptDocs: ReceiptDocumentRecord[];
  receiptForwardingEmail: string;
  favoriteReportIds: string[];
  customReports: CustomReportRecord[];
  accessRoles: AccessRoleRecord[];
  workspaceSettings: WorkspaceSettingsState;
  formLayoutConfig: FormLayoutConfig;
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

const INITIAL_VENDORS: VendorRecord[] = [
  {
    id: 'vendor-microsoft',
    companyName: 'Microsoft',
    displayName: 'Microsoft',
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
    printOnCheckName: 'Microsoft',
    street1: '',
    street2: '',
    city: '',
    state: '',
    zip: '',
    country: 'US',
    notes: '',
    attachments: [],
    bankAccountNo: '',
    routingNo: '',
    taxId: '',
    terms: 'Net 30',
    accountNo: '',
    defaultExpenseCategory: 'Cost of Goods Sold',
    track1099: false,
    openingBalance: 0.0,
    asOfDate: '2026-11-22',
    openBalance: 0.0,
    overdueBalance: 0.0,
    status: 'Active',
    createdAt: '2026-11-01T10:00:00.000Z',
  },
];

const INITIAL_EMPLOYEES: EmployeeRecord[] = [
  {
    id: 'emp-sunny-brannon',
    firstName: 'Sunny',
    middleInitial: '',
    lastName: 'Brannon',
    preferredFirstName: 'Sunny',
    displayName: 'Sunny Brannon',
    email: '',
    phone: '',
    mobile: '',
    address: '',
    hireDate: '10/01/2024',
    employeeId: '',
    printOnCheckName: 'Sunny Brannon',
    jobTitle: '',
    manager: '',
    employmentType: '',
    department: '',
    title: '',
    gender: '',
    ssnMasked: '',
    birthdate: '',
    emergencyContactName: '',
    emergencyContactRelation: '',
    emergencyContactPhone: '',
    status: 'Active',
    notes: [],
    timeOff: [],
    performance: [],
    documents: [],
    createdAt: '2024-10-01T09:00:00.000Z',
  },
];

const INITIAL_PRODUCTS: ProductServiceRecord[] = [
  {
    id: 'prod-services',
    name: 'Services',
    itemType: 'Service',
    sku: '',
    category: 'Uncategorized',
    salesDescription: '',
    price: 0,
    cost: 0,
    incomeAccount: 'Services',
    purchaseFromVendor: false,
    purchaseDescription: '',
    expenseAccount: 'Cost of Goods Sold',
    preferredVendor: '',
    qtyOnHand: 0,
    asOfDate: '12/13/2026',
    reorderPoint: 0,
    inventoryAssetAccount: 'Inventory Asset',
    status: 'Active',
    createdAt: '2026-10-01T09:00:00.000Z',
  },
  {
    id: 'prod-software-licensing',
    name: 'Software Licensing',
    itemType: 'Service',
    sku: 'sfr-5897',
    category: 'Software',
    salesDescription: 'office 365',
    price: 24,
    cost: 18,
    incomeAccount: 'Services',
    purchaseFromVendor: true,
    purchaseDescription: 'Microsoft 365 subscription seat',
    expenseAccount: 'Cost of Goods Sold',
    preferredVendor: 'Microsoft',
    qtyOnHand: 0,
    asOfDate: '12/13/2026',
    reorderPoint: 0,
    inventoryAssetAccount: 'Inventory Asset',
    status: 'Active',
    createdAt: '2026-10-02T09:00:00.000Z',
  },
];

const INITIAL_PRODUCT_CATEGORIES: ProductCategoryRecord[] = [
  { id: 'cat-dog-beds', name: 'Dog Beds', parentId: null },
  { id: 'cat-dogs-adults', name: 'Dogs - Adults Dogs', parentId: 'cat-dog-beds' },
  { id: 'cat-puppies', name: 'Puppies - under 12 months old', parentId: 'cat-dog-beds' },
  { id: 'cat-puppy-beds', name: 'Puppy Beds', parentId: 'cat-puppies' },
  { id: 'cat-black-beds-1', name: 'Black Beds', parentId: 'cat-puppy-beds' },
  { id: 'cat-padded', name: 'padded', parentId: 'cat-puppy-beds' },
  { id: 'cat-medium-beds', name: 'Medium Beds', parentId: 'cat-puppies' },
  { id: 'cat-black-beds-2', name: 'Black Beds', parentId: 'cat-medium-beds' },
  { id: 'cat-small-beds', name: 'Small Beds', parentId: 'cat-puppies' },
  { id: 'cat-software', name: 'Software', parentId: null },
  { id: 'cat-uncategorized', name: 'Uncategorized', parentId: null },
];

const INITIAL_ADJUSTMENT_LINES: InventoryAdjustmentLine[] = [
  { id: 'adj-l1', variantName: 'Collapsible Lunchbox-Blue', sku: 'CLPS-LB-GRN', qtyOnHand: 61, newQty: 61 },
  { id: 'adj-l2', variantName: 'Bottle - Eco-Warrior-Blue/12 oz', sku: 'EW-WB-WHT-12', qtyOnHand: 0, newQty: 0 },
  { id: 'adj-l3', variantName: 'Bottle - Eco-Warrior-Blue/18 oz', sku: 'EW-WB-WHT-18', qtyOnHand: 15, newQty: 15 },
  { id: 'adj-l4', variantName: 'Bottle - Eco-Warrior-Blue/32 oz', sku: 'EW-WB-WHT-32', qtyOnHand: 63, newQty: 63 },
  { id: 'adj-l5', variantName: 'Canvas Tote Bag', sku: 'CNVS-TTE', qtyOnHand: 20, newQty: 20 },
  { id: 'adj-l6', variantName: 'Collapsible Lunchbox-Green', sku: 'CLPS-LB-BLU', qtyOnHand: 60, newQty: 60 },
  { id: 'adj-l7', variantName: 'Bottle - Eco-Warrior-Green/12 oz', sku: 'EW-WB-GRN-12', qtyOnHand: 13, newQty: 13 },
];

const INITIAL_SALES_ORDERS: SalesOrderRecord[] = [
  {
    id: 'so-100',
    orderNo: '#SO100',
    issueDate: 'September 16 2020',
    shipmentDate: 'September 23 2020',
    customerName: 'The Coffee Store',
    email: 'hello@thecoffeestore.com',
    billTo: 'Head Office',
    shipTo: 'The Coffee Store',
    shipFrom: 'Primary Warehouse',
    channel: 'Shopify',
    channelTag: 'B2B eCommerce',
    currency: 'United States Dollar',
    totalsAre: 'Tax Exclusive',
    lines: [
      {
        id: 'sol-1',
        itemName: 'Smart Coffee Grinder',
        variant: 'Medium / Aqua Blue',
        qty: 1,
        available: 6,
        price: 149.0,
        discountPct: 5,
        taxPct: 7,
        total: 141.55,
      },
      {
        id: 'sol-2',
        itemName: 'Stonewear Mug',
        variant: 'Small / Tan Finish',
        qty: 16,
        available: 14,
        price: 80.0,
        discountPct: 5,
        taxPct: 7,
        total: 1216.0,
      },
      {
        id: 'sol-3',
        itemName: 'Colorful Reusable Cups',
        variant: 'Small / Teal - Red - Purple',
        qty: 8,
        available: 12,
        price: 30.0,
        discountPct: 5,
        taxPct: 7,
        total: 228.0,
      },
    ],
    subtotal: 1585.55,
    taxAmount: 110.99,
    total: 1696.54,
    invoicedAmount: 0,
    paidAmount: 0,
    fulfilledUnits: 0,
    status: 'Finalized',
    createdAt: '2020-09-16T09:00:00.000Z',
  },
  {
    id: 'so-101',
    orderNo: '#SO101',
    issueDate: 'September 17 2020',
    shipmentDate: 'September 24 2020',
    customerName: 'Acme Corp',
    email: 'purchasing@acmecorp.com',
    billTo: 'Acme Corp HQ',
    shipTo: 'Acme Warehouse',
    shipFrom: 'Primary Warehouse',
    channel: 'eBay',
    channelTag: 'Marketplace',
    currency: 'United States Dollar',
    totalsAre: 'Tax Exclusive',
    lines: [
      {
        id: 'sol-4',
        itemName: 'Stonewear Mug',
        variant: 'Small / Tan Finish',
        qty: 6,
        available: 14,
        price: 90.0,
        discountPct: 0,
        taxPct: 0,
        total: 540.0,
      },
    ],
    subtotal: 540.0,
    taxAmount: 0,
    total: 540.0,
    invoicedAmount: 0,
    paidAmount: 0,
    fulfilledUnits: 0,
    status: 'Draft',
    createdAt: '2020-09-17T09:00:00.000Z',
  },
];

export const DEFAULT_FORM_LAYOUT_CONFIG: FormLayoutConfig = {
  templateName: 'Modern',
  accentColor: '#0056b3',
  fontFamily: 'System Sans',
  showLogo: false,
  logoText: 'MK',
  companyName: 'ManageKube LLC',
  companyPhone: '+19012113145',
  companyEmail: 'bestlimemike@gmail.com',
  showDateCol: true,
  showQtyCol: true,
  showSubtotal: true,
  showTaxLine: false,
  printMargins: 'Standard',
  emailFormat: 'full',
  emailSubject: '[Document Type] [Doc No.] from ManageKube LLC',
  useGreeting: true,
  greetingSalutation: 'Dear',
  greetingNameToken: '[FullName]',
  emailMessage:
    'Please review the details below.\nWe appreciate your business very much.\n\nHave a great day!\nManageKube LLC',
};

const INITIAL_CHART_ACCOUNTS: ChartAccountRecord[] = [
  { id: 'coa-cash', name: 'Cash', accountType: 'Bank', detailType: 'Cash on hand', statementBadge: 'BAL', workspaceBalance: -10.0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-ar-lower', name: 'Accounts receivable', accountType: 'Accounts receivable (A/R)', detailType: 'Accounts Receivable (A/R)', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-bad-debt-allow', name: 'Allowance for bad debts', accountType: 'Accounts receivable (A/R)', detailType: 'Accounts Receivable (A/R)', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: true, parentName: 'Accounts receivable', status: 'Active' },
  { id: 'coa-ar-main', name: 'Accounts Receivable (A/R)', accountType: 'Accounts receivable (A/R)', detailType: 'Accounts Receivable (A/R)', statementBadge: 'BAL', workspaceBalance: 5, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-inv', name: 'Inventory', accountType: 'Other Current Assets', detailType: 'Inventory', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-inv-asset', name: 'Inventory Asset', accountType: 'Other Current Assets', detailType: 'Inventory', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-loans-sh', name: 'Loans to shareholders', accountType: 'Other Current Assets', detailType: 'Loans to Stockholders', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-prepaid', name: 'Prepaid expenses', accountType: 'Other Current Assets', detailType: 'Prepaid Expenses', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-tax-exempt', name: 'Tax-exempt securities', accountType: 'Other Current Assets', detailType: 'Investment - Tax-Exempt Securities', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-uncat-asset', name: 'Uncategorized Asset', accountType: 'Other Current Assets', detailType: 'Other Current Assets', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-undep', name: 'Undeposited Funds', accountType: 'Other Current Assets', detailType: 'Undeposited Funds', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-buildings', name: 'Buildings', accountType: 'Fixed Assets', detailType: 'Buildings', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-accum-bld', name: 'Accumulated depreciation - buildings', accountType: 'Fixed Assets', detailType: 'Accumulated Depreciation', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: true, parentName: 'Buildings', status: 'Active' },
  { id: 'coa-equipment', name: 'Equipment', accountType: 'Fixed Assets', detailType: 'Machinery & Equipment', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-accum-equip', name: 'Accumulated depreciation - equipment', accountType: 'Fixed Assets', detailType: 'Accumulated Depreciation', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: true, parentName: 'Equipment', status: 'Active' },
  { id: 'coa-furn', name: 'Furniture & fixtures', accountType: 'Fixed Assets', detailType: 'Furniture & Fixtures', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-accum-furn', name: 'Accumulated depreciation - furniture & fixtures', accountType: 'Fixed Assets', detailType: 'Accumulated Depreciation', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: true, parentName: 'Furniture & fixtures', status: 'Active' },
  { id: 'coa-land', name: 'Land', accountType: 'Fixed Assets', detailType: 'Land', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-vehicles', name: 'Vehicles', accountType: 'Fixed Assets', detailType: 'Vehicles', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-accum-veh', name: 'Accumulated depreciation - vehicles', accountType: 'Fixed Assets', detailType: 'Accumulated Depreciation', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: true, parentName: 'Vehicles', status: 'Active' },
  { id: 'coa-intangibles', name: 'Other intangible assets', accountType: 'Other Assets', detailType: 'Intangible Assets', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-accum-amort', name: 'Accumulated amortization', accountType: 'Other Assets', detailType: 'Accumulated Amortization of Other Assets', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: true, parentName: 'Other intangible assets', status: 'Active' },
  { id: 'coa-ap', name: 'Accounts payable', accountType: 'Accounts payable (A/P)', detailType: 'Accounts Payable (A/P)', statementBadge: 'BAL', workspaceBalance: 140.0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-cust-prepay', name: 'Customer prepayments', accountType: 'Other Current Liabilities', detailType: 'Other Current Liabilities', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-loc', name: 'Lines of credit', accountType: 'Other Current Liabilities', detailType: 'Line of Credit', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-payroll-liab', name: 'Payroll liabilities', accountType: 'Other Current Liabilities', detailType: 'Payroll Tax Payable', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-sales-tax', name: 'Sales tax payable', accountType: 'Other Current Liabilities', detailType: 'Sales Tax Payable', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-st-loan', name: 'Short-term business loans', accountType: 'Other Current Liabilities', detailType: 'Loan Payable', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-lt-sh-loan', name: 'Loans from shareholders', accountType: 'Long Term Liabilities', detailType: 'Other Long Term Liabilities', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-lt-loan', name: 'Long-term business loans', accountType: 'Long Term Liabilities', detailType: 'Notes Payable', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-accum-adj', name: 'Accumulated adjustments', accountType: 'Equity', detailType: 'Accumulated Adjustment', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-paid-in', name: 'Additional paid in capital', accountType: 'Equity', detailType: 'Paid-In Capital or Surplus', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-common-stock', name: 'Common stock', accountType: 'Equity', detailType: 'Common Stock', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-open-eq', name: 'Opening balance equity', accountType: 'Equity', detailType: 'Opening Balance Equity', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-ret-earn', name: 'Retained Earnings', accountType: 'Equity', detailType: 'Retained Earnings', statementBadge: 'BAL', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-sh-contrib', name: 'Shareholder contributions', accountType: 'Equity', detailType: 'Partner Contributions', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-sh-dist', name: 'Shareholder distributions', accountType: 'Equity', detailType: 'Partner Distributions', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-treasury', name: 'Treasury stock', accountType: 'Equity', detailType: 'Treasury Stock', statementBadge: 'BAL', workspaceBalance: 0, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-billable-inc', name: 'Billable Expense Income', accountType: 'Income', detailType: 'Service/Fee Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-consult-rev', name: 'Consulting revenue', accountType: 'Income', detailType: 'Service/Fee Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-consult-ref', name: 'Refunds & discounts to customers', accountType: 'Income', detailType: 'Discounts/Refunds Given', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Consulting revenue', status: 'Active' },
  { id: 'coa-project-rev', name: 'Project revenue', accountType: 'Income', detailType: 'Service/Fee Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-project-ref', name: 'Refunds & discounts to customers', accountType: 'Income', detailType: 'Discounts/Refunds Given', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Project revenue', status: 'Active' },
  { id: 'coa-retainer-rev', name: 'Retainer revenue', accountType: 'Income', detailType: 'Service/Fee Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-retainer-ref', name: 'Refunds & discounts to customers', accountType: 'Income', detailType: 'Discounts/Refunds Given', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Retainer revenue', status: 'Active' },
  { id: 'coa-sales-prod', name: 'Sales of Product Income', accountType: 'Income', detailType: 'Sales of Product Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-services', name: 'Services', accountType: 'Income', detailType: 'Service/Fee Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-uncat-inc', name: 'Uncategorized Income', accountType: 'Income', detailType: 'Service/Fee Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-client-reimb', name: 'Client reimbursable costs', accountType: 'Cost of Goods Sold', detailType: 'Other Costs of Services - COS', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-contract-cos', name: 'Contract labor – cost of sales', accountType: 'Cost of Goods Sold', detailType: 'Cost of labor - COS', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-cogs', name: 'Cost of Goods Sold', accountType: 'Cost of Goods Sold', detailType: 'Supplies & Materials - COGS', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-direct-labor', name: 'Direct consulting labor', accountType: 'Cost of Goods Sold', detailType: 'Cost of labor - COS', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-other-direct', name: 'Other direct project costs', accountType: 'Cost of Goods Sold', detailType: 'Other Costs of Services - COS', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-research-data', name: 'Research and data costs', accountType: 'Cost of Goods Sold', detailType: 'Other Costs of Services - COS', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-adv-mkt', name: 'Advertising & marketing', accountType: 'Expenses', detailType: 'Advertising/Promotional', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-amort-exp', name: 'Amortization expense', accountType: 'Expenses', detailType: 'Amortization expense', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-bad-debt-exp', name: 'Bad debt expense', accountType: 'Expenses', detailType: 'Bad Debts', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-rent', name: 'Building & land rent', accountType: 'Expenses', detailType: 'Rent or Lease of Buildings', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-commissions', name: 'Commissions & fees', accountType: 'Expenses', detailType: 'Commissions & fees', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-contract-labor', name: 'Contract labor', accountType: 'Expenses', detailType: 'Cost of Labor', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-charities', name: 'Contributions to charities', accountType: 'Expenses', detailType: 'Charitable Contributions', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-depreciation-exp', name: 'Depreciation expense', accountType: 'Expenses', detailType: 'Other Business Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-emp-benefits', name: 'Employee benefits', accountType: 'Expenses', detailType: 'Payroll Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-entertainment', name: 'Entertainment', accountType: 'Expenses', detailType: 'Entertainment', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-equip-rental', name: 'Equipment rental', accountType: 'Expenses', detailType: 'Equipment Rental', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-insurance', name: 'Insurance', accountType: 'Expenses', detailType: 'Insurance', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-legal-prof', name: 'Legal & professional services', accountType: 'Expenses', detailType: 'Legal & Professional Fees', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-meals', name: 'Meals', accountType: 'Expenses', detailType: 'Entertainment Meals', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-meals-travel', name: 'Client & travel meals (50% deductible)', accountType: 'Expenses', detailType: 'Travel Meals', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Meals', status: 'Active' },
  { id: 'coa-meals-office', name: 'Office & convenience meals (non-deductible)', accountType: 'Expenses', detailType: 'Entertainment Meals', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Meals', status: 'Active' },
  { id: 'coa-meals-promo', name: 'Promotional & social meals (100% deductible)', accountType: 'Expenses', detailType: 'Promotional Meals', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Meals', status: 'Active' },
  { id: 'coa-merchant-fees', name: 'Merchant account fees', accountType: 'Expenses', detailType: 'Office/General Administrative Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-office', name: 'Office expenses', accountType: 'Expenses', detailType: 'Office/General Administrative Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-other-op', name: 'Other operating expenses', accountType: 'Expenses', detailType: 'Other Business Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-other-op-ded', name: 'Deductible', accountType: 'Expenses', detailType: 'Other Business Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Other operating expenses', status: 'Active' },
  { id: 'coa-other-op-nonded', name: 'Non-deductible', accountType: 'Expenses', detailType: 'Other Business Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Other operating expenses', status: 'Active' },
  { id: 'coa-payroll-exp', name: 'Payroll expenses', accountType: 'Expenses', detailType: 'Payroll Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-payroll-officers', name: "Officers' salaries", accountType: 'Expenses', detailType: 'Payroll Wage Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Payroll expenses', status: 'Active' },
  { id: 'coa-payroll-taxes', name: 'Taxes', accountType: 'Expenses', detailType: 'Payroll Tax Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Payroll expenses', status: 'Active' },
  { id: 'coa-payroll-wages', name: 'Wages', accountType: 'Expenses', detailType: 'Payroll Wage Expenses', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: true, parentName: 'Payroll expenses', status: 'Active' },
  { id: 'coa-repairs', name: 'Repairs & maintenance', accountType: 'Expenses', detailType: 'Repair & Maintenance', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-supplies', name: 'Supplies', accountType: 'Expenses', detailType: 'Supplies & Materials', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-taxes-licenses', name: 'Taxes & licenses (non-payroll)', accountType: 'Expenses', detailType: 'Taxes Paid', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-travel', name: 'Travel', accountType: 'Expenses', detailType: 'Travel', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-unapplied-bill', name: 'Unapplied Cash Bill Payment Expense', accountType: 'Expenses', detailType: 'Unapplied Cash Bill Payment Expense', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-uncat-exp', name: 'Uncategorized Expense', accountType: 'Expenses', detailType: 'Other Miscellaneous Service Cost', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-utilities', name: 'Utilities', accountType: 'Expenses', detailType: 'Utilities', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-vehicle-exp', name: 'Vehicle expenses', accountType: 'Expenses', detailType: 'Auto', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-gain-loss-assets', name: 'Gain (loss) on sales of assets', accountType: 'Other Income', detailType: 'Other Miscellaneous Income', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-int-inc', name: 'Interest income', accountType: 'Other Income', detailType: 'Interest Earned', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-int-exp', name: 'Interest expense', accountType: 'Other Expense', detailType: 'Other Miscellaneous Expense', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
  { id: 'coa-reconcile-disc', name: 'Reconciliation Discrepancies', accountType: 'Other Expense', detailType: 'Other Miscellaneous Expense', statementBadge: 'P&L', workspaceBalance: null, bankBalance: null, isSubaccount: false, status: 'Active' },
];

const INITIAL_BANK_REGISTER_TXS: BankRegisterTxRecord[] = [
  {
    id: 'br-0',
    accountName: 'Checking',
    date: '01/01/2018',
    refNo: 'OB-100',
    txType: 'Deposit',
    payee: 'ManageKube Opening Capital',
    accountCategory: 'Opening balance equity',
    memo: 'Initial reconciled checking balance',
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 0,
    deposit: 607654.36,
    reconcileStatus: 'R',
    createdAt: '2018-01-01T09:00:00.000Z',
  },
  {
    id: 'br-1',
    accountName: 'Checking',
    date: '06/29/2018',
    refNo: '',
    txType: 'Expense',
    payee: 'Aldrin Sarco (vendor)',
    accountCategory: '101 Advertising',
    memo: '',
    className: 'Department 1',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 500,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2018-06-29T10:00:00.000Z',
  },
  {
    id: 'br-2',
    accountName: 'Checking',
    date: '06/29/2018',
    refNo: '',
    txType: 'Expense',
    payee: 'Aldrin Sarco (vendor)',
    accountCategory: '101 Advertising',
    memo: '',
    className: 'Department 1',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 500,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2018-06-29T10:05:00.000Z',
  },
  {
    id: 'br-3',
    accountName: 'Checking',
    date: '06/29/2018',
    refNo: '',
    txType: 'Expense',
    payee: 'Aldrin Sarco (vendor)',
    accountCategory: '101 Advertising',
    memo: '',
    className: 'Condo 2',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 0,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2018-06-29T10:10:00.000Z',
  },
  {
    id: 'br-4',
    accountName: 'Checking',
    date: '06/29/2018',
    refNo: '',
    txType: 'Expense',
    payee: 'Aldrin Sarco (vendor)',
    accountCategory: '101 Advertising',
    memo: '',
    className: 'Condo 2',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 0,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2018-06-29T10:15:00.000Z',
  },
  {
    id: 'br-5',
    accountName: 'Checking',
    date: '12/10/2018',
    refNo: '',
    txType: 'Expense',
    payee: '002 Ana',
    accountCategory: '-Split-',
    memo: '',
    className: 'location 1',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 300,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2018-12-10T10:00:00.000Z',
  },
  {
    id: 'br-6',
    accountName: 'Checking',
    date: '12/11/2018',
    refNo: '',
    txType: 'Expense',
    payee: 'Aldrin Sarco (vendor)',
    accountCategory: '101 Advertising',
    memo: '',
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 500,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2018-12-11T10:00:00.000Z',
  },
  {
    id: 'br-7',
    accountName: 'Checking',
    date: '01/15/2019',
    refNo: '',
    txType: 'Expense',
    payee: '',
    accountCategory: 'Checking',
    memo: '',
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 0,
    deposit: 1000,
    reconcileStatus: '',
    createdAt: '2019-01-15T10:00:00.000Z',
  },
  {
    id: 'br-8',
    accountName: 'Checking',
    date: '01/15/2019',
    refNo: '',
    txType: 'Expense',
    payee: '',
    accountCategory: 'Checking',
    memo: '',
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 1000,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2019-01-15T10:05:00.000Z',
  },
  {
    id: 'br-cash-1',
    accountName: 'Cash',
    date: '11/22/2026',
    refNo: '1',
    txType: 'Bill Payment',
    payee: 'Microsoft',
    accountCategory: 'Accounts payable',
    memo: 'Bill payment #1',
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 10,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2026-11-22T09:10:00.000Z',
  },
  {
    id: 'br-ar-1',
    accountName: 'Accounts Receivable (A/R)',
    date: '11/22/2026',
    refNo: '1001',
    txType: 'Invoice',
    payee: 'Customer',
    accountCategory: 'Services',
    memo: 'Open customer balance',
    dueDate: '11/22/2026',
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 0,
    deposit: 5,
    reconcileStatus: '',
    createdAt: '2026-11-22T08:00:00.000Z',
  },
  {
    id: 'br-ap-1',
    accountName: 'Accounts payable',
    date: '11/22/2026',
    refNo: '101',
    txType: 'Bill',
    payee: 'Microsoft',
    accountCategory: 'Cost of Goods Sold',
    memo: '',
    dueDate: '11/22/2026',
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 0,
    deposit: 150,
    reconcileStatus: '',
    createdAt: '2026-11-22T09:00:00.000Z',
  },
  {
    id: 'br-ap-2',
    accountName: 'Accounts payable',
    date: '11/22/2026',
    refNo: '1',
    txType: 'Bill Payment',
    payee: 'Microsoft',
    accountCategory: 'Cash',
    memo: '',
    splitRow: true,
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 10,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2026-11-22T09:15:00.000Z',
  },
  {
    id: 'br-ap-3',
    accountName: 'Accounts payable',
    date: '11/22/2026',
    refNo: 'To Print',
    txType: 'Bill Payment',
    payee: 'Microsoft',
    accountCategory: '-Split-',
    memo: '',
    splitRow: true,
    className: '',
    location: '',
    foreignCurrency: '',
    exchangeRate: '',
    payment: 0,
    deposit: 0,
    reconcileStatus: '',
    createdAt: '2026-11-22T09:20:00.000Z',
  },
];

const INITIAL_RECONCILIATIONS: ReconciliationRecord[] = [
  {
    id: 'rec-init-1',
    accountName: 'Checking',
    statementEndingDate: '05/31/2018',
    beginningBalance: 0,
    endingBalance: 607654.36,
    clearedCount: 1,
    serviceCharge: 0,
    serviceChargeAccount: 'Office expenses',
    interestEarned: 0,
    interestEarnedAccount: 'Interest income',
    reconciledAt: '2018-06-01T10:00:00.000Z',
  },
];

const INITIAL_CONNECTED_BANKS: ConnectedBankAccountRecord[] = [
  {
    id: 'conn-amex-1',
    institutionName: 'American Express',
    accountName: 'Business AMEX',
    bankBalance: 0.0,
    postedBalance: 63.0,
    connectedAt: '2026-12-01T09:00:00.000Z',
  },
];

const INITIAL_BANK_FEED_TXS: BankFeedTxRecord[] = [
  {
    id: 'bf-1',
    bankAccountName: 'Business AMEX',
    date: '01/05/2026',
    description: 'MOBILE PAYMENT THANKYO',
    spent: 0,
    received: 500.0,
    attachmentCount: 0,
    memo: '',
    fromTo: '',
    category: '',
    txType: 'Deposit',
    status: 'pending',
  },
  {
    id: 'bf-2',
    bankAccountName: 'Business AMEX',
    date: '01/02/2026',
    description: 'PHOTOSHOP LIGHTRM BNDLSAN_',
    spent: 15.89,
    received: 0,
    attachmentCount: 0,
    memo: '',
    fromTo: '',
    category: '',
    txType: 'Expense',
    status: 'pending',
  },
  {
    id: 'bf-3',
    bankAccountName: 'Business AMEX',
    date: '01/01/2026',
    description: 'Amazon web services',
    spent: 3.14,
    received: 0,
    attachmentCount: 0,
    memo: '',
    fromTo: '',
    category: 'Office expenses',
    txType: 'Match',
    matchedLabel: 'Expense - 12/01/2025',
    matchedSubtext: '-$3.14',
    status: 'pending',
  },
  {
    id: 'bf-4',
    bankAccountName: 'Business AMEX',
    date: '12/29/2025',
    description: 'Microsoft',
    spent: 63.0,
    received: 0,
    attachmentCount: 0,
    memo: '',
    fromTo: 'Microsoft',
    category: 'Office expenses',
    txType: 'Match',
    matchedLabel: 'Expense - 12/29/2025',
    matchedSubtext: 'Microsoft · -$63.00',
    status: 'pending',
  },
  {
    id: 'bf-5',
    bankAccountName: 'Business AMEX',
    date: '12/29/2025',
    description: 'Microsoft',
    spent: 63.0,
    received: 0,
    attachmentCount: 0,
    memo: '',
    fromTo: 'Microsoft',
    category: 'Office expenses',
    txType: 'Match',
    matchedLabel: 'Expense - 12/29/2025',
    matchedSubtext: 'Microsoft · -$63.00',
    isDuplicateCandidate: true,
    status: 'pending',
  },
  {
    id: 'bf-6',
    bankAccountName: 'Business AMEX',
    date: '12/22/2025',
    description: 'UPS STORE #4102',
    spent: 24.5,
    received: 0,
    attachmentCount: 0,
    memo: '',
    fromTo: '',
    category: '',
    txType: 'Expense',
    status: 'pending',
  },
  {
    id: 'bf-7',
    bankAccountName: 'Business AMEX',
    date: '12/18/2025',
    description: 'STRIPE PAYOUT #8821',
    spent: 0,
    received: 245.0,
    attachmentCount: 0,
    memo: '',
    fromTo: '',
    category: '',
    txType: 'Deposit',
    status: 'pending',
  },
];

const INITIAL_BANK_RULES: BankRuleRecord[] = [
  {
    id: 'rule-jen-1',
    priority: 1,
    name: 'Jen',
    forDirection: 'Money out',
    bankScope: 'All bank accounts',
    conditionMatch: 'all',
    conditions: [
      {
        id: 'cond-1',
        field: 'Description',
        operator: 'Contains',
        value: 'Expense',
      },
    ],
    txType: 'Expense',
    payee: 'Sample',
    category: 'Office expenses',
    splitEnabled: false,
    splitLines: [],
    memo: '',
    applyMode: 'auto',
    active: true,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
];

const DEFAULT_RECEIPT_FORWARDING_EMAIL = 'managekube_llc+expenses@assist.intuit.com';

const DEFAULT_FAVORITE_REPORT_IDS: string[] = [
  'balance-sheet-comparison',
  'profit-loss-comparison',
  'general-ledger',
  'trial-balance',
];

const INITIAL_CUSTOM_REPORTS: CustomReportRecord[] = [
  {
    id: 'cr-exec-pnl-ytd',
    name: 'Executive P&L Comparison — YTD',
    baseReportId: 'profit-loss-comparison',
    group: 'Management',
    dateRange: 'ytd',
    createdBy: 'ManageKube Admin',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'cr-trial-balance-close',
    name: 'Year-End Trial Balance Review',
    baseReportId: 'trial-balance',
    group: 'Accountant',
    dateRange: 'all',
    createdBy: 'ManageKube Admin',
    createdAt: '2026-12-10T14:30:00.000Z',
  },
];

export const DEFAULT_ROLE_SECTIONS: Record<string, RolePermissionRow[]> = {
  Sales: [
    { id: 'sales-all', label: 'All access', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-invoices', label: 'Invoices', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-estimates', label: 'Estimates', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-receipt', label: 'Sales receipt', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-payments', label: 'Receive payments', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-credit-memo', label: 'Credit memo', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-refund', label: 'Refund receipt', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-delayed-credit', label: 'Delayed credit', access: true, view: true, create: true, edit: true, del: true },
    { id: 'sales-delayed-charge', label: 'Delayed charge', access: true, view: true, create: true, edit: true, del: true },
  ],
  Expenses: [
    { id: 'exp-all', label: 'All access', access: true, view: true, create: true, edit: true, del: true },
    { id: 'exp-bills', label: 'Bills', access: true, view: true, create: true, edit: true, del: true },
    { id: 'exp-bill-pay', label: 'Bill Payments', access: true, view: true, create: true, edit: true, del: true, pay: false },
    { id: 'exp-vendor-credit', label: 'Vendor credit', access: true, view: true, create: true, edit: true, del: true },
    { id: 'exp-cc-credit', label: 'Credit card credit', access: true, view: true, create: true, edit: true, del: true },
    { id: 'exp-expenses', label: 'Expenses', access: true, view: true, create: true, edit: true, del: true },
    { id: 'exp-checks', label: 'Checks', access: true, view: true, create: true, edit: true, del: true },
    { id: 'exp-print-checks', label: 'Print checks', access: false, note: 'No access' },
    { id: 'exp-po', label: 'Purchase order', access: true, view: true, create: true, edit: true, del: true },
    { id: 'exp-claims', label: 'Expense claims', access: true, view: true, create: true, edit: true, del: true, submit: true },
  ],
  Inventory: [
    { id: 'inv-items', label: 'Products & services', access: true, view: true, create: true, edit: true, del: true },
    { id: 'inv-adjust', label: 'Inventory adjustments', access: true, view: true, create: true, edit: true, del: false },
  ],
  Lists: [
    { id: 'list-customers', label: 'Customers & leads', access: true, view: true, create: true, edit: true, del: false },
    { id: 'list-vendors', label: 'Vendors & suppliers', access: true, view: true, create: true, edit: true, del: false },
    { id: 'list-coa', label: 'Chart of accounts', access: true, view: true, create: true, edit: true, del: false },
  ],
  Bookkeeping: [
    { id: 'bk-register', label: 'Bank & ledger registers', access: true, view: true, create: true, edit: true, del: false },
    { id: 'bk-reconcile', label: 'Reconcile accounts', access: true, view: true, create: true, edit: true, del: false },
    { id: 'bk-journal', label: 'Journal entries', access: true, view: true, create: true, edit: true, del: false },
    { id: 'bk-rules', label: 'Bank rules & feeds', access: true, view: true, create: true, edit: true, del: true },
  ],
  Budgets: [
    { id: 'bud-manage', label: 'Operating budgets', access: true, view: true, create: true, edit: true, del: false },
  ],
  Reports: [
    { id: 'rep-fin', label: 'Financial statements', access: true, view: true },
    { id: 'rep-mgmt', label: 'Management & COA reports', access: true, view: true, create: true, edit: true },
  ],
  'Account management': [
    { id: 'acc-company', label: 'Business info & profile', access: true, view: true, edit: false },
    { id: 'acc-billing', label: 'Billing & connectors', access: false, view: false, edit: false },
  ],
  Social: [
    { id: 'soc-create', label: 'Create social posts', access: true, view: true, create: true, edit: true, del: false },
    { id: 'soc-publish', label: 'Publish & channel schedule', access: false, view: true, approve: false },
  ],
  Support: [
    { id: 'sup-inbox', label: 'Inbox & tickets', access: true, view: true, create: true, edit: true, del: false },
    { id: 'sup-sla', label: 'SLA & automations', access: false, view: true, edit: false },
  ],
  Security: [
    { id: 'sec-roles', label: 'Roles & permissions', access: false, view: true, create: false, edit: false, del: false },
    { id: 'sec-2fa', label: 'Login methods & 2FA', access: false, view: true, edit: false },
  ],
  'Data & privacy': [
    { id: 'dp-export', label: 'Data exports & retention', access: true, view: true, create: true },
  ],
  'Audit log': [
    { id: 'aud-view', label: 'Workspace activity history', access: true, view: true },
  ],
};

const INITIAL_ACCESS_ROLES: AccessRoleRecord[] = [
  {
    id: 'role-junior-accountant',
    name: 'Junior Accountant',
    description: 'Bookkeeping, no money out',
    category: 'Employees',
    sections: DEFAULT_ROLE_SECTIONS,
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'role-workspace-admin',
    name: 'Workspace Admin',
    description: 'Full financial, operations, and settings control',
    category: 'Members',
    sections: Object.fromEntries(
      Object.entries(DEFAULT_ROLE_SECTIONS).map(([sec, rows]) => [
        sec,
        rows.map((r) => ({
          ...r,
          access: true,
          view: true,
          create: true,
          edit: true,
          del: true,
          note: undefined,
        })),
      ])
    ),
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'role-operations-team',
    name: 'Operations Lead',
    description: 'Fulfillment, POD, and vendor bill entry',
    category: 'Team',
    sections: DEFAULT_ROLE_SECTIONS,
    updatedAt: '2026-12-12T10:00:00.000Z',
  },
  {
    id: 'role-bookkeeper-contractor',
    name: 'External Bookkeeper',
    description: 'Reconciliation, journal entries, and tax preparation',
    category: 'Contractors',
    sections: DEFAULT_ROLE_SECTIONS,
    updatedAt: '2026-12-13T10:00:00.000Z',
  },
];

const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettingsState = {
  profile: {
    name: 'Darin M.',
    dateOfBirth: '1988-05-14',
    occupation: 'Managing Partner',
    address: '2150 Market St, Suite 400, San Francisco, CA 94114',
    email: 'admin@managekube.com',
    phone: '+1 (415) 555-0192',
    userId: 'darin.managekube',
    twoFactorEnabled: true,
    passkeyEnabled: false,
  },
  businessInfo: {
    businessName: 'ManageKube LLC',
    businessEmail: 'finance@managekube.com',
    businessAddress: '2150 Market St, Suite 400, San Francisco, CA 94114',
  },
  shop: {
    defaultMarkupPct: '45',
    defaultProfitMarginPct: '32',
    shipFromAddress: '2150 Market St, Dock B, San Francisco, CA 94114',
    returnPolicyDays: '30',
    orderSubmissionMode: 'Manual',
    orderSubmissionScheduledTime: '17:00',
    personalizedOrderMode: 'Manual',
    personalizedScheduledTime: '17:00',
    packageInsertsEnabled: true,
    giftMessagesEnabled: true,
    brandingEnabled: true,
  },
  marketingSocial: {
    appearance: 'Light monochrome',
    timeZone: 'America/Los_Angeles (PST)',
    timeFormat: '12-hour',
  },
  support: {
    defaultPriority: 'Normal',
    defaultTicketType: 'Question',
    emailCustomerOnOpen: true,
    autoAssign: true,
    trackServiceLevels: true,
    allowResetSla: false,
    autocloseDays: '7',
    helpCenterPublic: true,
    helpCenterGreeting: 'How can ManageKube help?',
    helpCenterSubtitle: 'Search documentation or open a support ticket.',
  },
  notifications: {
    teamActivity: true,
    ordersProducts: true,
    accountSecurity: true,
    social: false,
    support: true,
  },
  timeEntries: [
    {
      id: 'te-1',
      date: '2026-12-14',
      person: 'Darin M.',
      customerOrProject: 'Sample Customer — Q4 Audit',
      hours: '2.50',
      billable: true,
      notes: 'Reviewed account reconciliations and chart of accounts.',
    },
  ],
};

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
  vendors: INITIAL_VENDORS,
  vendorNotes: [],
  vendorCredits: [],
  customers: INITIAL_CUSTOMERS,
  customerNotes: [],
  customerTasks: [],
  employees: INITIAL_EMPLOYEES,
  products: INITIAL_PRODUCTS,
  productCategories: INITIAL_PRODUCT_CATEGORIES,
  inventoryAdjustmentLines: INITIAL_ADJUSTMENT_LINES,
  inventoryAdjustments: [],
  salesOrders: INITIAL_SALES_ORDERS,
  journalEntries: [],
  chartAccounts: INITIAL_CHART_ACCOUNTS,
  bankRegisterTxs: INITIAL_BANK_REGISTER_TXS,
  reconciliations: INITIAL_RECONCILIATIONS,
  connectedBanks: INITIAL_CONNECTED_BANKS,
  bankFeedTxs: INITIAL_BANK_FEED_TXS,
  bankRules: INITIAL_BANK_RULES,
  receiptDocs: [],
  receiptForwardingEmail: DEFAULT_RECEIPT_FORWARDING_EMAIL,
  favoriteReportIds: DEFAULT_FAVORITE_REPORT_IDS,
  customReports: INITIAL_CUSTOM_REPORTS,
  accessRoles: INITIAL_ACCESS_ROLES,
  workspaceSettings: DEFAULT_WORKSPACE_SETTINGS,
  formLayoutConfig: DEFAULT_FORM_LAYOUT_CONFIG,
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
  vendors: VendorRecord[];
  vendorNotes: VendorNoteRecord[];
  vendorCredits: VendorCreditRecord[];
  customers: CustomerRecord[];
  customerNotes: CustomerNoteRecord[];
  customerTasks: CustomerTaskRecord[];
  employees: EmployeeRecord[];
  products: ProductServiceRecord[];
  productCategories: ProductCategoryRecord[];
  inventoryAdjustmentLines: InventoryAdjustmentLine[];
  inventoryAdjustments: InventoryAdjustmentRecord[];
  salesOrders: SalesOrderRecord[];
  journalEntries: JournalEntryRecord[];
  chartAccounts: ChartAccountRecord[];
  bankRegisterTxs: BankRegisterTxRecord[];
  reconciliations: ReconciliationRecord[];
  connectedBanks: ConnectedBankAccountRecord[];
  bankFeedTxs: BankFeedTxRecord[];
  bankRules: BankRuleRecord[];
  receiptDocs: ReceiptDocumentRecord[];
  receiptForwardingEmail: string;
  favoriteReportIds: string[];
  customReports: CustomReportRecord[];
  accessRoles: AccessRoleRecord[];
  workspaceSettings: WorkspaceSettingsState;
  formLayoutConfig: FormLayoutConfig;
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
  createDraftBillsFromUpload: (files: { name: string; size: number }[]) => BillRecord[];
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
  saveVendor: (
    vendor: Omit<VendorRecord, 'id' | 'createdAt'> & { id?: string }
  ) => VendorRecord;
  toggleVendorStatus: (vendorId: string) => void;
  addVendorNote: (note: Omit<VendorNoteRecord, 'id' | 'createdAt'>) => void;
  saveVendorCredit: (
    credit: Omit<VendorCreditRecord, 'id' | 'createdAt'>
  ) => VendorCreditRecord;
  saveFormLayoutConfig: (config: FormLayoutConfig) => void;
  saveCustomer: (
    customer: Omit<CustomerRecord, 'id' | 'createdAt'> & { id?: string }
  ) => CustomerRecord;
  toggleCustomerStatus: (customerId: string) => void;
  addCustomerNote: (note: Omit<CustomerNoteRecord, 'id' | 'createdAt'>) => void;
  addCustomerTask: (task: Omit<CustomerTaskRecord, 'id' | 'createdAt'>) => void;
  toggleCustomerTask: (taskId: string) => void;
  deleteCustomerTask: (taskId: string) => void;
  saveEmployee: (
    emp: Omit<EmployeeRecord, 'id' | 'createdAt'> & { id?: string }
  ) => EmployeeRecord;
  toggleEmployeeStatus: (employeeId: string) => void;
  deleteEmployee: (employeeId: string) => void;
  addEmployeeNote: (employeeId: string, text: string) => void;
  saveProductService: (
    prod: Omit<ProductServiceRecord, 'id' | 'createdAt'> & { id?: string }
  ) => ProductServiceRecord;
  toggleProductServiceStatus: (productId: string) => void;
  saveProductCategory: (cat: { id?: string; name: string; parentId: string | null }) => ProductCategoryRecord;
  deleteProductCategory: (categoryId: string) => void;
  saveInventoryAdjustment: (
    adj: Omit<InventoryAdjustmentRecord, 'id' | 'createdAt'>
  ) => InventoryAdjustmentRecord;
  saveSalesOrder: (
    order: Omit<SalesOrderRecord, 'id' | 'createdAt'> & { id?: string }
  ) => SalesOrderRecord;
  saveJournalEntry: (
    entry: Omit<JournalEntryRecord, 'id' | 'createdAt'>
  ) => JournalEntryRecord;
  saveChartAccount: (
    acc: Omit<ChartAccountRecord, 'id'> & { id?: string }
  ) => ChartAccountRecord;
  toggleChartAccountStatus: (accountId: string) => void;
  saveBankRegisterTx: (
    tx: Omit<BankRegisterTxRecord, 'id' | 'createdAt'>
  ) => BankRegisterTxRecord;
  toggleRegisterCleared: (txId: string) => void;
  duplicateRegisterTx: (txId: string) => void;
  saveReconciliation: (payload: {
    accountName: string;
    statementEndingDate: string;
    beginningBalance: number;
    endingBalance: number;
    clearedTxIds: string[];
    serviceCharge?: number;
    serviceChargeDate?: string;
    serviceChargeAccount?: string;
    interestEarned?: number;
    interestEarnedDate?: string;
    interestEarnedAccount?: string;
  }) => ReconciliationRecord;
  connectBankAccount: (payload: {
    institutionName: string;
    accountName: string;
    beginningBalance?: number;
  }) => ConnectedBankAccountRecord;
  updateBankFeedTx: (txId: string, patch: Partial<BankFeedTxRecord>) => void;
  postBankFeedTx: (txId: string) => void;
  excludeBankFeedTx: (txId: string) => void;
  batchBankFeedAction: (ids: string[], action: 'post' | 'exclude' | 'restore') => void;
  uploadBankFeedCsv: (
    bankAccountName: string,
    rows: { date: string; description: string; spent: number; received: number }[]
  ) => number;
  saveBankRule: (
    rule: Omit<BankRuleRecord, 'id' | 'priority' | 'createdAt'> & { id?: string }
  ) => BankRuleRecord;
  deleteBankRules: (ruleIds: string[]) => void;
  toggleBankRulesActive: (ruleIds: string[], active: boolean) => void;
  reorderBankRule: (ruleId: string, direction: 'up' | 'down') => void;
  applyRulesToPendingFeed: () => number;
  addReceiptsFromFiles: (files: { name: string; size: number }[]) => ReceiptDocumentRecord[];
  updateReceiptDoc: (receiptId: string, patch: Partial<ReceiptDocumentRecord>) => void;
  approveReceiptToExpense: (receiptId: string) => void;
  deleteReceiptDocs: (receiptIds: string[]) => void;
  saveReceiptForwardingEmail: (email: string) => void;
  toggleFavoriteReport: (reportId: string) => void;
  saveCustomReport: (payload: {
    name: string;
    baseReportId: string;
    group?: string;
    dateRange?: CustomReportRecord['dateRange'];
  }) => CustomReportRecord;
  deleteCustomReport: (reportId: string) => void;
  saveAccessRole: (role: Omit<AccessRoleRecord, 'id' | 'updatedAt'> & { id?: string }) => AccessRoleRecord;
  deleteAccessRole: (roleId: string) => void;
  saveWorkspaceSettings: (patch: Partial<WorkspaceSettingsState>) => void;
  addTimeEntry: (entry: Omit<TimeEntryRecord, 'id'>) => void;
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
        vendors:
          Array.isArray(parsed.vendors) && parsed.vendors.length > 0
            ? parsed.vendors
            : INITIAL_VENDORS,
        vendorNotes: Array.isArray(parsed.vendorNotes) ? parsed.vendorNotes : [],
        vendorCredits: Array.isArray(parsed.vendorCredits) ? parsed.vendorCredits : [],
        customers:
          Array.isArray(parsed.customers) && parsed.customers.length > 0
            ? parsed.customers
            : INITIAL_CUSTOMERS,
        customerNotes: Array.isArray(parsed.customerNotes) ? parsed.customerNotes : [],
        customerTasks: Array.isArray(parsed.customerTasks) ? parsed.customerTasks : [],
        employees:
          Array.isArray(parsed.employees) && parsed.employees.length > 0
            ? parsed.employees
            : INITIAL_EMPLOYEES,
        products:
          Array.isArray(parsed.products) && parsed.products.length > 0
            ? parsed.products
            : INITIAL_PRODUCTS,
        productCategories:
          Array.isArray(parsed.productCategories) && parsed.productCategories.length > 0
            ? parsed.productCategories
            : INITIAL_PRODUCT_CATEGORIES,
        inventoryAdjustmentLines:
          Array.isArray(parsed.inventoryAdjustmentLines) &&
          parsed.inventoryAdjustmentLines.length > 0
            ? parsed.inventoryAdjustmentLines
            : INITIAL_ADJUSTMENT_LINES,
        inventoryAdjustments: Array.isArray(parsed.inventoryAdjustments)
          ? parsed.inventoryAdjustments
          : [],
        salesOrders:
          Array.isArray(parsed.salesOrders) && parsed.salesOrders.length > 0
            ? parsed.salesOrders
            : INITIAL_SALES_ORDERS,
        journalEntries: Array.isArray(parsed.journalEntries)
          ? parsed.journalEntries
          : [],
        chartAccounts:
          Array.isArray(parsed.chartAccounts) &&
          parsed.chartAccounts.length >= 92 &&
          parsed.chartAccounts.some((c: ChartAccountRecord) => c.id === 'coa-gain-loss-assets')
            ? parsed.chartAccounts
            : INITIAL_CHART_ACCOUNTS,
        bankRegisterTxs:
          Array.isArray(parsed.bankRegisterTxs) && parsed.bankRegisterTxs.length > 0
            ? parsed.bankRegisterTxs.some((t: BankRegisterTxRecord) => t.id === 'br-ap-1')
              ? parsed.bankRegisterTxs
              : [
                  ...parsed.bankRegisterTxs,
                  ...INITIAL_BANK_REGISTER_TXS.filter(
                    (seed) =>
                      !parsed.bankRegisterTxs.some(
                        (existing: BankRegisterTxRecord) => existing.id === seed.id
                      )
                  ),
                ]
            : INITIAL_BANK_REGISTER_TXS,
        reconciliations:
          Array.isArray(parsed.reconciliations) && parsed.reconciliations.length > 0
            ? parsed.reconciliations
            : INITIAL_RECONCILIATIONS,
        connectedBanks:
          Array.isArray(parsed.connectedBanks) && parsed.connectedBanks.length > 0
            ? parsed.connectedBanks
            : INITIAL_CONNECTED_BANKS,
        bankFeedTxs:
          Array.isArray(parsed.bankFeedTxs) && parsed.bankFeedTxs.length > 0
            ? parsed.bankFeedTxs
            : INITIAL_BANK_FEED_TXS,
        bankRules:
          Array.isArray(parsed.bankRules)
            ? parsed.bankRules
            : INITIAL_BANK_RULES,
        receiptDocs: Array.isArray(parsed.receiptDocs) ? parsed.receiptDocs : [],
        receiptForwardingEmail:
          typeof parsed.receiptForwardingEmail === 'string' && parsed.receiptForwardingEmail
            ? parsed.receiptForwardingEmail
            : DEFAULT_RECEIPT_FORWARDING_EMAIL,
        favoriteReportIds: Array.isArray(parsed.favoriteReportIds)
          ? parsed.favoriteReportIds
          : DEFAULT_FAVORITE_REPORT_IDS,
        customReports: Array.isArray(parsed.customReports)
          ? parsed.customReports
          : INITIAL_CUSTOM_REPORTS,
        accessRoles:
          Array.isArray(parsed.accessRoles) && parsed.accessRoles.length > 0
            ? parsed.accessRoles
            : INITIAL_ACCESS_ROLES,
        workspaceSettings: {
          ...DEFAULT_WORKSPACE_SETTINGS,
          ...(parsed.workspaceSettings || {}),
          profile: {
            ...DEFAULT_WORKSPACE_SETTINGS.profile,
            ...(parsed.workspaceSettings?.profile || {}),
          },
          businessInfo: {
            ...DEFAULT_WORKSPACE_SETTINGS.businessInfo,
            ...(parsed.workspaceSettings?.businessInfo || {}),
          },
          shop: {
            ...DEFAULT_WORKSPACE_SETTINGS.shop,
            ...(parsed.workspaceSettings?.shop || {}),
          },
          marketingSocial: {
            ...DEFAULT_WORKSPACE_SETTINGS.marketingSocial,
            ...(parsed.workspaceSettings?.marketingSocial || {}),
          },
          support: {
            ...DEFAULT_WORKSPACE_SETTINGS.support,
            ...(parsed.workspaceSettings?.support || {}),
          },
          notifications: {
            ...DEFAULT_WORKSPACE_SETTINGS.notifications,
            ...(parsed.workspaceSettings?.notifications || {}),
          },
          timeEntries: Array.isArray(parsed.workspaceSettings?.timeEntries)
            ? parsed.workspaceSettings.timeEntries
            : DEFAULT_WORKSPACE_SETTINGS.timeEntries,
        },
        formLayoutConfig: {
          ...DEFAULT_FORM_LAYOUT_CONFIG,
          ...(parsed.formLayoutConfig || {}),
        },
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
    const isJournal = tpl.kind === 'journal-entry';
    const kindLabel = isJournal
      ? 'Journal Entry'
      : isPayment
        ? 'Payment'
        : 'Template';
    const catLabel = isJournal
      ? 'Recurring journal entry'
      : isPayment
        ? 'Recurring payment'
        : 'Recurring sales receipt';

    const newEntry: RegisterEntry = {
      id: `reg-${Date.now()}`,
      date: tpl.startDate || '2026-12-13',
      description: `Recurring ${kindLabel} "${tpl.templateName}" (${tpl.interval}) — ${tpl.customerName || 'Ledger'}`,
      category: `${catLabel} (${tpl.type})`,
      amount: tpl.total,
    };

    persistLedger({
      ...ledgerState,
      entries: [newEntry, ...ledgerState.entries],
      recurringTemplates: [newTpl, ...ledgerState.recurringTemplates],
    });

    showToast(
      `Saved recurring ${catLabel.toLowerCase()} "${tpl.templateName}"`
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

  const createDraftBillsFromUpload = (
    files: { name: string; size: number }[]
  ): BillRecord[] => {
    const nowIso = new Date().toISOString();
    const baseNum = 200 + ledgerState.bills.length;
    const created: BillRecord[] = files.map((file, idx) => {
      const cleanVendor =
        file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim() || 'Uploaded Vendor';
      return {
        id: `bill-upload-${Date.now()}-${idx}`,
        billNo: String(baseNum + idx),
        vendor: cleanVendor.slice(0, 32),
        source: `Autofill · ${file.name}`,
        terms: 'Net 30',
        billDate: '12/13/2026',
        dueDate: '01/12/2027',
        mailingAddress: cleanVendor,
        category: 'Cost of Goods Sold',
        className: '',
        location: '',
        memo: `Autofilled from ${file.name}`,
        amount: 75.0,
        openBalance: 75.0,
        credits: 0,
        status: 'for-review',
        approvalStatus: 'Needs review',
        attachmentsCount: 1,
        lines: [
          {
            id: `bill-upload-line-${Date.now()}-${idx}`,
            category: 'Cost of Goods Sold',
            description: `Extracted from ${file.name}`,
            amount: 75.0,
          },
        ],
        createdAt: nowIso,
      };
    });

    persistLedger({
      ...ledgerState,
      bills: [...created, ...ledgerState.bills],
    });
    showToast(
      `Autofilled ${created.length} bill${created.length === 1 ? '' : 's'} into For review`
    );
    return created;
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

  const saveVendor = (
    vendor: Omit<VendorRecord, 'id' | 'createdAt'> & { id?: string }
  ): VendorRecord => {
    const existing = vendor.id
      ? ledgerState.vendors.find((v) => v.id === vendor.id)
      : undefined;

    const record: VendorRecord = existing
      ? { ...existing, ...vendor, id: existing.id, createdAt: existing.createdAt }
      : {
          ...vendor,
          id: `vendor-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };

    const nextVendors = existing
      ? ledgerState.vendors.map((v) => (v.id === existing.id ? record : v))
      : [record, ...ledgerState.vendors];

    persistLedger({
      ...ledgerState,
      vendors: nextVendors,
    });

    showToast(
      existing
        ? `Updated vendor "${record.displayName || record.companyName}"`
        : `Vendor "${record.displayName || record.companyName}" saved successfully.`
    );
    return record;
  };

  const toggleVendorStatus = (vendorId: string) => {
    const target = ledgerState.vendors.find((v) => v.id === vendorId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    persistLedger({
      ...ledgerState,
      vendors: ledgerState.vendors.map((v) =>
        v.id === vendorId ? { ...v, status: nextStatus } : v
      ),
    });
    showToast(`${target.displayName || target.companyName} marked ${nextStatus.toLowerCase()}`);
  };

  const addVendorNote = (note: Omit<VendorNoteRecord, 'id' | 'createdAt'>) => {
    const newNote: VendorNoteRecord = {
      ...note,
      id: `vnote-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    persistLedger({
      ...ledgerState,
      vendorNotes: [newNote, ...ledgerState.vendorNotes],
    });
    showToast('Vendor note saved');
  };

  const saveVendorCredit = (
    credit: Omit<VendorCreditRecord, 'id' | 'createdAt'>
  ): VendorCreditRecord => {
    const created: VendorCreditRecord = {
      ...credit,
      id: `vc-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const newEntry: RegisterEntry = {
      id: `reg-vc-${Date.now()}`,
      date: credit.paymentDate || '2026-12-13',
      description: `Vendor Credit${credit.refNo ? ` #${credit.refNo}` : ''} — ${credit.vendor || 'Vendor'}`,
      category: credit.lines[0]?.category || 'Accounts payable credit',
      amount: credit.amount,
    };

    persistLedger({
      ...ledgerState,
      entries: [newEntry, ...ledgerState.entries],
      vendorCredits: [created, ...ledgerState.vendorCredits],
    });
    showToast(
      `Saved $${credit.amount.toFixed(2)} vendor credit for ${credit.vendor || 'vendor'}`
    );
    return created;
  };

  const saveFormLayoutConfig = (config: FormLayoutConfig) => {
    persistLedger({
      ...ledgerState,
      formLayoutConfig: config,
    });
    showToast('Form layout & email template saved');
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

  const saveEmployee = (
    emp: Omit<EmployeeRecord, 'id' | 'createdAt'> & { id?: string }
  ): EmployeeRecord => {
    const existing = emp.id
      ? ledgerState.employees.find((e) => e.id === emp.id)
      : undefined;
    const displayName =
      emp.displayName ||
      [emp.firstName, emp.lastName].filter(Boolean).join(' ').trim() ||
      'New Employee';
    const record: EmployeeRecord = existing
      ? {
          ...existing,
          ...emp,
          displayName,
          id: existing.id,
          createdAt: existing.createdAt,
        }
      : {
          ...emp,
          displayName,
          id: `emp-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };

    const nextEmployees = existing
      ? ledgerState.employees.map((e) => (e.id === existing.id ? record : e))
      : [record, ...ledgerState.employees];

    persistLedger({
      ...ledgerState,
      employees: nextEmployees,
    });
    showToast(
      existing ? `Updated ${record.displayName}` : `Added employee ${record.displayName}`
    );
    return record;
  };

  const toggleEmployeeStatus = (employeeId: string) => {
    const target = ledgerState.employees.find((e) => e.id === employeeId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    persistLedger({
      ...ledgerState,
      employees: ledgerState.employees.map((e) =>
        e.id === employeeId ? { ...e, status: nextStatus } : e
      ),
    });
    showToast(`${target.displayName} marked ${nextStatus.toLowerCase()}`);
  };

  const deleteEmployee = (employeeId: string) => {
    const target = ledgerState.employees.find((e) => e.id === employeeId);
    persistLedger({
      ...ledgerState,
      employees: ledgerState.employees.filter((e) => e.id !== employeeId),
    });
    showToast(target ? `Removed ${target.displayName}` : 'Employee removed');
  };

  const addEmployeeNote = (employeeId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const newNote: EmployeeNoteRecord = {
      id: `emp-note-${Date.now()}`,
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    persistLedger({
      ...ledgerState,
      employees: ledgerState.employees.map((e) =>
        e.id === employeeId ? { ...e, notes: [newNote, ...e.notes] } : e
      ),
    });
    showToast('Employee note saved');
  };

  const saveProductService = (
    prod: Omit<ProductServiceRecord, 'id' | 'createdAt'> & { id?: string }
  ): ProductServiceRecord => {
    const existing = prod.id
      ? ledgerState.products.find((p) => p.id === prod.id)
      : undefined;
    const record: ProductServiceRecord = existing
      ? { ...existing, ...prod, id: existing.id, createdAt: existing.createdAt }
      : {
          ...prod,
          id: `prod-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
    const nextProducts = existing
      ? ledgerState.products.map((p) => (p.id === existing.id ? record : p))
      : [record, ...ledgerState.products];

    let nextAdjLines = ledgerState.inventoryAdjustmentLines;
    if (!existing && record.itemType === 'Inventory') {
      nextAdjLines = [
        {
          id: `adj-l-${Date.now()}`,
          variantName: record.name,
          sku: record.sku || 'NEW-SKU',
          qtyOnHand: record.qtyOnHand,
          newQty: record.qtyOnHand,
        },
        ...nextAdjLines,
      ];
    }

    persistLedger({
      ...ledgerState,
      products: nextProducts,
      inventoryAdjustmentLines: nextAdjLines,
    });
    showToast(
      existing ? `Updated ${record.name}` : `Added ${record.name} to catalog`
    );
    return record;
  };

  const toggleProductServiceStatus = (productId: string) => {
    const target = ledgerState.products.find((p) => p.id === productId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    persistLedger({
      ...ledgerState,
      products: ledgerState.products.map((p) =>
        p.id === productId ? { ...p, status: nextStatus } : p
      ),
    });
    showToast(`${target.name} marked ${nextStatus.toLowerCase()}`);
  };

  const saveProductCategory = (cat: {
    id?: string;
    name: string;
    parentId: string | null;
  }): ProductCategoryRecord => {
    const existing = cat.id
      ? ledgerState.productCategories.find((c) => c.id === cat.id)
      : undefined;
    const record: ProductCategoryRecord = existing
      ? { ...existing, name: cat.name, parentId: cat.parentId }
      : {
          id: `cat-${Date.now()}`,
          name: cat.name,
          parentId: cat.parentId,
        };
    const nextCats = existing
      ? ledgerState.productCategories.map((c) => (c.id === existing.id ? record : c))
      : [...ledgerState.productCategories, record];
    persistLedger({
      ...ledgerState,
      productCategories: nextCats,
    });
    showToast(existing ? `Updated category "${record.name}"` : `Added category "${record.name}"`);
    return record;
  };

  const deleteProductCategory = (categoryId: string) => {
    const toRemove = new Set<string>([categoryId]);
    let added = true;
    while (added) {
      added = false;
      for (const c of ledgerState.productCategories) {
        if (c.parentId && toRemove.has(c.parentId) && !toRemove.has(c.id)) {
          toRemove.add(c.id);
          added = true;
        }
      }
    }
    persistLedger({
      ...ledgerState,
      productCategories: ledgerState.productCategories.filter(
        (c) => !toRemove.has(c.id)
      ),
    });
    showToast('Category removed');
  };

  const saveInventoryAdjustment = (
    adj: Omit<InventoryAdjustmentRecord, 'id' | 'createdAt'>
  ): InventoryAdjustmentRecord => {
    const record: InventoryAdjustmentRecord = {
      ...adj,
      id: `inv-adj-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const updatedLines = adj.lines.map((l) => ({
      ...l,
      qtyOnHand: l.newQty,
    }));
    const skuMap = new Map(updatedLines.map((l) => [l.sku, l.newQty]));
    const nextProducts = ledgerState.products.map((p) =>
      p.sku && skuMap.has(p.sku) ? { ...p, qtyOnHand: skuMap.get(p.sku) ?? p.qtyOnHand } : p
    );
    const totalDelta = adj.lines.reduce(
      (sum, l) => sum + (l.newQty - l.qtyOnHand),
      0
    );
    const newEntry: RegisterEntry = {
      id: `reg-inv-${Date.now()}`,
      date: adj.adjustmentDate || '2026-12-13',
      description: `Inventory Adjustment #${adj.refNo} (${adj.reason})`,
      category: adj.adjustmentAccount || 'Inventory Shrinkage',
      amount: totalDelta,
    };

    persistLedger({
      ...ledgerState,
      entries: [newEntry, ...ledgerState.entries],
      products: nextProducts,
      inventoryAdjustmentLines: updatedLines,
      inventoryAdjustments: [record, ...ledgerState.inventoryAdjustments],
    });
    showToast(`Saved Inventory Quantity Adjustment #${adj.refNo}`);
    return record;
  };

  const saveSalesOrder = (
    order: Omit<SalesOrderRecord, 'id' | 'createdAt'> & { id?: string }
  ): SalesOrderRecord => {
    const existing = order.id
      ? ledgerState.salesOrders.find((o) => o.id === order.id)
      : undefined;
    const record: SalesOrderRecord = existing
      ? { ...existing, ...order, id: existing.id, createdAt: existing.createdAt }
      : {
          ...order,
          id: `so-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
    const nextOrders = existing
      ? ledgerState.salesOrders.map((o) => (o.id === existing.id ? record : o))
      : [record, ...ledgerState.salesOrders];
    persistLedger({
      ...ledgerState,
      salesOrders: nextOrders,
    });
    showToast(
      existing ? `Updated Order ${record.orderNo}` : `Created Order ${record.orderNo}`
    );
    return record;
  };

  const saveJournalEntry = (
    entry: Omit<JournalEntryRecord, 'id' | 'createdAt'>
  ): JournalEntryRecord => {
    const record: JournalEntryRecord = {
      ...entry,
      id: `je-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const regEntry: RegisterEntry = {
      id: `reg-je-${Date.now()}`,
      date: entry.journalDate || '2026-12-13',
      description: `Journal Entry #${entry.journalNo}${entry.memo ? ` — ${entry.memo}` : ''}`,
      category: 'Journal Entry',
      amount: entry.totalDebits,
    };
    persistLedger({
      ...ledgerState,
      entries: [regEntry, ...ledgerState.entries],
      journalEntries: [record, ...ledgerState.journalEntries],
    });
    showToast(`Saved Journal Entry #${entry.journalNo}`);
    return record;
  };

  const saveChartAccount = (
    acc: Omit<ChartAccountRecord, 'id'> & { id?: string }
  ): ChartAccountRecord => {
    const existing = acc.id
      ? ledgerState.chartAccounts.find((c) => c.id === acc.id)
      : undefined;
    const record: ChartAccountRecord = existing
      ? { ...existing, ...acc, id: existing.id }
      : { ...acc, id: `coa-${Date.now()}` };
    const nextAccounts = existing
      ? ledgerState.chartAccounts.map((c) => (c.id === existing.id ? record : c))
      : [...ledgerState.chartAccounts, record];
    persistLedger({
      ...ledgerState,
      chartAccounts: nextAccounts,
    });
    showToast(
      existing
        ? `Updated account "${record.name}"`
        : `Account "${record.name}" saved successfully.`
    );
    return record;
  };

  const toggleChartAccountStatus = (accountId: string) => {
    const target = ledgerState.chartAccounts.find((c) => c.id === accountId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    persistLedger({
      ...ledgerState,
      chartAccounts: ledgerState.chartAccounts.map((c) =>
        c.id === accountId ? { ...c, status: nextStatus } : c
      ),
    });
    showToast(`${target.name} marked ${nextStatus.toLowerCase()}`);
  };

  const saveBankRegisterTx = (
    tx: Omit<BankRegisterTxRecord, 'id' | 'createdAt'>
  ): BankRegisterTxRecord => {
    const record: BankRegisterTxRecord = {
      ...tx,
      id: `br-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const netDelta = (record.deposit || 0) - (record.payment || 0);
    const nextAccounts = ledgerState.chartAccounts.map((c) =>
      c.name === record.accountName && c.workspaceBalance !== null
        ? { ...c, workspaceBalance: Number((c.workspaceBalance + netDelta).toFixed(2)) }
        : c
    );
    const regEntry: RegisterEntry = {
      id: `reg-br-${Date.now()}`,
      date: record.date || '12/13/2026',
      description: `${record.txType}${record.payee ? ` — ${record.payee}` : ''} (${record.accountName})`,
      category: record.accountCategory || record.txType,
      amount: netDelta,
    };
    persistLedger({
      ...ledgerState,
      entries: [regEntry, ...ledgerState.entries],
      chartAccounts: nextAccounts,
      bankRegisterTxs: [...ledgerState.bankRegisterTxs, record],
    });
    showToast(`Added ${record.txType.toLowerCase()} to ${record.accountName} register`);
    return record;
  };

  const toggleRegisterCleared = (txId: string) => {
    persistLedger({
      ...ledgerState,
      bankRegisterTxs: ledgerState.bankRegisterTxs.map((t) => {
        if (t.id !== txId) return t;
        const nextStatus: '' | 'C' | 'R' =
          t.reconcileStatus === '' ? 'C' : t.reconcileStatus === 'C' ? 'R' : '';
        return { ...t, reconcileStatus: nextStatus };
      }),
    });
  };

  const duplicateRegisterTx = (txId: string) => {
    const src = ledgerState.bankRegisterTxs.find((t) => t.id === txId);
    if (!src) return;
    saveBankRegisterTx({
      accountName: src.accountName,
      date: src.date,
      refNo: src.refNo ? `${src.refNo}-COPY` : '',
      txType: src.txType,
      payee: src.payee,
      accountCategory: src.accountCategory,
      memo: src.memo,
      className: src.className,
      location: src.location,
      foreignCurrency: src.foreignCurrency,
      exchangeRate: src.exchangeRate,
      payment: src.payment,
      deposit: src.deposit,
      reconcileStatus: '',
    });
  };

  const saveReconciliation = (payload: {
    accountName: string;
    statementEndingDate: string;
    beginningBalance: number;
    endingBalance: number;
    clearedTxIds: string[];
    serviceCharge?: number;
    serviceChargeDate?: string;
    serviceChargeAccount?: string;
    interestEarned?: number;
    interestEarnedDate?: string;
    interestEarnedAccount?: string;
  }): ReconciliationRecord => {
    const clearedSet = new Set(payload.clearedTxIds);
    let nextTxs = ledgerState.bankRegisterTxs.map((t) =>
      clearedSet.has(t.id) ? { ...t, reconcileStatus: 'R' as const } : t
    );
    const extraEntries: RegisterEntry[] = [];
    let balanceDelta = 0;

    if ((payload.serviceCharge || 0) > 0) {
      const amt = payload.serviceCharge || 0;
      balanceDelta -= amt;
      const svcTx: BankRegisterTxRecord = {
        id: `br-svc-${Date.now()}`,
        accountName: payload.accountName,
        date: payload.serviceChargeDate || payload.statementEndingDate,
        refNo: 'SVC',
        txType: 'Expense',
        payee: 'Bank Service Charge',
        accountCategory: payload.serviceChargeAccount || 'Office expenses',
        memo: 'Reconciliation service charge',
        className: '',
        location: '',
        foreignCurrency: '',
        exchangeRate: '',
        payment: amt,
        deposit: 0,
        reconcileStatus: 'R',
        createdAt: new Date().toISOString(),
      };
      nextTxs = [...nextTxs, svcTx];
      extraEntries.push({
        id: `reg-svc-${Date.now()}`,
        date: svcTx.date,
        description: `Service Charge (${payload.accountName})`,
        category: svcTx.accountCategory,
        amount: -amt,
      });
    }

    if ((payload.interestEarned || 0) > 0) {
      const amt = payload.interestEarned || 0;
      balanceDelta += amt;
      const intTx: BankRegisterTxRecord = {
        id: `br-int-${Date.now() + 1}`,
        accountName: payload.accountName,
        date: payload.interestEarnedDate || payload.statementEndingDate,
        refNo: 'INT',
        txType: 'Deposit',
        payee: 'Bank Interest Earned',
        accountCategory: payload.interestEarnedAccount || 'Interest income',
        memo: 'Reconciliation interest earned',
        className: '',
        location: '',
        foreignCurrency: '',
        exchangeRate: '',
        payment: 0,
        deposit: amt,
        reconcileStatus: 'R',
        createdAt: new Date().toISOString(),
      };
      nextTxs = [...nextTxs, intTx];
      extraEntries.push({
        id: `reg-int-${Date.now() + 1}`,
        date: intTx.date,
        description: `Interest Earned (${payload.accountName})`,
        category: intTx.accountCategory,
        amount: amt,
      });
    }

    const nextAccounts =
      balanceDelta !== 0
        ? ledgerState.chartAccounts.map((c) =>
            c.name === payload.accountName && c.workspaceBalance !== null
              ? { ...c, workspaceBalance: Number((c.workspaceBalance + balanceDelta).toFixed(2)) }
              : c
          )
        : ledgerState.chartAccounts;

    const record: ReconciliationRecord = {
      id: `rec-${Date.now()}`,
      accountName: payload.accountName,
      statementEndingDate: payload.statementEndingDate,
      beginningBalance: payload.beginningBalance,
      endingBalance: payload.endingBalance,
      clearedCount:
        payload.clearedTxIds.length +
        ((payload.serviceCharge || 0) > 0 ? 1 : 0) +
        ((payload.interestEarned || 0) > 0 ? 1 : 0),
      serviceCharge: payload.serviceCharge || 0,
      serviceChargeAccount: payload.serviceChargeAccount || 'Office expenses',
      interestEarned: payload.interestEarned || 0,
      interestEarnedAccount: payload.interestEarnedAccount || 'Interest income',
      reconciledAt: new Date().toISOString(),
    };

    persistLedger({
      ...ledgerState,
      entries: [...extraEntries, ...ledgerState.entries],
      chartAccounts: nextAccounts,
      bankRegisterTxs: nextTxs,
      reconciliations: [record, ...ledgerState.reconciliations],
    });
    showToast(
      `Reconciled ${payload.accountName} through ${payload.statementEndingDate}`
    );
    return record;
  };

  const connectBankAccount = (payload: {
    institutionName: string;
    accountName: string;
    beginningBalance?: number;
  }): ConnectedBankAccountRecord => {
    const existing = ledgerState.connectedBanks.find(
      (b) => b.accountName.toLowerCase() === payload.accountName.trim().toLowerCase()
    );
    if (existing) {
      showToast(`${existing.accountName} is already connected`);
      return existing;
    }

    const bal = payload.beginningBalance || 0;
    const newConn: ConnectedBankAccountRecord = {
      id: `conn-${Date.now()}`,
      institutionName: payload.institutionName,
      accountName: payload.accountName.trim(),
      bankBalance: bal,
      postedBalance: 0,
      connectedAt: new Date().toISOString(),
    };

    const seedFeed: BankFeedTxRecord[] = [
      {
        id: `bf-${Date.now()}-1`,
        bankAccountName: newConn.accountName,
        date: '12/12/2026',
        description: `${payload.institutionName.toUpperCase()} DEPOSIT SETTLEMENT`,
        spent: 0,
        received: 1250.0,
        attachmentCount: 0,
        memo: '',
        fromTo: '',
        category: '',
        txType: 'Deposit',
        status: 'pending',
      },
      {
        id: `bf-${Date.now()}-2`,
        bankAccountName: newConn.accountName,
        date: '12/10/2026',
        description: 'CLOUD HOSTING SUBSCRIPTION',
        spent: 49.0,
        received: 0,
        attachmentCount: 0,
        memo: '',
        fromTo: '',
        category: '',
        txType: 'Expense',
        status: 'pending',
      },
    ];

    const hasCoa = ledgerState.chartAccounts.some(
      (c) => c.name.toLowerCase() === newConn.accountName.toLowerCase()
    );
    const nextCoa = hasCoa
      ? ledgerState.chartAccounts
      : [
          {
            id: `coa-bank-${Date.now()}`,
            name: newConn.accountName,
            accountType: 'Bank',
            detailType: 'Checking',
            statementBadge: 'BAL' as const,
            workspaceBalance: bal,
            bankBalance: bal,
            isSubaccount: false,
            status: 'Active' as const,
          },
          ...ledgerState.chartAccounts,
        ];

    persistLedger({
      ...ledgerState,
      chartAccounts: nextCoa,
      connectedBanks: [...ledgerState.connectedBanks, newConn],
      bankFeedTxs: [...seedFeed, ...ledgerState.bankFeedTxs],
    });
    showToast(`Connected ${newConn.accountName} (${payload.institutionName})`);
    return newConn;
  };

  const updateBankFeedTx = (txId: string, patch: Partial<BankFeedTxRecord>) => {
    persistLedger({
      ...ledgerState,
      bankFeedTxs: ledgerState.bankFeedTxs.map((t) =>
        t.id === txId ? { ...t, ...patch } : t
      ),
    });
  };

  const postBankFeedTx = (txId: string) => {
    const target = ledgerState.bankFeedTxs.find((t) => t.id === txId);
    if (!target) return;

    const delta = Number(((target.received || 0) - (target.spent || 0)).toFixed(2));
    const nextFeed = ledgerState.bankFeedTxs.map((t) =>
      t.id === txId ? { ...t, status: 'posted' as const } : t
    );

    const nextBanks = ledgerState.connectedBanks.map((b) =>
      b.accountName === target.bankAccountName
        ? {
            ...b,
            postedBalance: Number((b.postedBalance + Math.abs(delta)).toFixed(2)),
          }
        : b
    );

    const regEntry: BankRegisterTxRecord = {
      id: `br-feed-${Date.now()}`,
      accountName: target.bankAccountName,
      date: target.date,
      refNo: 'FEED',
      txType: target.received > 0 ? 'Deposit' : 'Expense',
      payee: target.fromTo || target.description,
      accountCategory: target.category || (target.received > 0 ? 'Services' : 'Office expenses'),
      memo: target.memo || target.description,
      className: '',
      location: '',
      foreignCurrency: '',
      exchangeRate: '',
      payment: target.spent || 0,
      deposit: target.received || 0,
      reconcileStatus: 'C',
      createdAt: new Date().toISOString(),
    };

    const nextCoa = ledgerState.chartAccounts.map((c) =>
      c.name === target.bankAccountName && c.workspaceBalance !== null
        ? { ...c, workspaceBalance: Number((c.workspaceBalance + delta).toFixed(2)) }
        : c
    );

    persistLedger({
      ...ledgerState,
      chartAccounts: nextCoa,
      connectedBanks: nextBanks,
      bankFeedTxs: nextFeed,
      bankRegisterTxs: [...ledgerState.bankRegisterTxs, regEntry],
    });
    showToast(
      target.txType === 'Match'
        ? `Matched "${target.description}"`
        : `Posted "${target.description}" to ${target.bankAccountName}`
    );
  };

  const excludeBankFeedTx = (txId: string) => {
    const target = ledgerState.bankFeedTxs.find((t) => t.id === txId);
    if (!target) return;
    const nextStatus = target.status === 'excluded' ? 'pending' : 'excluded';
    persistLedger({
      ...ledgerState,
      bankFeedTxs: ledgerState.bankFeedTxs.map((t) =>
        t.id === txId ? { ...t, status: nextStatus } : t
      ),
    });
    showToast(
      nextStatus === 'excluded'
        ? `Excluded "${target.description}"`
        : `Restored "${target.description}" to Pending`
    );
  };

  const batchBankFeedAction = (
    ids: string[],
    action: 'post' | 'exclude' | 'restore'
  ) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    if (action === 'post') {
      const targets = ledgerState.bankFeedTxs.filter(
        (t) => idSet.has(t.id) && t.status === 'pending'
      );
      if (targets.length === 0) return;
      const newRegEntries: BankRegisterTxRecord[] = targets.map((t, i) => ({
        id: `br-feed-${Date.now()}-${i}`,
        accountName: t.bankAccountName,
        date: t.date,
        refNo: 'FEED',
        txType: t.received > 0 ? 'Deposit' : 'Expense',
        payee: t.fromTo || t.description,
        accountCategory: t.category || (t.received > 0 ? 'Services' : 'Office expenses'),
        memo: t.memo || t.description,
        className: '',
        location: '',
        foreignCurrency: '',
        exchangeRate: '',
        payment: t.spent || 0,
        deposit: t.received || 0,
        reconcileStatus: 'C',
        createdAt: new Date().toISOString(),
      }));
      persistLedger({
        ...ledgerState,
        bankFeedTxs: ledgerState.bankFeedTxs.map((t) =>
          idSet.has(t.id) ? { ...t, status: 'posted' as const } : t
        ),
        bankRegisterTxs: [...ledgerState.bankRegisterTxs, ...newRegEntries],
      });
      showToast(`Posted ${targets.length} bank transaction(s)`);
      return;
    }

    const nextStatus = action === 'exclude' ? 'excluded' : 'pending';
    persistLedger({
      ...ledgerState,
      bankFeedTxs: ledgerState.bankFeedTxs.map((t) =>
        idSet.has(t.id) ? { ...t, status: nextStatus } : t
      ),
    });
    showToast(
      action === 'exclude'
        ? `Excluded ${ids.length} transaction(s)`
        : `Restored ${ids.length} transaction(s) to Pending`
    );
  };

  const uploadBankFeedCsv = (
    bankAccountName: string,
    rows: { date: string; description: string; spent: number; received: number }[]
  ): number => {
    if (rows.length === 0) return 0;
    const created: BankFeedTxRecord[] = rows.map((r, idx) => ({
      id: `bf-csv-${Date.now()}-${idx}`,
      bankAccountName,
      date: r.date || '12/14/2026',
      description: r.description || 'Imported transaction',
      spent: r.spent || 0,
      received: r.received || 0,
      attachmentCount: 0,
      memo: 'Uploaded via CSV',
      fromTo: '',
      category: '',
      txType: r.received > 0 ? 'Deposit' : 'Expense',
      status: 'pending',
    }));
    persistLedger({
      ...ledgerState,
      bankFeedTxs: [...created, ...ledgerState.bankFeedTxs],
    });
    showToast(`Uploaded ${created.length} transaction(s) to ${bankAccountName}`);
    return created.length;
  };

  const saveBankRule = (
    rule: Omit<BankRuleRecord, 'id' | 'priority' | 'createdAt'> & { id?: string }
  ): BankRuleRecord => {
    const existing = rule.id
      ? ledgerState.bankRules.find((r) => r.id === rule.id)
      : undefined;
    const record: BankRuleRecord = {
      ...rule,
      id: existing?.id || `rule-${Date.now()}`,
      priority: existing?.priority || ledgerState.bankRules.length + 1,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    const nextRules = existing
      ? ledgerState.bankRules.map((r) => (r.id === record.id ? record : r))
      : [...ledgerState.bankRules, record];
    persistLedger({
      ...ledgerState,
      bankRules: nextRules,
    });
    showToast(`Saved rule "${record.name}"`);
    return record;
  };

  const deleteBankRules = (ruleIds: string[]) => {
    const idSet = new Set(ruleIds);
    const remaining = ledgerState.bankRules
      .filter((r) => !idSet.has(r.id))
      .map((r, idx) => ({ ...r, priority: idx + 1 }));
    persistLedger({
      ...ledgerState,
      bankRules: remaining,
    });
    showToast(`Deleted ${ruleIds.length} rule(s)`);
  };

  const toggleBankRulesActive = (ruleIds: string[], active: boolean) => {
    const idSet = new Set(ruleIds);
    persistLedger({
      ...ledgerState,
      bankRules: ledgerState.bankRules.map((r) =>
        idSet.has(r.id) ? { ...r, active } : r
      ),
    });
    showToast(`${active ? 'Enabled' : 'Disabled'} ${ruleIds.length} rule(s)`);
  };

  const reorderBankRule = (ruleId: string, direction: 'up' | 'down') => {
    const sorted = [...ledgerState.bankRules].sort((a, b) => a.priority - b.priority);
    const idx = sorted.findIndex((r) => r.id === ruleId);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const swapped = [...sorted];
    const tmp = swapped[idx];
    swapped[idx] = swapped[swapIdx];
    swapped[swapIdx] = tmp;
    const renumbered = swapped.map((r, i) => ({ ...r, priority: i + 1 }));
    persistLedger({
      ...ledgerState,
      bankRules: renumbered,
    });
  };

  const applyRulesToPendingFeed = (): number => {
    const activeRules = [...ledgerState.bankRules]
      .filter((r) => r.active)
      .sort((a, b) => a.priority - b.priority);

    let matchedCount = 0;
    const newRegEntries: BankRegisterTxRecord[] = [];

    const nextFeed = ledgerState.bankFeedTxs.map((tx) => {
      if (tx.status !== 'pending') return tx;

      const matchedRule = activeRules.find((rule) => {
        if (
          rule.bankScope !== 'All bank accounts' &&
          rule.bankScope !== tx.bankAccountName
        ) {
          return false;
        }
        if (rule.forDirection === 'Money out' && tx.spent <= 0) return false;
        if (rule.forDirection === 'Money in' && tx.received <= 0) return false;

        const evalCond = (c: BankRuleCondition): boolean => {
          const val = c.value.trim().toLowerCase();
          if (!val) return false;
          if (c.field === 'Amount') {
            const txAmt = tx.spent > 0 ? tx.spent : tx.received;
            const numVal = Number(c.value) || 0;
            if (c.operator === 'Greater than') return txAmt > numVal;
            if (c.operator === 'Less than') return txAmt < numVal;
            return Math.abs(txAmt - numVal) < 0.01;
          }
          const hay = `${tx.description} ${tx.memo} ${tx.fromTo}`.toLowerCase();
          if (c.operator === 'Contains') return hay.includes(val);
          if (c.operator === 'Does not contain') return !hay.includes(val);
          return hay.trim() === val;
        };

        return rule.conditionMatch === 'all'
          ? rule.conditions.every(evalCond)
          : rule.conditions.some(evalCond);
      });

      if (!matchedRule) return tx;
      matchedCount += 1;

      const autoPosted = matchedRule.applyMode === 'auto';
      if (autoPosted) {
        newRegEntries.push({
          id: `br-rule-${Date.now()}-${matchedCount}`,
          accountName: tx.bankAccountName,
          date: tx.date,
          refNo: 'RULE',
          txType: tx.received > 0 ? 'Deposit' : 'Expense',
          payee: matchedRule.payee || tx.description,
          accountCategory: matchedRule.category || 'Office expenses',
          memo: matchedRule.memo || tx.description,
          className: '',
          location: '',
          foreignCurrency: '',
          exchangeRate: '',
          payment: tx.spent || 0,
          deposit: tx.received || 0,
          reconcileStatus: 'C',
          createdAt: new Date().toISOString(),
        });
      }

      return {
        ...tx,
        fromTo: matchedRule.payee || tx.fromTo,
        category: matchedRule.category || tx.category,
        memo: matchedRule.memo || tx.memo,
        matchedRuleName: matchedRule.name,
        status: autoPosted ? ('posted' as const) : ('pending' as const),
      };
    });

    persistLedger({
      ...ledgerState,
      bankFeedTxs: nextFeed,
      bankRegisterTxs: [...ledgerState.bankRegisterTxs, ...newRegEntries],
    });
    showToast(
      matchedCount > 0
        ? `Applied rules to ${matchedCount} pending transaction(s)`
        : 'No pending transactions matched active rules'
    );
    return matchedCount;
  };

  const addReceiptsFromFiles = (
    files: { name: string; size: number }[]
  ): ReceiptDocumentRecord[] => {
    const nowIso = new Date().toISOString();
    const created: ReceiptDocumentRecord[] = files.map((f, idx) => {
      const cleanStem = f.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      const guessedVendor =
        cleanStem && cleanStem.length > 2
          ? cleanStem.slice(0, 32)
          : `Receipt Vendor ${ledgerState.receiptDocs.length + idx + 1}`;
      const kb = Math.max(1, Math.round(f.size / 1024));
      return {
        id: `rcpt-${Date.now()}-${idx}`,
        fileName: f.name,
        fileSizeLabel: `${kb} KB`,
        date: '12/14/2026',
        vendor: guessedVendor,
        paymentAccount: 'Business AMEX',
        amount: Number((24.5 + idx * 12.25).toFixed(2)),
        tax: 0,
        category: 'Office expenses',
        memo: `Scanned from ${f.name}`,
        status: 'for-review',
        createdAt: nowIso,
      };
    });
    persistLedger({
      ...ledgerState,
      receiptDocs: [...created, ...ledgerState.receiptDocs],
    });
    showToast(`Uploaded ${created.length} receipt(s) for review`);
    return created;
  };

  const updateReceiptDoc = (
    receiptId: string,
    patch: Partial<ReceiptDocumentRecord>
  ) => {
    persistLedger({
      ...ledgerState,
      receiptDocs: ledgerState.receiptDocs.map((r) =>
        r.id === receiptId ? { ...r, ...patch } : r
      ),
    });
  };

  const approveReceiptToExpense = (receiptId: string) => {
    const target = ledgerState.receiptDocs.find((r) => r.id === receiptId);
    if (!target) return;

    const totalAmt = Number(((target.amount || 0) + (target.tax || 0)).toFixed(2));
    const newExp: ExpenseRecord = {
      id: `exp-rcpt-${Date.now()}`,
      payee: target.vendor || 'Vendor',
      paymentAccount: target.paymentAccount || 'Cash',
      paymentDate: target.date || '12/14/2026',
      paymentMethod: 'Credit Card',
      refNo: target.fileName.slice(0, 12),
      memo: target.memo || `Receipt ${target.fileName}`,
      total: totalAmt,
      primaryCategory: target.category || 'Office expenses',
      createdAt: new Date().toISOString(),
    };

    const regEntry: BankRegisterTxRecord = {
      id: `br-rcpt-${Date.now()}`,
      accountName: target.paymentAccount || 'Cash',
      date: target.date || '12/14/2026',
      refNo: 'RCPT',
      txType: 'Expense',
      payee: target.vendor || 'Vendor',
      accountCategory: target.category || 'Office expenses',
      memo: target.memo || target.fileName,
      className: '',
      location: '',
      foreignCurrency: '',
      exchangeRate: '',
      payment: totalAmt,
      deposit: 0,
      reconcileStatus: '',
      createdAt: new Date().toISOString(),
    };

    const nextCoa = ledgerState.chartAccounts.map((c) =>
      c.name === target.paymentAccount && c.workspaceBalance !== null
        ? { ...c, workspaceBalance: Number((c.workspaceBalance - totalAmt).toFixed(2)) }
        : c
    );

    persistLedger({
      ...ledgerState,
      metrics: {
        ...ledgerState.metrics,
        expenses: Number((ledgerState.metrics.expenses + totalAmt).toFixed(2)),
      },
      recordedExpenses: [newExp, ...ledgerState.recordedExpenses],
      bankRegisterTxs: [...ledgerState.bankRegisterTxs, regEntry],
      chartAccounts: nextCoa,
      receiptDocs: ledgerState.receiptDocs.map((r) =>
        r.id === receiptId ? { ...r, status: 'reviewed' as const } : r
      ),
    });
    showToast(`Added receipt "${target.vendor}" ($${totalAmt.toFixed(2)}) to books`);
  };

  const deleteReceiptDocs = (receiptIds: string[]) => {
    const idSet = new Set(receiptIds);
    persistLedger({
      ...ledgerState,
      receiptDocs: ledgerState.receiptDocs.filter((r) => !idSet.has(r.id)),
    });
    showToast(`Removed ${receiptIds.length} receipt(s)`);
  };

  const saveReceiptForwardingEmail = (email: string) => {
    const clean = email.trim() || DEFAULT_RECEIPT_FORWARDING_EMAIL;
    persistLedger({
      ...ledgerState,
      receiptForwardingEmail: clean,
    });
    showToast('Updated receipt forwarding email');
  };

  const toggleFavoriteReport = (reportId: string) => {
    const exists = ledgerState.favoriteReportIds.includes(reportId);
    const nextIds = exists
      ? ledgerState.favoriteReportIds.filter((id) => id !== reportId)
      : [...ledgerState.favoriteReportIds, reportId];
    persistLedger({
      ...ledgerState,
      favoriteReportIds: nextIds,
    });
    showToast(exists ? 'Removed from favorite reports' : 'Added to favorite reports');
  };

  const saveCustomReport = (payload: {
    name: string;
    baseReportId: string;
    group?: string;
    dateRange?: CustomReportRecord['dateRange'];
  }): CustomReportRecord => {
    const created: CustomReportRecord = {
      id: `cr-${Date.now()}`,
      name: payload.name.trim() || 'Custom Report',
      baseReportId: payload.baseReportId || 'profit-loss-comparison',
      group: payload.group || 'Custom',
      dateRange: payload.dateRange || 'ytd',
      createdBy: 'ManageKube Admin',
      createdAt: new Date().toISOString(),
    };
    persistLedger({
      ...ledgerState,
      customReports: [created, ...ledgerState.customReports],
    });
    showToast(`Saved custom report "${created.name}"`);
    return created;
  };

  const deleteCustomReport = (reportId: string) => {
    persistLedger({
      ...ledgerState,
      customReports: ledgerState.customReports.filter((r) => r.id !== reportId),
    });
    showToast('Deleted custom report');
  };

  const saveAccessRole = (
    payload: Omit<AccessRoleRecord, 'id' | 'updatedAt'> & { id?: string }
  ): AccessRoleRecord => {
    const id = payload.id || `role-${Date.now()}`;
    const record: AccessRoleRecord = {
      ...payload,
      id,
      updatedAt: new Date().toISOString(),
    };
    const exists = ledgerState.accessRoles.some((r) => r.id === id);
    const nextRoles = exists
      ? ledgerState.accessRoles.map((r) => (r.id === id ? record : r))
      : [record, ...ledgerState.accessRoles];
    persistLedger({
      ...ledgerState,
      accessRoles: nextRoles,
    });
    showToast(`Saved role "${record.name}"`);
    return record;
  };

  const deleteAccessRole = (roleId: string) => {
    persistLedger({
      ...ledgerState,
      accessRoles: ledgerState.accessRoles.filter((r) => r.id !== roleId),
    });
    showToast('Deleted access role');
  };

  const saveWorkspaceSettings = (patch: Partial<WorkspaceSettingsState>) => {
    persistLedger({
      ...ledgerState,
      workspaceSettings: {
        ...ledgerState.workspaceSettings,
        ...patch,
      },
    });
    showToast('Settings saved');
  };

  const addTimeEntry = (entry: Omit<TimeEntryRecord, 'id'>) => {
    const created: TimeEntryRecord = {
      ...entry,
      id: `te-${Date.now()}`,
    };
    persistLedger({
      ...ledgerState,
      workspaceSettings: {
        ...ledgerState.workspaceSettings,
        timeEntries: [created, ...ledgerState.workspaceSettings.timeEntries],
      },
    });
    showToast('Time entry recorded');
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
        vendors: ledgerState.vendors,
        vendorNotes: ledgerState.vendorNotes,
        vendorCredits: ledgerState.vendorCredits,
        customers: ledgerState.customers,
        customerNotes: ledgerState.customerNotes,
        customerTasks: ledgerState.customerTasks,
        employees: ledgerState.employees,
        products: ledgerState.products,
        productCategories: ledgerState.productCategories,
        inventoryAdjustmentLines: ledgerState.inventoryAdjustmentLines,
        inventoryAdjustments: ledgerState.inventoryAdjustments,
        salesOrders: ledgerState.salesOrders,
        journalEntries: ledgerState.journalEntries,
        chartAccounts: ledgerState.chartAccounts,
        bankRegisterTxs: ledgerState.bankRegisterTxs,
        reconciliations: ledgerState.reconciliations,
        connectedBanks: ledgerState.connectedBanks,
        bankFeedTxs: ledgerState.bankFeedTxs,
        bankRules: ledgerState.bankRules,
        receiptDocs: ledgerState.receiptDocs,
        receiptForwardingEmail: ledgerState.receiptForwardingEmail,
        favoriteReportIds: ledgerState.favoriteReportIds,
        customReports: ledgerState.customReports,
        accessRoles: ledgerState.accessRoles,
        workspaceSettings: ledgerState.workspaceSettings,
        formLayoutConfig: ledgerState.formLayoutConfig,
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
        createDraftBillsFromUpload,
        approveReviewBill,
        deleteBill,
        payBillsBatch,
        updateBillPayment,
        voidBillPayment,
        recordCheck,
        markChecksPrinted,
        voidCheck,
        saveVendor,
        toggleVendorStatus,
        addVendorNote,
        saveVendorCredit,
        saveFormLayoutConfig,
        saveCustomer,
        toggleCustomerStatus,
        addCustomerNote,
        addCustomerTask,
        toggleCustomerTask,
        deleteCustomerTask,
        saveEmployee,
        toggleEmployeeStatus,
        deleteEmployee,
        addEmployeeNote,
        saveProductService,
        toggleProductServiceStatus,
        saveProductCategory,
        deleteProductCategory,
        saveInventoryAdjustment,
        saveSalesOrder,
        saveJournalEntry,
        saveChartAccount,
        toggleChartAccountStatus,
        saveBankRegisterTx,
        toggleRegisterCleared,
        duplicateRegisterTx,
        saveReconciliation,
        connectBankAccount,
        updateBankFeedTx,
        postBankFeedTx,
        excludeBankFeedTx,
        batchBankFeedAction,
        uploadBankFeedCsv,
        saveBankRule,
        deleteBankRules,
        toggleBankRulesActive,
        reorderBankRule,
        applyRulesToPendingFeed,
        addReceiptsFromFiles,
        updateReceiptDoc,
        approveReceiptToExpense,
        deleteReceiptDocs,
        saveReceiptForwardingEmail,
        toggleFavoriteReport,
        saveCustomReport,
        deleteCustomReport,
        saveAccessRole,
        deleteAccessRole,
        saveWorkspaceSettings,
        addTimeEntry,
        exportSummaryCsv,
        showToast,
      }}
    >
      {children}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-none border border-slate-300 bg-white px-4 py-2.5 text-[12.5px] font-medium text-slate-900 shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-blue-700" />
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
