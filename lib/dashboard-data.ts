export type CanonicalSectionId =
  | 'dashboard'
  | 'tasks'
  | 'accounting'
  | 'crm'
  | 'pod'
  | 'support'
  | 'marketing'
  | 'fulfillment'
  | 'reports'
  | 'settings';

export type RailSectionId =
  | CanonicalSectionId
  | 'contacts'
  | 'products'
  | 'orders'
  | 'banking'
  | 'invoices'
  | 'storefront';

export interface TopTabItem {
  id: string;
  label: string;
  section: CanonicalSectionId;
  route: string;
  breadcrumb: string;
}

export const TOP_TABS: TopTabItem[] = [
  { id: 'dashboard', label: 'Dashboard', section: 'dashboard', route: '/', breadcrumb: 'Home / Dashboard' },
  { id: 'tasks', label: 'Tasks & Projects', section: 'tasks', route: '/tasks', breadcrumb: 'Tasks & Projects' },
  { id: 'accounting', label: 'Financial Accounting', section: 'accounting', route: '/accounting', breadcrumb: 'Financial Accounting' },
  { id: 'crm', label: 'CRM', section: 'crm', route: '/customers', breadcrumb: 'CRM' },
  { id: 'pod', label: 'POD', section: 'pod', route: '/pod', breadcrumb: 'POD' },
  { id: 'support', label: 'Support', section: 'support', route: '/support', breadcrumb: 'Support' },
  { id: 'marketing', label: 'Marketing', section: 'marketing', route: '/marketing', breadcrumb: 'Marketing' },
  { id: 'fulfillment', label: 'Fulfillment', section: 'fulfillment', route: '/fulfillment', breadcrumb: 'Fulfillment' },
  { id: 'reports', label: 'Reports', section: 'reports', route: '/reports', breadcrumb: 'Reports' },
  { id: 'settings', label: 'Settings', section: 'settings', route: '/settings', breadcrumb: 'Settings' },
];

export interface SidebarLeafItem {
  id: string;
  label: string;
  route?: string;
}

export interface SidebarSubItem {
  id: string;
  label: string;
  badge?: string;
  route?: string;
  children?: SidebarLeafItem[];
}

export interface SidebarGroupItem {
  id: string;
  label: string;
  iconName: string;
  active?: boolean;
  count?: number;
  route?: string;
  groupHeading?: string;
  children?: SidebarSubItem[];
}

const coaItem = (id: string, label: string, accountName: string, coaId: string): SidebarSubItem => ({
  id,
  label,
  route: `/account-report?account=${encodeURIComponent(accountName)}&id=${encodeURIComponent(coaId)}`,
});

export const RAIL_SECTION_MENUS: Record<CanonicalSectionId, SidebarGroupItem[]> = {
  dashboard: [
    { id: 'business-overview', label: 'Dashboard', iconName: 'CalendarDays', active: true, route: '/' },
    { id: 'create-actions-nav', label: 'Create Actions', iconName: 'PlusCircle' },
    { id: 'customize-nav', label: 'Customize Widgets', iconName: 'SlidersHorizontal' },
  ],
  tasks: [
    { id: 'projects', label: 'Projects', iconName: 'FolderKanban', route: '/tasks?view=projects' },
    {
      id: 'all-tasks',
      label: 'All tasks',
      iconName: 'CheckSquare',
      route: '/tasks',
      children: [{ id: 'tasks-kanban', label: 'Kanban', route: '/tasks?view=kanban' }],
    },
  ],
  accounting: [
    {
      id: 'accounting-group',
      label: 'Accounting',
      iconName: 'Landmark',
      route: '/accounting',
      count: 13,
      children: [
        { id: 'bank-accounts-nav', label: 'Bank transactions', route: '/bank-accounts' },
        { id: 'sales-channels', label: 'Sales Channels', route: '/sales-channels' },
        { id: 'receipts-nav', label: 'Receipts', route: '/receipts' },
        { id: 'reconcile', label: 'Reconcile', route: '/reconcile' },
        { id: 'bank-rules', label: 'Rules', route: '/rules' },
        { id: 'chart-of-accounts', label: 'Chart of accounts', route: '/chart-of-accounts' },
        { id: 'create-sales-receipt', label: 'Create sales receipt', route: '/create-sales-receipt' },
        { id: 'add-bank-deposit', label: 'Add bank deposit', route: '/add-bank-deposit' },
        { id: 'recurring-sales-receipt', label: 'Recurring sales receipt', route: '/recurring-sales-receipt' },
        { id: 'upload-multiple-bills', label: 'Upload multiple bills', route: '/upload-bills' },
        { id: 'record-expense', label: 'Record expense', route: '/record-expense' },
        { id: 'create-journal-entry', label: 'Create journal entry', route: '/journal-entry' },
        { id: 'registers', label: 'Registers', route: '/registers' },
      ],
    },
    {
      id: 'expenses-group',
      label: 'Expenses',
      iconName: 'CreditCard',
      route: '/expenses',
      count: 5,
      children: [
        { id: 'expenses-overview', label: 'Overview', route: '/expenses' },
        { id: 'expense-transactions', label: 'Expense transactions', route: '/record-expense' },
        { id: 'vendors', label: 'Vendors', route: '/vendors' },
        { id: 'bills', label: 'Bills', route: '/bills' },
        { id: 'pay-bills', label: 'Bill payments', route: '/pay-bills' },
      ],
    },
    {
      id: 'sales-group',
      label: 'SALES',
      iconName: 'Receipt',
      route: '/sales',
      count: 8,
      children: [
        { id: 'sales-transactions', label: 'Sales transactions', route: '/sales' },
        { id: 'invoices-list', label: 'Invoices', route: '/create-invoice' },
        { id: 'payment-links', label: 'Payment links', route: '/sales?view=payment-links' },
        { id: 'sales-channels-sub', label: 'Sales channels', route: '/sales-channels' },
        { id: 'add-product-service', label: 'Add product or service', route: '/products-services?new=1' },
        { id: 'products-services', label: 'Products & services', route: '/products-services' },
        { id: 'manage-categories', label: 'Manage categories', route: '/products-services?view=categories' },
        { id: 'orders-list', label: 'Orders', route: '/products-services?view=orders' },
      ],
    },
    {
      id: 'business-tax-group',
      label: 'Business Tax',
      iconName: 'FileSpreadsheet',
      route: '/business-tax',
      count: 3,
      children: [
        { id: 'create-tax-return', label: 'Create tax return', route: '/business-tax?view=return' },
        { id: 'tax-summary', label: 'Tax Summary', route: '/business-tax?view=summary' },
        { id: 'yearend-tax-filing', label: 'Yearend Tax filing', route: '/business-tax?view=yearend' },
      ],
    },
  ],
  crm: [
    {
      id: 'customers-group',
      label: 'Customers',
      iconName: 'Users',
      route: '/customers',
      count: 9,
      children: [
        { id: 'create-invoice', label: 'Create invoice', route: '/create-invoice' },
        { id: 'create-estimate', label: 'Create estimate', route: '/create-estimate' },
        { id: 'record-payment', label: 'Record payment', route: '/record-payment' },
        { id: 'create-sales-receipt', label: 'Create sales receipt', route: '/create-sales-receipt' },
        { id: 'add-customer', label: 'Add customer', route: '/customers?new=1' },
        { id: 'create-payment-link', label: 'Create payment link', route: '/sales?view=payment-links' },
        { id: 'recurring-sales-receipt', label: 'Recurring sales receipt', route: '/recurring-sales-receipt' },
        { id: 'create-statement', label: 'Create statement', route: '/create-statement' },
        { id: 'create-recurring-payment', label: 'Create recurring payment', route: '/recurring-payment' },
      ],
    },
    {
      id: 'vendors-group',
      label: 'Vendors',
      iconName: 'Users',
      route: '/vendors',
      count: 10,
      children: [
        { id: 'record-expense', label: 'Record expense', route: '/record-expense' },
        { id: 'create-check', label: 'Create check', route: '/create-check' },
        { id: 'create-bill', label: 'Create bill', route: '/create-bill' },
        { id: 'pay-bills', label: 'Pay bills', route: '/pay-bills' },
        { id: 'add-vendor', label: 'Add vendor', route: '/vendors?new=1' },
        { id: 'print-checks', label: 'Print checks', route: '/create-check?view=print' },
        { id: 'recurring-bill', label: 'Recurring bill', route: '/bills?view=recurring' },
        { id: 'upload-multiple-bills', label: 'Upload multiple bills', route: '/upload-bills' },
        { id: 'schedule-online-payment', label: 'Schedule online payment', route: '/pay-bills' },
        { id: 'create-vendor-credit', label: 'Create vendor credit', route: '/vendor-credit' },
      ],
    },
  ],
  pod: [
    { id: 'pod-designs', label: 'My Designs', iconName: 'PenTool', route: '/pod?view=designs' },
    { id: 'pod-collections', label: 'My Collections', iconName: 'Layers', route: '/pod?view=my-collections' },
    { id: 'pod-templates', label: 'My Templates', iconName: 'FileText', route: '/pod?view=templates' },
    {
      id: 'pod-catalog',
      label: 'Catalog',
      iconName: 'Package',
      count: 5,
      children: [
        { id: 'pod-cat-accessories', label: 'Accessories', route: '/pod?view=catalog&cat=accessories' },
        { id: 'pod-cat-home', label: 'Home goods', route: '/pod?view=catalog&cat=home-goods' },
        { id: 'pod-cat-men', label: 'Men', route: '/pod?view=catalog&cat=men' },
        { id: 'pod-cat-women', label: 'Women', route: '/pod?view=catalog&cat=women' },
        { id: 'pod-cat-children', label: 'Children', route: '/pod?view=catalog&cat=children' },
      ],
    },
    { id: 'pod-all-collections', label: 'Collections', iconName: 'Boxes', route: '/pod?view=collections' },
  ],
  support: [
    { id: 'support-tickets', label: 'Inbox & Tickets', iconName: 'Headphones', route: '/support' },
    { id: 'support-omnichannel', label: 'Omnichannel Inbox', iconName: 'MessageSquareQuote', route: '/support?view=omnichannel' },
  ],
  marketing: [
    {
      id: 'mkt-social',
      label: 'Social Publishing',
      iconName: 'Share2',
      count: 2,
      children: [
        { id: 'mkt-social-create', label: 'Create', route: '/marketing?view=social-create' },
        { id: 'mkt-social-publish', label: 'Publish', route: '/marketing?view=social-publish' },
      ],
    },
    {
      id: 'mkt-website',
      label: 'Website',
      iconName: 'Megaphone',
      count: 3,
      children: [
        { id: 'mkt-web-banners', label: 'Banners', route: '/marketing?view=banners' },
        { id: 'mkt-web-popups', label: 'Popups', route: '/marketing?view=popups' },
        { id: 'mkt-web-promotions', label: 'Promotions', route: '/marketing?view=promotions' },
      ],
    },
  ],
  fulfillment: [
    { id: 'ful-3pl', label: '3PL', iconName: 'Truck', route: '/fulfillment?view=3pl' },
    { id: 'ful-onhand', label: 'On-Hand Stock', iconName: 'Boxes', route: '/fulfillment?view=on-hand' },
    { id: 'ful-batches', label: 'Batches', iconName: 'Layers', route: '/fulfillment?view=batches' },
    { id: 'ful-issues', label: 'Order issues', iconName: 'FileText', route: '/fulfillment?view=issues' },
    { id: 'ful-returns', label: 'Returns & Claims', iconName: 'ArrowDownToLine', route: '/fulfillment?view=returns' },
    { id: 'ful-providers', label: 'Providers', iconName: 'Store', route: '/fulfillment?view=providers' },
    { id: 'ful-stock', label: 'Stock', iconName: 'Package', route: '/fulfillment?view=stock' },
    { id: 'ful-stock-levels', label: 'Stock levels', iconName: 'BarChart2', route: '/fulfillment?view=stock-levels' },
    { id: 'ful-warehouses', label: 'Warehouses', iconName: 'Landmark', route: '/fulfillment?view=warehouses' },
    { id: 'ful-physical', label: 'Physical Orders', iconName: 'Receipt', route: '/fulfillment?view=physical-orders' },
    { id: 'ful-shipments', label: 'Shipments', iconName: 'Truck', route: '/fulfillment?view=shipments' },
    { id: 'ful-po', label: 'Purchase orders', iconName: 'FileSpreadsheet', route: '/fulfillment?view=purchase-orders' },
  ],
  reports: [
    { id: 'rep-standard', label: 'Standard reports', iconName: 'BarChart2', route: '/reports?view=standard' },
    { id: 'rep-custom', label: 'Custom reports', iconName: 'FileText', route: '/reports?view=custom' },
    { id: 'rep-management', label: 'Management reports', iconName: 'FileSpreadsheet', route: '/reports?view=management' },
    {
      id: 'rep-fin-statements',
      label: 'Financial statements',
      iconName: 'BarChart2',
      route: '/reports?section=financial-statements',
      count: 4,
      children: [
        { id: 'rep-bs-comp', label: 'Balance Sheet Comparison', route: '/reports?report=balance-sheet-comparison' },
        { id: 'rep-pnl-comp', label: 'Profit and Loss Comparison', route: '/reports?report=profit-loss-comparison' },
        { id: 'rep-gl', label: 'General Ledger', route: '/reports?report=general-ledger' },
        { id: 'rep-tb', label: 'Trial Balance', route: '/reports?report=trial-balance' },
      ],
    },
    {
      id: 'rep-coa-stmt',
      label: 'Chart of Accounts',
      iconName: 'Layers',
      route: '/reports?section=coa',
      count: 2,
      children: [
        { id: 'rep-coa-bs', label: 'Balance Sheet', route: '/reports?report=balance-sheet-summary' },
        { id: 'rep-coa-pnl', label: 'Profit & Loss', route: '/reports?report=profit-loss-comparison' },
      ],
    },
    {
      id: 'rep-business-overview',
      label: 'Business overview',
      iconName: 'FileSpreadsheet',
      route: '/reports?section=standard',
      count: 15,
      children: [
        { id: 'bo-bs-comp', label: 'Balance Sheet Comparison', route: '/reports?report=balance-sheet-comparison' },
        { id: 'bo-pnl-comp', label: 'Profit and Loss Comparison', route: '/reports?report=profit-loss-comparison' },
        { id: 'bo-bs-sum', label: 'Balance Sheet Summary', route: '/reports?report=balance-sheet-summary' },
        { id: 'bo-recent', label: 'Recent Transactions', route: '/reports?report=recent-transactions' },
        { id: 'bo-cf', label: 'Statement of Cash Flows', route: '/reports?report=statement-of-cash-flows' },
        { id: 'bo-rec', label: 'Reconciliation Reports', route: '/reports?report=reconciliation-reports' },
        { id: 'bo-gl', label: 'General Ledger', route: '/reports?report=general-ledger' },
        { id: 'bo-tb', label: 'Trial Balance', route: '/reports?report=trial-balance' },
        { id: 'bo-gll', label: 'General Ledger List', route: '/reports?report=general-ledger-list' },
        { id: 'bo-tda', label: 'Transaction Detail by Account', route: '/reports?report=transaction-detail-by-account' },
        { id: 'bo-journal', label: 'Journal', route: '/reports?report=journal' },
        { id: 'bo-tld', label: 'Transaction List by Date', route: '/reports?report=transaction-list-by-date' },
        { id: 'bo-class', label: 'Class List', route: '/reports?report=class-list' },
        { id: 'bo-splits', label: 'Transaction List with Splits', route: '/reports?report=transaction-list-with-splits' },
        { id: 'bo-recur', label: 'Recurring Template List', route: '/reports?report=recurring-template-list' },
      ],
    },
    {
      id: 'rep-payroll',
      label: 'Payroll',
      iconName: 'Users',
      route: '/reports?section=payroll',
    },
    {
      id: 'rep-bank-cash',
      label: 'Bank & Cash',
      iconName: 'Landmark',
      route: '/reports?section=coa',
      count: 1,
      children: [coaItem('coa-rep-cash', 'Cash', 'Cash', 'coa-cash')],
    },
    {
      id: 'rep-ar-ca',
      label: 'Accounts Receivable & Current Assets',
      iconName: 'FileText',
      count: 10,
      children: [
        coaItem('coa-rep-ar-1', 'Accounts receivable', 'Accounts receivable', 'coa-ar'),
        coaItem('coa-rep-bad-debt', 'Accounts receivable : Allowance for bad debts', 'Allowance for bad debts', 'coa-bad-debt'),
        coaItem('coa-rep-ar-main', 'Accounts Receivable (A/R)', 'Accounts Receivable (A/R)', 'coa-ar-main'),
        coaItem('coa-rep-inv', 'Inventory', 'Inventory', 'coa-inv'),
        coaItem('coa-rep-inv-asset', 'Inventory Asset', 'Inventory Asset', 'coa-inv-asset'),
        coaItem('coa-rep-loans-sh', 'Loans to shareholders', 'Loans to shareholders', 'coa-loans-sh'),
        coaItem('coa-rep-prepaid', 'Prepaid expenses', 'Prepaid expenses', 'coa-prepaid'),
        coaItem('coa-rep-tax-sec', 'Tax-exempt securities', 'Tax-exempt securities', 'coa-tax-sec'),
        coaItem('coa-rep-uncat-asset', 'Uncategorized Asset', 'Uncategorized Asset', 'coa-uncat-asset'),
        coaItem('coa-rep-undep', 'Undeposited Funds', 'Undeposited Funds', 'coa-undep'),
      ],
    },
    {
      id: 'rep-fixed-assets',
      label: 'Fixed & Other Assets',
      iconName: 'Boxes',
      count: 11,
      children: [
        coaItem('coa-rep-bldg', 'Buildings', 'Buildings', 'coa-buildings'),
        coaItem('coa-rep-bldg-dep', 'Buildings : Accumulated depreciation — buildings', 'Accumulated depreciation - buildings', 'coa-dep-bldg'),
        coaItem('coa-rep-equip', 'Equipment', 'Equipment', 'coa-equip'),
        coaItem('coa-rep-equip-dep', 'Equipment : Accumulated depreciation — equipment', 'Accumulated depreciation - equipment', 'coa-dep-equip'),
        coaItem('coa-rep-furn', 'Furniture & fixtures', 'Furniture & fixtures', 'coa-furn'),
        coaItem('coa-rep-furn-dep', 'Furniture & fixtures : Accumulated depreciation — furniture & fixtures', 'Accumulated depreciation - furniture & fixtures', 'coa-dep-furn'),
        coaItem('coa-rep-land', 'Land', 'Land', 'coa-land'),
        coaItem('coa-rep-veh', 'Vehicles', 'Vehicles', 'coa-veh'),
        coaItem('coa-rep-veh-dep', 'Vehicles : Accumulated depreciation — vehicles', 'Accumulated depreciation - vehicles', 'coa-dep-veh'),
        coaItem('coa-rep-intang', 'Other intangible assets', 'Other intangible assets', 'coa-intang'),
        coaItem('coa-rep-amort', 'Other intangible assets : Accumulated amortization', 'Accumulated amortization', 'coa-accum-amort'),
      ],
    },
    {
      id: 'rep-ap-liab',
      label: 'Accounts Payable & Liabilities',
      iconName: 'Receipt',
      count: 8,
      children: [
        coaItem('coa-rep-ap', 'Accounts payable', 'Accounts payable', 'coa-ap'),
        coaItem('coa-rep-cust-prep', 'Customer prepayments', 'Customer prepayments', 'coa-cust-prep'),
        coaItem('coa-rep-loc', 'Lines of credit', 'Lines of credit', 'coa-loc'),
        coaItem('coa-rep-pr-liab', 'Payroll liabilities', 'Payroll liabilities', 'coa-pr-liab'),
        coaItem('coa-rep-sales-tax', 'Sales tax payable', 'Sales tax payable', 'coa-sales-tax'),
        coaItem('coa-rep-st-loans', 'Short-term business loans', 'Short-term business loans', 'coa-st-loans'),
        coaItem('coa-rep-loans-from-sh', 'Loans from shareholders', 'Loans from shareholders', 'coa-loans-from-sh'),
        coaItem('coa-rep-lt-loans', 'Long-term business loans', 'Long-term business loans', 'coa-lt-loans'),
      ],
    },
    {
      id: 'rep-equity',
      label: 'Equity',
      iconName: 'Scale',
      count: 8,
      children: [
        coaItem('coa-rep-accum-adj', 'Accumulated adjustments', 'Accumulated adjustments', 'coa-accum-adj'),
        coaItem('coa-rep-paid-in', 'Additional paid-in capital', 'Additional paid in capital', 'coa-paid-in'),
        coaItem('coa-rep-common', 'Common stock', 'Common stock', 'coa-common-stock'),
        coaItem('coa-rep-open-eq', 'Opening balance equity', 'Opening balance equity', 'coa-open-eq'),
        coaItem('coa-rep-ret-earn', 'Retained Earnings', 'Retained Earnings', 'coa-ret-earn'),
        coaItem('coa-rep-sh-contrib', 'Shareholder contributions', 'Shareholder contributions', 'coa-sh-contrib'),
        coaItem('coa-rep-sh-dist', 'Shareholder distributions', 'Shareholder distributions', 'coa-sh-dist'),
        coaItem('coa-rep-treasury', 'Treasury stock', 'Treasury stock', 'coa-treasury'),
      ],
    },
    {
      id: 'rep-income',
      label: 'Income',
      iconName: 'TrendingUp',
      count: 10,
      children: [
        coaItem('coa-rep-billable', 'Billable Expense Income', 'Billable Expense Income', 'coa-billable-inc'),
        coaItem('coa-rep-consult', 'Consulting revenue', 'Consulting revenue', 'coa-consult-rev'),
        coaItem('coa-rep-consult-ref', 'Consulting revenue : Refunds & discounts to customers', 'Refunds & discounts to customers', 'coa-consult-ref'),
        coaItem('coa-rep-proj', 'Project revenue', 'Project revenue', 'coa-project-rev'),
        coaItem('coa-rep-proj-ref', 'Project revenue : Refunds & discounts to customers', 'Refunds & discounts to customers', 'coa-project-ref'),
        coaItem('coa-rep-ret', 'Retainer revenue', 'Retainer revenue', 'coa-retainer-rev'),
        coaItem('coa-rep-ret-ref', 'Retainer revenue : Refunds & discounts to customers', 'Refunds & discounts to customers', 'coa-retainer-ref'),
        coaItem('coa-rep-sales-prod', 'Sales of Product Income', 'Sales of Product Income', 'coa-sales-prod'),
        coaItem('coa-rep-services', 'Services', 'Services', 'coa-services'),
        coaItem('coa-rep-uncat-inc', 'Uncategorized Income', 'Uncategorized Income', 'coa-uncat-inc'),
      ],
    },
    {
      id: 'rep-cogs',
      label: 'Cost of Goods Sold',
      iconName: 'Package',
      count: 6,
      children: [
        coaItem('coa-rep-reimb', 'Client reimbursable costs', 'Client reimbursable costs', 'coa-client-reimb'),
        coaItem('coa-rep-contract-cos', 'Contract labor — cost of sales', 'Contract labor – cost of sales', 'coa-contract-cos'),
        coaItem('coa-rep-cogs', 'Cost of Goods Sold', 'Cost of Goods Sold', 'coa-cogs'),
        coaItem('coa-rep-direct-labor', 'Direct consulting labor', 'Direct consulting labor', 'coa-direct-labor'),
        coaItem('coa-rep-other-direct', 'Other direct project costs', 'Other direct project costs', 'coa-other-direct'),
        coaItem('coa-rep-research', 'Research and data costs', 'Research and data costs', 'coa-research-data'),
      ],
    },
    {
      id: 'rep-expenses',
      label: 'Expenses',
      iconName: 'CreditCard',
      count: 34,
      children: [
        coaItem('coa-rep-adv', 'Advertising & marketing', 'Advertising & marketing', 'coa-adv-mkt'),
        coaItem('coa-rep-amort-exp', 'Amortization expense', 'Amortization expense', 'coa-amort-exp'),
        coaItem('coa-rep-bad-exp', 'Bad debt expense', 'Bad debt expense', 'coa-bad-debt-exp'),
        coaItem('coa-rep-rent', 'Building & land rent', 'Building & land rent', 'coa-rent'),
        coaItem('coa-rep-comm', 'Commissions & fees', 'Commissions & fees', 'coa-commissions'),
        coaItem('coa-rep-clabor', 'Contract labor', 'Contract labor', 'coa-contract-labor'),
        coaItem('coa-rep-char', 'Contributions to charities', 'Contributions to charities', 'coa-charities'),
        coaItem('coa-rep-dep-exp', 'Depreciation expense', 'Depreciation expense', 'coa-depreciation-exp'),
        coaItem('coa-rep-emp-ben', 'Employee benefits', 'Employee benefits', 'coa-emp-benefits'),
        coaItem('coa-rep-ent', 'Entertainment', 'Entertainment', 'coa-entertainment'),
        coaItem('coa-rep-eq-rent', 'Equipment rental', 'Equipment rental', 'coa-equip-rental'),
        coaItem('coa-rep-ins', 'Insurance', 'Insurance', 'coa-insurance'),
        coaItem('coa-rep-legal', 'Legal & professional services', 'Legal & professional services', 'coa-legal-prof'),
        coaItem('coa-rep-meals', 'Meals', 'Meals', 'coa-meals'),
        coaItem('coa-rep-meals-trv', 'Meals : Client & travel meals (50% deductible)', 'Client & travel meals (50% deductible)', 'coa-meals-travel'),
        coaItem('coa-rep-meals-off', 'Meals : Office & convenience meals (nondeductible)', 'Office & convenience meals (non-deductible)', 'coa-meals-office'),
        coaItem('coa-rep-meals-pro', 'Meals : Promotional & social meals (100% deductible)', 'Promotional & social meals (100% deductible)', 'coa-meals-promo'),
        coaItem('coa-rep-merch', 'Merchant account fees', 'Merchant account fees', 'coa-merchant-fees'),
        coaItem('coa-rep-office', 'Office expenses', 'Office expenses', 'coa-office'),
        coaItem('coa-rep-other-op', 'Other operating expenses', 'Other operating expenses', 'coa-other-op'),
        coaItem('coa-rep-other-ded', 'Other operating expenses : Deductible', 'Deductible', 'coa-other-op-ded'),
        coaItem('coa-rep-other-nd', 'Other operating expenses : Nondeductible', 'Non-deductible', 'coa-other-op-nonded'),
        coaItem('coa-rep-pr-exp', 'Payroll expenses', 'Payroll expenses', 'coa-payroll-exp'),
        coaItem('coa-rep-pr-off', "Payroll expenses : Officers' salaries", "Officers' salaries", 'coa-payroll-officers'),
        coaItem('coa-rep-pr-tax', 'Payroll expenses : Taxes', 'Taxes', 'coa-payroll-taxes'),
        coaItem('coa-rep-pr-wage', 'Payroll expenses : Wages', 'Wages', 'coa-payroll-wages'),
        coaItem('coa-rep-repairs', 'Repairs & maintenance', 'Repairs & maintenance', 'coa-repairs'),
        coaItem('coa-rep-supp', 'Supplies', 'Supplies', 'coa-supplies'),
        coaItem('coa-rep-tax-lic', 'Taxes & licenses (nonpayroll)', 'Taxes & licenses (non-payroll)', 'coa-taxes-licenses'),
        coaItem('coa-rep-travel', 'Travel', 'Travel', 'coa-travel'),
        coaItem('coa-rep-unapp', 'Unapplied Cash Bill Payment Expense', 'Unapplied Cash Bill Payment Expense', 'coa-unapplied-bill'),
        coaItem('coa-rep-uncat-exp', 'Uncategorized Expense', 'Uncategorized Expense', 'coa-uncat-exp'),
        coaItem('coa-rep-util', 'Utilities', 'Utilities', 'coa-utilities'),
        coaItem('coa-rep-veh-exp', 'Vehicle expenses', 'Vehicle expenses', 'coa-vehicle-exp'),
      ],
    },
    {
      id: 'rep-other-inc-exp',
      label: 'Other Income & Expense',
      iconName: 'FileText',
      count: 4,
      children: [
        coaItem('coa-rep-gain', 'Gain (loss) on sales of assets', 'Gain (loss) on sales of assets', 'coa-gain-loss-assets'),
        coaItem('coa-rep-int-inc', 'Interest income', 'Interest income', 'coa-int-inc'),
        coaItem('coa-rep-int-exp', 'Interest expense', 'Interest expense', 'coa-int-exp'),
        coaItem('coa-rep-disc', 'Reconciliation Discrepancies', 'Reconciliation Discrepancies', 'coa-reconcile-disc'),
      ],
    },
    {
      id: 'rep-contacts',
      label: 'Contacts reports',
      iconName: 'Users',
      count: 4,
      children: [
        { id: 'rep-cust', label: 'Customers report', route: '/reports?report=recent-transactions' },
        { id: 'rep-vend', label: 'Vendors report', route: '/reports?report=contractor-payments' },
        { id: 'rep-supp', label: 'Suppliers report', route: '/reports?report=contractor-payments' },
        { id: 'rep-leads', label: 'Leads & pipeline report', route: '/reports?report=class-list' },
      ],
    },
    {
      id: 'rep-catalog',
      label: 'Catalog reports',
      iconName: 'ShoppingBag',
      count: 3,
      children: [
        { id: 'rep-skus', label: 'Products & SKUs report', route: '/reports?report=general-ledger-list' },
        { id: 'rep-chan', label: 'Channel performance report', route: '/reports?report=profit-loss-comparison' },
        { id: 'rep-des', label: 'Designs & collections report', route: '/reports?report=class-list' },
      ],
    },
    {
      id: 'rep-support',
      label: 'Support reports',
      iconName: 'Headphones',
      count: 2,
      children: [
        { id: 'rep-tickets', label: 'Tickets report', route: '/reports?report=recent-transactions' },
        { id: 'rep-sla', label: 'SLA report', route: '/reports?report=employee-directory' },
      ],
    },
  ],
  settings: [
    {
      id: 'set-login',
      label: 'Login Methods',
      iconName: 'Lock',
      route: '/settings?section=login-methods',
      count: 8,
      children: [
        { id: 'set-sign-in', label: 'Sign in info', route: '/settings?section=login-methods' },
        { id: 'set-user-id', label: 'User ID', route: '/settings?section=login-methods' },
        { id: 'set-email', label: 'Email address', route: '/settings?section=login-methods' },
        { id: 'set-password', label: 'Password', route: '/settings?section=login-methods' },
        { id: 'set-phone', label: 'Phone', route: '/settings?section=login-methods' },
        { id: 'set-auth', label: 'Authenticator', route: '/settings?section=login-methods' },
        { id: 'set-2fa', label: '2-step verification', route: '/settings?section=login-methods' },
        { id: 'set-passkeys', label: 'Passkeys', route: '/settings?section=login-methods' },
      ],
    },
    {
      id: 'set-profile',
      label: 'Profile',
      iconName: 'Users',
      route: '/settings?section=profile',
      count: 4,
      children: [
        { id: 'set-prof-name', label: 'Name', route: '/settings?section=profile' },
        { id: 'set-prof-dob', label: 'Date of birth', route: '/settings?section=profile' },
        { id: 'set-prof-occ', label: 'Occupation', route: '/settings?section=profile' },
        { id: 'set-prof-addr', label: 'Address', route: '/settings?section=profile' },
      ],
    },
    {
      id: 'set-business',
      label: 'Business info',
      iconName: 'Landmark',
      route: '/settings?section=business-info',
      count: 3,
      children: [
        { id: 'set-biz-name', label: 'Business name', route: '/settings?section=business-info' },
        { id: 'set-biz-email', label: 'Business email', route: '/settings?section=business-info' },
        { id: 'set-biz-addr', label: 'Business address', route: '/settings?section=business-info' },
      ],
    },
    {
      id: 'set-roles',
      label: 'Roles & access',
      iconName: 'Shield',
      route: '/settings?section=roles-access',
      count: 3,
      children: [
        { id: 'set-roles-list', label: 'Roles: Members / Team / Employees / Contractors', route: '/settings?section=roles-access' },
        { id: 'add-employee', label: 'Add employee', route: '/employees?new=1' },
        {
          id: 'set-access-matrix',
          label: 'Access matrix',
          route: '/settings?section=roles-access',
          children: [
            { id: 'am-sales', label: 'Sales', route: '/settings?section=roles-access&mod=Sales' },
            { id: 'am-expenses', label: 'Expenses', route: '/settings?section=roles-access&mod=Expenses' },
            { id: 'am-inventory', label: 'Inventory', route: '/settings?section=roles-access&mod=Inventory' },
            { id: 'am-lists', label: 'Lists', route: '/settings?section=roles-access&mod=Lists' },
            { id: 'am-bookkeeping', label: 'Bookkeeping', route: '/settings?section=roles-access&mod=Bookkeeping' },
            { id: 'am-budgets', label: 'Budgets', route: '/settings?section=roles-access&mod=Budgets' },
            { id: 'am-reports', label: 'Reports', route: '/settings?section=roles-access&mod=Reports' },
            { id: 'am-account-mgmt', label: 'Account management', route: '/settings?section=roles-access&mod=Account%20management' },
            { id: 'am-social', label: 'Social', route: '/settings?section=roles-access&mod=Social' },
            { id: 'am-support', label: 'Support', route: '/settings?section=roles-access&mod=Support' },
            { id: 'am-security', label: 'Security', route: '/settings?section=roles-access&mod=Security' },
            { id: 'am-privacy', label: 'Data & privacy', route: '/settings?section=roles-access&mod=Data%20%26%20privacy' },
            { id: 'am-audit', label: 'Audit log', route: '/settings?section=roles-access&mod=Audit%20log' },
          ],
        },
      ],
    },
    {
      id: 'set-finance',
      label: 'Finance',
      iconName: 'CreditCard',
      route: '/settings?section=finance',
      count: 5,
      children: [
        { id: 'set-fin-reg', label: 'Register custom table columns', route: '/settings?section=finance' },
        { id: 'set-fin-exp', label: 'Expenses custom table columns', route: '/settings?section=finance' },
        { id: 'set-fin-sales', label: 'Sales custom table columns', route: '/settings?section=finance' },
        { id: 'set-fin-tax', label: 'Business tax custom table columns', route: '/settings?section=finance' },
        { id: 'set-fin-bank', label: 'Bank Connections', route: '/bank-accounts?view=connect' },
      ],
    },
    {
      id: 'set-crm',
      label: 'CRM settings',
      iconName: 'Users',
      route: '/settings?section=crm-settings',
      count: 3,
      children: [
        { id: 'set-crm-cols', label: 'Contacts custom table columns', route: '/settings?section=crm-settings' },
        { id: 'set-crm-sell', label: 'Selling settings', route: '/settings?section=crm-settings' },
        { id: 'set-crm-tags', label: 'Tags', route: '/settings?section=crm-settings' },
      ],
    },
    {
      id: 'set-products',
      label: 'Products & Services',
      iconName: 'Package',
      route: '/settings?section=products-services',
      count: 8,
      children: [
        { id: 'set-prod-cols', label: 'Products & services custom table columns', route: '/settings?section=products-services' },
        { id: 'set-ord-cols', label: 'Orders custom table columns', route: '/settings?section=products-services' },
        { id: 'set-bundles', label: 'Group Bundles & collections', route: '/settings?section=products-services' },
        { id: 'set-pgroups', label: 'Product groups', route: '/settings?section=products-services' },
        { id: 'set-pattrs', label: 'Product attributes', route: '/settings?section=products-services' },
        { id: 'set-uom', label: 'Units of measure', route: '/settings?section=products-services' },
        { id: 'set-stock', label: 'Stock settings', route: '/settings?section=products-services' },
        { id: 'set-channels', label: 'Sales Channels', route: '/sales-channels' },
      ],
    },
    {
      id: 'set-fulfillment',
      label: 'Fulfillment',
      iconName: 'Truck',
      route: '/settings?section=fulfillment',
      count: 7,
      children: [
        { id: 'set-wh', label: 'Warehouses', route: '/settings?section=fulfillment' },
        { id: 'set-rc', label: 'Returns & Claims rules', route: '/settings?section=fulfillment' },
        { id: 'set-prov', label: 'Providers', route: '/settings?section=fulfillment' },
        { id: 'set-buy', label: 'Buying settings', route: '/settings?section=fulfillment' },
        { id: 'set-sg', label: 'Supplier groups', route: '/settings?section=fulfillment' },
        { id: 'set-sc', label: 'Shipping carriers', route: '/settings?section=fulfillment' },
        { id: 'set-sr', label: 'Shipping rules', route: '/settings?section=fulfillment' },
      ],
    },
    {
      id: 'set-design',
      label: 'Design Studio',
      iconName: 'PenTool',
      route: '/settings?section=design-studio',
      count: 1,
      children: [{ id: 'set-ai-gen', label: 'AI Generation rules', route: '/settings?section=design-studio' }],
    },
    {
      id: 'set-shop',
      label: 'Shop',
      iconName: 'Store',
      route: '/settings?section=shop',
      count: 12,
      children: [
        { id: 'set-shop-matrix', label: 'Supplier Matrix', route: '/settings?section=shop' },
        { id: 'set-shop-markup', label: 'Suggested markup', route: '/settings?section=shop' },
        { id: 'set-shop-cat', label: 'Category Builder', route: '/settings?section=shop' },
        { id: 'set-shop-gw', label: 'Payment Gateway', route: '/settings?section=shop' },
        { id: 'set-shop-ship', label: 'Ship From Address', route: '/settings?section=shop' },
        { id: 'set-shop-margin', label: 'Default profit margin', route: '/settings?section=shop' },
        { id: 'set-shop-ret', label: 'Return Policy', route: '/settings?section=shop' },
        {
          id: 'set-shop-ordsub',
          label: 'Order Submission',
          route: '/settings?section=shop',
          children: [
            { id: 'ordsub-manual', label: 'Manual', route: '/settings?section=shop&tab=order-submission' },
            { id: 'ordsub-1hr', label: 'Automatically (1hr)', route: '/settings?section=shop&tab=order-submission' },
            { id: 'ordsub-24hr', label: 'Automatically (24hr)', route: '/settings?section=shop&tab=order-submission' },
            { id: 'ordsub-time', label: 'Automatically — Set time', route: '/settings?section=shop&tab=order-submission' },
          ],
        },
        {
          id: 'set-shop-pers',
          label: 'Personalized orders',
          route: '/settings?section=shop',
          children: [
            { id: 'pers-manual', label: 'Manual', route: '/settings?section=shop&tab=personalized' },
            { id: 'pers-1hr', label: 'Automatically (1hr)', route: '/settings?section=shop&tab=personalized' },
            { id: 'pers-24hr', label: 'Automatically (24hr)', route: '/settings?section=shop&tab=personalized' },
            { id: 'pers-time', label: 'Automatically — Set time', route: '/settings?section=shop&tab=personalized' },
          ],
        },
        { id: 'set-shop-inserts', label: 'Package Inserts', route: '/settings?section=shop' },
        { id: 'set-shop-gifts', label: 'Gift Messages', route: '/settings?section=shop' },
        { id: 'set-shop-brand', label: 'Branding', route: '/settings?section=shop' },
      ],
    },
    { id: 'set-time-entry', label: 'Add time entry', iconName: 'CalendarCheck', route: '/settings?section=add-time-entry' },
    {
      id: 'set-marketing',
      label: 'Marketing',
      iconName: 'Megaphone',
      route: '/settings?section=marketing',
      count: 1,
      children: [
        {
          id: 'set-mkt-social',
          label: 'Social',
          route: '/settings?section=marketing',
          children: [
            { id: 'set-soc-app', label: 'Appearance', route: '/settings?section=marketing' },
            { id: 'set-soc-tz', label: 'Time zone', route: '/settings?section=marketing' },
            { id: 'set-soc-tf', label: 'Time Format', route: '/settings?section=marketing' },
            { id: 'set-soc-ch', label: 'Channels', route: '/settings?section=marketing' },
            { id: 'set-soc-chg', label: 'Channel Groups', route: '/settings?section=marketing' },
          ],
        },
      ],
    },
    {
      id: 'set-support',
      label: 'Support',
      iconName: 'Headphones',
      route: '/settings?section=support',
      count: 5,
      children: [
        { id: 'set-sup-q', label: 'Queues', route: '/settings?section=support' },
        { id: 'set-sup-auto', label: 'Automations', route: '/settings?section=support' },
        {
          id: 'set-sup-tix',
          label: 'Tickets',
          route: '/settings?section=support',
          children: [
            { id: 'set-tix-pri', label: 'Default priority', route: '/settings?section=support' },
            { id: 'set-tix-type', label: 'Default ticket type', route: '/settings?section=support' },
            { id: 'set-tix-email', label: 'Email customer when ticket opens', route: '/settings?section=support' },
            { id: 'set-tix-ch', label: 'Ticket channels', route: '/settings?section=support' },
            { id: 'set-tix-assign', label: 'AutoAssign', route: '/settings?section=support' },
          ],
        },
        {
          id: 'set-sup-sla',
          label: 'Service levels',
          route: '/settings?section=support',
          children: [
            { id: 'set-sla-track', label: 'Track service levels', route: '/settings?section=support' },
            { id: 'set-sla-reset', label: 'Allow resetting a service level', route: '/settings?section=support' },
            { id: 'set-sla-rules', label: 'SLA rules', route: '/settings?section=support' },
            { id: 'set-sla-autoclose', label: 'Autoclose', route: '/settings?section=support' },
          ],
        },
        {
          id: 'set-sup-hc',
          label: 'Help center',
          route: '/settings?section=support',
          children: [
            { id: 'set-hc-pub', label: 'Help center is public', route: '/settings?section=support' },
            { id: 'set-hc-greet', label: 'Help center greeting', route: '/settings?section=support' },
            { id: 'set-hc-sub', label: 'Greeting subtitle', route: '/settings?section=support' },
          ],
        },
      ],
    },
    {
      id: 'set-notifications',
      label: 'Notifications',
      iconName: 'Bell',
      route: '/settings?section=notifications',
      count: 5,
      children: [
        { id: 'set-notif-team', label: 'Team Activity', route: '/settings?section=notifications' },
        { id: 'set-notif-orders', label: 'Orders & Products', route: '/settings?section=notifications' },
        { id: 'set-notif-sec', label: 'Account Security', route: '/settings?section=notifications' },
        { id: 'set-notif-soc', label: 'Social', route: '/settings?section=notifications' },
        { id: 'set-notif-sup', label: 'Support', route: '/settings?section=notifications' },
      ],
    },
    { id: 'set-connectors', label: 'Connectors', iconName: 'Link2', route: '/settings?section=connectors' },
    {
      id: 'set-developers',
      label: 'Developers',
      iconName: 'Code2',
      route: '/settings?section=developers',
      count: 7,
      children: [
        { id: 'set-dev-tools', label: 'Developer tools', route: '/settings?section=developers' },
        { id: 'set-dev-db', label: 'DB console', route: '/settings?section=developers' },
        { id: 'set-dev-tokens', label: 'API tokens', route: '/settings?section=developers' },
        { id: 'set-dev-hooks', label: 'Webhooks', route: '/settings?section=developers' },
        { id: 'set-dev-client', label: 'Client scripts', route: '/settings?section=developers' },
        { id: 'set-dev-server', label: 'Server scripts', route: '/settings?section=developers' },
        { id: 'set-dev-ide', label: 'Theia IDE', route: '/settings?section=developers' },
      ],
    },
  ],
};

export function normalizeRailSection(sec: RailSectionId): CanonicalSectionId {
  switch (sec) {
    case 'contacts':
      return 'crm';
    case 'products':
    case 'banking':
    case 'invoices':
      return 'accounting';
    case 'orders':
      return 'fulfillment';
    case 'storefront':
      return 'pod';
    default:
      return sec;
  }
}

export interface WidgetDefinition {
  id: string;
  label: string;
  category: 'operational' | 'widget';
  defaultEnabled: boolean;
}

export const WIDGET_CATALOG: WidgetDefinition[] = [
  { id: 'appCarousel', label: 'App carousel', category: 'operational', defaultEnabled: true },
  { id: 'createActions', label: 'Create actions', category: 'operational', defaultEnabled: true },
  { id: 'accountsPayable', label: 'Accounts payable', category: 'widget', defaultEnabled: false },
  { id: 'accountsReceivable', label: 'Accounts receivable', category: 'widget', defaultEnabled: false },
  { id: 'bankAccounts', label: 'Bank accounts', category: 'widget', defaultEnabled: true },
  { id: 'billsFunnel', label: 'Bills funnel', category: 'widget', defaultEnabled: false },
  { id: 'cashFlow', label: 'Cash flow', category: 'widget', defaultEnabled: true },
  { id: 'customersFunnel', label: 'Customers Funnel', category: 'widget', defaultEnabled: false },
  { id: 'deposits', label: 'Deposits', category: 'widget', defaultEnabled: false },
  { id: 'expenses', label: 'Expenses', category: 'widget', defaultEnabled: true },
  { id: 'invoices', label: 'Invoices', category: 'widget', defaultEnabled: false },
  { id: 'mileage', label: 'Mileage', category: 'widget', defaultEnabled: false },
  { id: 'myIntegrations', label: 'My integrations', category: 'widget', defaultEnabled: false },
  { id: 'openEstimates', label: 'Open Estimates', category: 'widget', defaultEnabled: false },
  { id: 'overdueInvoices', label: 'Overdue Invoices', category: 'widget', defaultEnabled: false },
  { id: 'profitLoss', label: 'Profit & loss', category: 'widget', defaultEnabled: true },
  { id: 'reviewsTestimonials', label: 'Reviews & Testimonials', category: 'widget', defaultEnabled: false },
  { id: 'sales', label: 'Sales', category: 'widget', defaultEnabled: false },
  { id: 'salesFunnel', label: 'Sales & Get Paid funnel', category: 'widget', defaultEnabled: true },
  { id: 'spendOverTime', label: 'Spend over time', category: 'widget', defaultEnabled: false },
  { id: 'taxableProfit', label: 'Taxable profit', category: 'widget', defaultEnabled: false },
];

export interface ActionCatalogItem {
  id: string;
  label: string;
  group: 'Customers' | 'Vendors' | 'Team' | 'Other' | 'Business Tax' | 'Inventory';
  defaultFavorite?: boolean;
}

export const ACTION_CATALOG: ActionCatalogItem[] = [
  { id: 'get-paid-online', label: 'Get paid online', group: 'Customers', defaultFavorite: true },
  { id: 'create-invoice', label: 'Create invoice', group: 'Customers', defaultFavorite: true },
  { id: 'create-estimate', label: 'Create estimate', group: 'Customers' },
  { id: 'record-payment', label: 'Record payment', group: 'Customers', defaultFavorite: true },
  { id: 'create-sales-receipt', label: 'Create sales receipt', group: 'Customers', defaultFavorite: true },
  { id: 'add-customer', label: 'Add customer', group: 'Customers' },
  { id: 'create-payment-link', label: 'Create payment link', group: 'Customers' },
  { id: 'recurring-sales-receipt', label: 'Recurring sales receipt', group: 'Customers' },
  { id: 'create-statement', label: 'Create statement', group: 'Customers' },
  { id: 'create-recurring-payment', label: 'Create recurring payment', group: 'Customers' },
  { id: 'record-expense', label: 'Record expense', group: 'Vendors', defaultFavorite: true },
  { id: 'create-check', label: 'Create check', group: 'Vendors' },
  { id: 'create-bill', label: 'Create bill', group: 'Vendors' },
  { id: 'pay-bills', label: 'Pay bills', group: 'Vendors' },
  { id: 'add-vendor', label: 'Add vendor', group: 'Vendors' },
  { id: 'print-checks', label: 'Print checks', group: 'Vendors' },
  { id: 'recurring-bill', label: 'Recurring bill', group: 'Vendors' },
  { id: 'upload-multiple-bills', label: 'Upload multiple bills', group: 'Vendors' },
  { id: 'schedule-online-payment', label: 'Schedule online payment', group: 'Vendors' },
  { id: 'create-vendor-credit', label: 'Create vendor credit', group: 'Vendors' },
  { id: 'add-employee', label: 'Add employee', group: 'Team' },
  { id: 'add-time-entry', label: 'Add time entry', group: 'Team' },
  { id: 'add-bank-deposit', label: 'Add bank deposit', group: 'Other', defaultFavorite: true },
  { id: 'add-product-service', label: 'Add product or service', group: 'Other' },
  { id: 'create-journal-entry', label: 'Create journal entry', group: 'Other' },
  { id: 'create-tax-return', label: 'Create tax return', group: 'Business Tax' },
  { id: 'bookkeeper-tax-review', label: 'Bookkeeper tax review', group: 'Business Tax' },
  { id: 'download-tax-summary', label: 'Download tax summary', group: 'Business Tax' },
  { id: 'add-inventory-item', label: 'Add inventory item', group: 'Inventory' },
];

export const ACTION_GROUPS: ActionCatalogItem['group'][] = [
  'Customers',
  'Vendors',
  'Team',
  'Other',
  'Business Tax',
  'Inventory',
];

export interface AppShortcutItem {
  id: string;
  name: string;
  subtitle: string;
  metric: string;
}

export const APP_CAROUSEL_ITEMS: AppShortcutItem[] = [
  { id: 'invoicing', name: 'Invoicing', subtitle: 'Send & track receivables', metric: '$5.00 open' },
  { id: 'expenses', name: 'Expense Ledger', subtitle: 'Categorized spending', metric: '$10.00 / 30d' },
  { id: 'banking', name: 'Bank Feeds', subtitle: 'Cash & register sync', metric: '1 connected' },
  { id: 'crm', name: 'Contacts & CRM', subtitle: 'Customer relationships', metric: '66 customers' },
];

export interface CashFlowPoint {
  label: string;
  balance: number;
}

export const CASH_FLOW_SERIES: Record<string, CashFlowPoint[]> = {
  "6 Jul-20 Dec '26": [
    { label: "6-12 Jul '26", balance: 0 },
    { label: '27 Jul-2 Aug', balance: 0 },
    { label: '17-23 Aug', balance: 0 },
    { label: '7-13 Sep', balance: 0 },
    { label: '28 Sep-4 Oct', balance: 0 },
    { label: '19-25 Oct', balance: -10 },
    { label: '9-15 Nov', balance: 18 },
    { label: '30 Nov-6 Dec', balance: -10 },
  ],
  'Last 90 days': [
    { label: 'Sep W3', balance: 0 },
    { label: 'Oct W1', balance: 0 },
    { label: 'Oct W3', balance: -10 },
    { label: 'Nov W1', balance: 12 },
    { label: 'Nov W3', balance: 5 },
    { label: 'Dec W1', balance: -10 },
  ],
  'Year to date': [
    { label: 'Q1', balance: 120 },
    { label: 'Q2', balance: 85 },
    { label: 'Q3', balance: 40 },
    { label: 'Oct', balance: -10 },
    { label: 'Nov', balance: 18 },
    { label: 'Dec', balance: -10 },
  ],
};

export interface RegisterEntry {
  id: string;
  date: string;
  description: string;
  category: string;
  amount: number;
}

export const INITIAL_REGISTER_ENTRIES: RegisterEntry[] = [
  {
    id: 'reg-1',
    date: '2026-10-18',
    description: 'Packaging & Fulfillment Supplies',
    category: 'Cost of goods sold',
    amount: -10.0,
  },
  {
    id: 'reg-2',
    date: '2026-12-10',
    description: 'Customer Payment Request (#PR-1042)',
    category: 'Pending receivable',
    amount: 5.0,
  },
];

export const ACTION_ROUTES: Record<string, string> = {
  'business-overview': '/',
  'projects': '/tasks?view=projects',
  'all-tasks': '/tasks',
  'tasks-kanban': '/tasks?view=kanban',
  'create-invoice': '/create-invoice',
  'invoices-list': '/create-invoice',
  'record-payment': '/record-payment',
  'create-estimate': '/create-estimate',
  estimates: '/create-estimate',
  'create-sales-receipt': '/create-sales-receipt',
  'recurring-sales-receipt': '/recurring-sales-receipt',
  'create-recurring-payment': '/recurring-payment',
  'recurring-payment': '/recurring-payment',
  'create-statement': '/create-statement',
  'add-bank-deposit': '/add-bank-deposit',
  'deposits-nav': '/add-bank-deposit',
  'record-expense': '/record-expense',
  'expense-transactions': '/record-expense',
  'expenses-list': '/record-expense',
  'expenses-overview': '/expenses',
  bills: '/bills',
  'bills-list': '/bills',
  'create-bill': '/create-bill',
  'recurring-bill': '/bills?view=recurring',
  'upload-multiple-bills': '/upload-bills',
  'create-vendor-credit': '/vendor-credit',
  'vendor-credit': '/vendor-credit',
  'pay-bills': '/pay-bills',
  'schedule-online-payment': '/pay-bills',
  'create-check': '/create-check',
  'print-checks': '/create-check?view=print',
  vendors: '/vendors',
  'vendors-group': '/vendors',
  'vendors-hub': '/vendors',
  'add-vendor': '/vendors?new=1',
  'customers-hub': '/customers',
  'customers-group': '/customers',
  'contacts-root': '/customers',
  'all-customers': '/customers',
  'open-leads': '/customers',
  segments: '/customers',
  'add-customer': '/customers?new=1',
  'open-tasks': '/customers/sample-customer?tab=tasks',
  'add-employee': '/employees?new=1',
  employees: '/employees',
  'employees-hub': '/employees',
  'add-product-service': '/products-services?new=1',
  'add-inventory-item': '/products-services?new=1&type=inventory',
  'products-services': '/products-services',
  catalog: '/products-services',
  inventory: '/products-services?view=adjust',
  'manage-categories': '/products-services?view=categories',
  'orders-list': '/products-services?view=orders',
  'create-journal-entry': '/journal-entry',
  'journal-entry': '/journal-entry',
  accounting: '/accounting',
  'accounting-overview': '/accounting',
  'bank-accounts-nav': '/bank-accounts',
  'connect-bank-accounts': '/bank-accounts?view=connect',
  'bank-transactions': '/bank-accounts',
  'sales-channels': '/sales-channels',
  'sales-channels-sub': '/sales-channels',
  'sales-transactions': '/sales',
  'payment-links': '/sales?view=payment-links',
  'create-payment-link': '/sales?view=payment-links',
  'create-tax-return': '/business-tax?view=return',
  'tax-summary': '/business-tax?view=summary',
  'download-tax-summary': '/business-tax?view=summary',
  'yearend-tax-filing': '/business-tax?view=yearend',
  'bookkeeper-tax-review': '/business-tax?view=yearend',
  'bank-rules': '/rules',
  rules: '/rules',
  'receipts-nav': '/receipts',
  receipts: '/receipts',
  'chart-of-accounts': '/chart-of-accounts',
  reconcile: '/reconcile',
  registers: '/registers',
  'bank-registers': '/bank-register',
  'bank-register': '/bank-register',
  reports: '/reports',
  'reports-hub': '/reports',
  'account-report': '/account-report',
  'pod-designs': '/pod?view=designs',
  'pod-collections': '/pod?view=my-collections',
  'pod-templates': '/pod?view=templates',
  'pod-all-collections': '/pod?view=collections',
  'support-tickets': '/support',
  'support-omnichannel': '/support?view=omnichannel',
  'add-time-entry': '/settings?section=add-time-entry',
  settings: '/settings',
  'roles-access': '/settings?section=roles-access',
};

export function getRouteForActionId(actionId: string): string | null {
  return ACTION_ROUTES[actionId] || null;
}

export interface FlyoutQuickLaunchItem {
  id: string;
  label: string;
  iconName: 'PlusSquare' | 'ShoppingBag' | 'Layers' | 'Image' | 'MessageCircle';
  route?: string;
  section?: CanonicalSectionId;
  actionId?: string;
}

export const FLYOUT_QUICK_LAUNCH: FlyoutQuickLaunchItem[] = [
  { id: 'ql-new-invoice', label: 'New Invoice', iconName: 'PlusSquare', route: '/create-invoice' },
  { id: 'ql-create-product', label: 'Create Product', iconName: 'ShoppingBag', route: '/products-services?new=1' },
  { id: 'ql-vendors', label: 'Vendors & Bills', iconName: 'Layers', route: '/vendors' },
  { id: 'ql-reports', label: 'Reports', iconName: 'Image', route: '/reports' },
  { id: 'ql-roles', label: 'Roles & Access', iconName: 'MessageCircle', route: '/settings?section=roles-access' },
];

export interface FlyoutModuleLink {
  id: string;
  label: string;
  count: number;
  route?: string;
  section?: CanonicalSectionId;
}

export interface FlyoutModuleCard {
  id: string;
  number: number;
  title: string;
  badge: string;
  iconName:
    | 'LayoutGrid'
    | 'CheckSquare'
    | 'DollarSign'
    | 'Users'
    | 'PenTool'
    | 'Headphones'
    | 'Megaphone'
    | 'Truck'
    | 'BarChart2'
    | 'Settings';
  description: string;
  links: FlyoutModuleLink[];
  footerSummary: string;
  section: CanonicalSectionId;
  exploreRoute: string;
}

export const FLYOUT_MODULES: FlyoutModuleCard[] = [
  {
    id: 'mod-dashboard',
    number: 1,
    title: '1. Dashboard',
    badge: 'Core',
    iconName: 'LayoutGrid',
    description: 'Overview, create actions, and customizable financial widgets.',
    links: [
      { id: 'fm-dash', label: 'Dashboard Overview', count: 1, route: '/' },
    ],
    footerSummary: '2 actions',
    section: 'dashboard',
    exploreRoute: '/',
  },
  {
    id: 'mod-tasks',
    number: 2,
    title: '2. Tasks & Projects',
    badge: 'Ops',
    iconName: 'CheckSquare',
    description: 'Projects, task lists, and kanban workflows.',
    links: [
      { id: 'fm-proj', label: 'Projects', count: 1, route: '/tasks?view=projects' },
      { id: 'fm-tasks', label: 'All tasks', count: 1, route: '/tasks' },
      { id: 'fm-kanban', label: 'Kanban', count: 1, route: '/tasks?view=kanban' },
    ],
    footerSummary: '3 routes',
    section: 'tasks',
    exploreRoute: '/tasks',
  },
  {
    id: 'mod-accounting',
    number: 3,
    title: '3. Financial Accounting',
    badge: 'Ledger',
    iconName: 'DollarSign',
    description: 'Accounting, bank feeds, expenses, sales, registers, and business tax.',
    links: [
      { id: 'fm-bank', label: 'Bank transactions', count: 1, route: '/bank-accounts' },
      { id: 'fm-coa', label: 'Chart of accounts', count: 92, route: '/chart-of-accounts' },
      { id: 'fm-reg', label: 'Registers', count: 6, route: '/registers' },
      { id: 'fm-exp', label: 'Expenses & Bills', count: 5, route: '/expenses' },
      { id: 'fm-sales', label: 'Sales & Invoices', count: 8, route: '/sales' },
      { id: 'fm-tax', label: 'Business Tax', count: 3, route: '/business-tax' },
    ],
    footerSummary: '29 routes',
    section: 'accounting',
    exploreRoute: '/accounting',
  },
  {
    id: 'mod-crm',
    number: 4,
    title: '4. CRM',
    badge: 'Contacts',
    iconName: 'Users',
    description: 'Customers, receivables workflows, vendors, bills, and checks.',
    links: [
      { id: 'fm-cust', label: 'Customers', count: 9, route: '/customers' },
      { id: 'fm-vend', label: 'Vendors', count: 10, route: '/vendors' },
      { id: 'fm-emp', label: 'Employees', count: 1, route: '/employees' },
    ],
    footerSummary: '19 actions',
    section: 'crm',
    exploreRoute: '/customers',
  },
  {
    id: 'mod-pod',
    number: 5,
    title: '5. POD',
    badge: 'Studio',
    iconName: 'PenTool',
    description: 'Designs, templates, catalog categories, and collections.',
    links: [
      { id: 'fm-designs', label: 'My Designs', count: 1, route: '/pod?view=designs' },
      { id: 'fm-cat', label: 'Catalog', count: 5, route: '/pod?view=catalog' },
      { id: 'fm-col', label: 'Collections', count: 1, route: '/pod?view=collections' },
    ],
    footerSummary: '9 routes',
    section: 'pod',
    exploreRoute: '/pod',
  },
  {
    id: 'mod-support',
    number: 6,
    title: '6. Support',
    badge: 'Desk',
    iconName: 'Headphones',
    description: 'Inbox, customer tickets, and omnichannel support.',
    links: [
      { id: 'fm-tix', label: 'Inbox & Tickets', count: 1, route: '/support' },
      { id: 'fm-omni', label: 'Omnichannel Inbox', count: 1, route: '/support?view=omnichannel' },
    ],
    footerSummary: '2 routes',
    section: 'support',
    exploreRoute: '/support',
  },
  {
    id: 'mod-marketing',
    number: 7,
    title: '7. Marketing',
    badge: 'Growth',
    iconName: 'Megaphone',
    description: 'Social publishing channels and website banners, popups, and promos.',
    links: [
      { id: 'fm-soc', label: 'Social Publishing', count: 2, route: '/marketing?view=social-create' },
      { id: 'fm-web', label: 'Website', count: 3, route: '/marketing?view=banners' },
    ],
    footerSummary: '5 routes',
    section: 'marketing',
    exploreRoute: '/marketing',
  },
  {
    id: 'mod-fulfillment',
    number: 8,
    title: '8. Fulfillment',
    badge: 'Supply',
    iconName: 'Truck',
    description: '3PL, warehouses, stock levels, physical orders, and shipments.',
    links: [
      { id: 'fm-3pl', label: '3PL & Warehouses', count: 2, route: '/fulfillment?view=3pl' },
      { id: 'fm-stock', label: 'On-Hand Stock', count: 3, route: '/fulfillment?view=on-hand' },
      { id: 'fm-ship', label: 'Shipments & Orders', count: 3, route: '/fulfillment?view=shipments' },
    ],
    footerSummary: '12 routes',
    section: 'fulfillment',
    exploreRoute: '/fulfillment',
  },
  {
    id: 'mod-reports',
    number: 9,
    title: '9. Reports',
    badge: 'Reports',
    iconName: 'BarChart2',
    description: 'Financial statements, business overview, and Chart of Accounts reports.',
    links: [
      { id: 'fm-rep-all', label: 'All Reports', count: 41, route: '/reports' },
      { id: 'fm-rep-coa', label: 'Chart of Accounts Reports', count: 92, route: '/account-report' },
    ],
    footerSummary: '14 groups',
    section: 'reports',
    exploreRoute: '/reports',
  },
  {
    id: 'mod-settings',
    number: 10,
    title: '10. Settings',
    badge: 'Admin',
    iconName: 'Settings',
    description: 'Login, profile, roles & access matrix, shop, finance, and developer tools.',
    links: [
      { id: 'fm-set-roles', label: 'Roles & access', count: 13, route: '/settings?section=roles-access' },
      { id: 'fm-set-shop', label: 'Shop & Order Submission', count: 12, route: '/settings?section=shop' },
      { id: 'fm-set-all', label: 'All Settings', count: 16, route: '/settings' },
    ],
    footerSummary: '16 sections',
    section: 'settings',
    exploreRoute: '/settings',
  },
];
