export interface StandardReportDef {
  id: string;
  title: string;
  section: 'core' | 'payroll';
  hasDocIcon?: boolean;
  isNew?: boolean;
  highlighted?: boolean;
  subText?: string;
  description: string;
}

export const CORE_STANDARD_REPORTS: StandardReportDef[] = [
  {
    id: 'balance-sheet-comparison',
    title: 'Balance Sheet Comparison',
    section: 'core',
    description: 'Assets, liabilities, and equity compared against the prior period.',
  },
  {
    id: 'profit-loss-comparison',
    title: 'Profit and Loss Comparison',
    section: 'core',
    description: 'Income, COGS, operating expenses, and net income vs. prior period.',
  },
  {
    id: 'balance-sheet-summary',
    title: 'Balance Sheet Summary',
    section: 'core',
    description: 'High-level snapshot of what the business owns, owes, and retains.',
  },
  {
    id: 'recent-transactions',
    title: 'Recent Transactions',
    section: 'core',
    hasDocIcon: true,
    description: 'Most recently posted invoices, bills, checks, expenses, and deposits.',
  },
  {
    id: 'statement-of-cash-flows',
    title: 'Statement of Cash Flows',
    section: 'core',
    description: 'Cash inflows and outflows across operating, investing, and financing.',
  },
  {
    id: 'reconciliation-reports',
    title: 'Reconciliation Reports',
    section: 'core',
    description: 'Statement ending balances, cleared items, and reconciliation history.',
  },
  {
    id: 'general-ledger',
    title: 'General Ledger',
    section: 'core',
    description: 'Complete account-by-account transaction detail and running balances.',
  },
  {
    id: 'trial-balance',
    title: 'Trial Balance',
    section: 'core',
    description: 'Summary of all debit and credit account balances as of report end date.',
  },
  {
    id: 'general-ledger-list',
    title: 'General Ledger List',
    section: 'core',
    description: 'Complete Chart of Accounts directory with types, statements, and balances.',
  },
  {
    id: 'transaction-detail-by-account',
    title: 'Transaction Detail by Account',
    section: 'core',
    hasDocIcon: true,
    description: 'Grouped transaction postings across every active Chart of Accounts ledger.',
  },
  {
    id: 'journal',
    title: 'Journal',
    section: 'core',
    hasDocIcon: true,
    description: 'Chronological double-entry debit and credit lines across all entries.',
  },
  {
    id: 'transaction-list-by-date',
    title: 'Transaction List by Date',
    section: 'core',
    hasDocIcon: true,
    description: 'All recorded ledger transactions sorted chronologically by date.',
  },
  {
    id: 'class-list',
    title: 'Class List',
    section: 'core',
    hasDocIcon: true,
    description: 'Revenue and expense rollups grouped by department or class tag.',
  },
  {
    id: 'transaction-list-with-splits',
    title: 'Transaction List with Splits',
    section: 'core',
    description: 'Transactions showing multi-line split allocations and distribution accounts.',
  },
  {
    id: 'recurring-template-list',
    title: 'Recurring Template List',
    section: 'core',
    description: 'Scheduled, reminder, and unscheduled recurring templates and amounts.',
  },
];

export const PAYROLL_STANDARD_REPORTS: StandardReportDef[] = [
  {
    id: 'paycheck-history',
    title: 'Paycheck History',
    section: 'payroll',
    description: 'Issued employee paychecks, pay dates, net pay, and payment status.',
  },
  {
    id: 'payroll-tax-liability',
    title: 'Payroll Tax Liability',
    section: 'payroll',
    description: 'Federal, state, and local payroll taxes owed and deposited.',
  },
  {
    id: 'contractor-payments',
    title: 'Contractor Payments',
    section: 'payroll',
    description: 'Payments issued to 1099 vendors and outside service contractors.',
  },
  {
    id: 'payroll-tax-payments',
    title: 'Payroll Tax Payments',
    section: 'payroll',
    description: 'Tax agency payments recorded against payroll tax liabilities.',
  },
  {
    id: 'payroll-deductions-contributions',
    title: 'Payroll Deductions/Contributions',
    section: 'payroll',
    description: 'Employee withholdings and employer benefit contributions.',
  },
  {
    id: 'payroll-tax-transactions',
    title: 'Payroll Tax Transactions',
    section: 'payroll',
    isNew: true,
    description: 'Detailed tax accrual and remittance postings by period.',
  },
  {
    id: 'payroll-summary-by-employee',
    title: 'Payroll Summary by Employee',
    section: 'payroll',
    description: 'Gross wages, taxes, deductions, and net pay summarized per employee.',
  },
  {
    id: 'total-payroll-cost',
    title: 'Total Payroll Cost',
    section: 'payroll',
    description: 'All-in employer cost including wages, employer taxes, and benefits.',
  },
  {
    id: 'employee-directory',
    title: 'Employee Directory',
    section: 'payroll',
    description: 'Active and inactive team roster with titles, departments, and hire dates.',
  },
  {
    id: 'total-pay',
    title: 'Total Pay',
    section: 'payroll',
    description: 'Regular, salary, bonus, and reimbursement earnings totals.',
  },
  {
    id: 'employee-details',
    title: 'Employee Details',
    section: 'payroll',
    description: 'Detailed employee profile, status, contact info, and check print names.',
  },
  {
    id: 'payroll-tax-and-wage-summary',
    title: 'Payroll Tax and Wage Summary',
    section: 'payroll',
    description: 'Taxable wages and total tax withheld across federal and state filings.',
  },
  {
    id: 'multiple-worksites',
    title: 'Multiple Worksites',
    section: 'payroll',
    description: 'Headcount and payroll distribution broken out by office location.',
  },
  {
    id: 'workers-compensation',
    title: 'Workers’ Compensation',
    section: 'payroll',
    description: 'Class-code wage summary for workers compensation audits.',
  },
  {
    id: 'payroll-details',
    title: 'Payroll Details',
    section: 'payroll',
    description: 'Line-by-line paycheck earnings, taxes, and employer contributions.',
  },
  {
    id: 'download-payroll-reports',
    title: 'Download Payroll Reports',
    section: 'payroll',
    description: 'Exportable payroll register and tax filing workpapers.',
  },
  {
    id: 'payroll-item-list',
    title: 'Payroll Item List',
    section: 'payroll',
    description: 'Configured wage, officer salary, payroll tax, and benefit accounts.',
  },
  {
    id: 'recent-edited-time-activities',
    title: 'Recent/Edited Time Activities',
    section: 'payroll',
    description: 'Time-off requests and logged employee time adjustments.',
  },
  {
    id: 'payroll-summary',
    title: 'Payroll Summary',
    section: 'payroll',
    description: 'Company-wide summary of gross pay, withholdings, and net payroll.',
  },
  {
    id: 'performance-review-report',
    title: 'Performance Review Report',
    section: 'payroll',
    isNew: true,
    description: 'Employee review cycle ratings, dates, and reviewer notes.',
  },
  {
    id: 'vacation-and-sick-leave',
    title: 'Vacation and Sick Leave',
    section: 'payroll',
    description: 'Approved and pending PTO, vacation, and sick leave hours by employee.',
  },
  {
    id: 'time-activities-by-employee-detail',
    title: 'Time Activities by Employee Detail',
    section: 'payroll',
    description: 'Granular hours, departments, and status per team member.',
  },
  {
    id: 'retirement-plans',
    title: 'Retirement Plans',
    section: 'payroll',
    description: '401(k) and employer retirement plan contribution tracking.',
  },
  {
    id: 'certified-payroll-report',
    title: 'Certified Payroll Report',
    section: 'payroll',
    isNew: true,
    description: 'Prevailing-wage payroll compliance breakdown by employee.',
  },
  {
    id: 'state-mandated-retirement-plans',
    title: 'State Mandated Retirement Plans',
    section: 'payroll',
    description: 'State-mandated retirement plan eligibility and withholding status.',
  },
  {
    id: 'consolidated-payroll-reports',
    title: 'Consolidated Payroll Reports',
    section: 'payroll',
    isNew: true,
    highlighted: true,
    subText: 'Get a consolidated report across payroll runs',
    description: 'Consolidated multi-run payroll totals, taxes, and contractor spend.',
  },
];

export const ALL_STANDARD_REPORTS: StandardReportDef[] = [
  ...CORE_STANDARD_REPORTS,
  ...PAYROLL_STANDARD_REPORTS,
];

export interface ManagementPackageDef {
  id: string;
  title: string;
  audience: string;
  lastModified: string;
  includedReportIds: string[];
  description: string;
}

export const MANAGEMENT_REPORT_PACKAGES: ManagementPackageDef[] = [
  {
    id: 'mgmt-company-overview',
    title: 'Company Overview',
    audience: 'Executive Leadership',
    lastModified: 'Dec 14, 2026',
    includedReportIds: [
      'profit-loss-comparison',
      'balance-sheet-comparison',
      'statement-of-cash-flows',
    ],
    description: 'Board-ready financial package covering P&L, Balance Sheet, and Cash Flows.',
  },
  {
    id: 'mgmt-sales-performance',
    title: 'Sales Performance',
    audience: 'Revenue & A/R Review',
    lastModified: 'Dec 12, 2026',
    includedReportIds: [
      'profit-loss-comparison',
      'recent-transactions',
      'recurring-template-list',
    ],
    description: 'Tracks recurring billing, open receivables, and recent revenue postings.',
  },
  {
    id: 'mgmt-expenses-performance',
    title: 'Expenses Performance',
    audience: 'Operations & Cost Control',
    lastModified: 'Dec 10, 2026',
    includedReportIds: [
      'transaction-detail-by-account',
      'trial-balance',
      'contractor-payments',
    ],
    description: 'Monitors vendor spending, cost of goods sold, and payroll cost drivers.',
  },
];

export const COA_REPORT_GROUP_ORDER = [
  'Bank & Cash',
  'Accounts Receivable & Current Assets',
  'Fixed & Other Assets',
  'Accounts Payable & Liabilities',
  'Equity',
  'Income',
  'Cost of Goods Sold',
  'Expenses',
  'Other Income & Expense',
] as const;

export function getCoaReportGroup(accountType: string): string {
  switch (accountType) {
    case 'Bank':
      return 'Bank & Cash';
    case 'Accounts receivable (A/R)':
    case 'Other Current Assets':
      return 'Accounts Receivable & Current Assets';
    case 'Fixed Assets':
    case 'Other Assets':
      return 'Fixed & Other Assets';
    case 'Accounts payable (A/P)':
    case 'Credit Card':
    case 'Other Current Liabilities':
    case 'Long Term Liabilities':
      return 'Accounts Payable & Liabilities';
    case 'Equity':
      return 'Equity';
    case 'Income':
      return 'Income';
    case 'Cost of Goods Sold':
      return 'Cost of Goods Sold';
    case 'Expenses':
      return 'Expenses';
    case 'Other Income':
    case 'Other Expense':
      return 'Other Income & Expense';
    default:
      return 'Expenses';
  }
}
