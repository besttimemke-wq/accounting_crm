export type RailSectionId =
  | 'dashboard'
  | 'overview'
  | 'contacts'
  | 'crm'
  | 'products'
  | 'orders'
  | 'banking'
  | 'marketing'
  | 'invoices'
  | 'storefront'
  | 'support';

export interface TopTabItem {
  id: string;
  label: string;
  section: RailSectionId;
  breadcrumb: string;
}

export const TOP_TABS: TopTabItem[] = [
  { id: 'dashboard', label: 'Dashboard', section: 'dashboard', breadcrumb: 'Home / Dashboard' },
  { id: 'new-design', label: 'New design', section: 'overview', breadcrumb: 'Workspace / New design' },
  { id: 'tasks', label: 'Tasks & Projects', section: 'orders', breadcrumb: 'Operations / Tasks & Projects' },
  { id: 'crm', label: 'CRM Overview · Overview', section: 'contacts', breadcrumb: 'Contacts / CRM Overview' },
];

export interface SidebarSubItem {
  id: string;
  label: string;
  badge?: string;
}

export interface SidebarGroupItem {
  id: string;
  label: string;
  iconName: string;
  active?: boolean;
  count?: number;
  children?: SidebarSubItem[];
}

export const RAIL_SECTION_MENUS: Record<RailSectionId, SidebarGroupItem[]> = {
  dashboard: [
    { id: 'business-overview', label: 'Dashboard', iconName: 'CalendarDays', active: true },
    { id: 'create-recurring-payment', label: 'Recurring Payment', iconName: 'CalendarCheck' },
    { id: 'record-expense', label: 'Record Expense', iconName: 'CreditCard' },
    { id: 'pay-bills', label: 'Bills & Pay Bills', iconName: 'Receipt' },
    { id: 'create-check', label: 'Create Check', iconName: 'FileText' },
    {
      id: 'financial-tools',
      label: 'Financial Tools',
      iconName: 'Waypoints',
      count: 4,
      children: [
        { id: 'sales-funnel', label: 'Sales & Get Paid' },
        { id: 'bank-registers', label: 'Bank Registers' },
        { id: 'profit-loss', label: 'Profit & Loss' },
        { id: 'cash-flow', label: 'Cash Flow Forecast' },
      ],
    },
    { id: 'create-actions-nav', label: 'Create Actions', iconName: 'PlusCircle' },
    { id: 'customize-nav', label: 'Customize Widgets', iconName: 'SlidersHorizontal' },
  ],
  overview: [
    { id: 'workspace-home', label: 'Workspace Grid', iconName: 'LayoutGrid', active: true },
    { id: 'design-tokens', label: 'Design Pattern', iconName: 'Layers' },
  ],
  contacts: [
    { id: 'contacts-root', label: 'Customers', iconName: 'Users', active: true },
    { id: 'add-customer', label: 'Add Customer', iconName: 'PlusCircle' },
    {
      id: 'crm-tools',
      label: 'CRM Tools',
      iconName: 'Waypoints',
      count: 4,
      children: [
        { id: 'all-customers', label: 'All Customers' },
        { id: 'open-leads', label: 'Open Leads (14)' },
        { id: 'segments', label: 'Segments (27)' },
        { id: 'open-tasks', label: 'Open Tasks (11)' },
      ],
    },
  ],
  crm: [
    { id: 'crm-pipeline', label: 'Pipeline', iconName: 'Share2', active: true },
    { id: 'segments-list', label: 'Segments', iconName: 'Filter' },
  ],
  products: [
    { id: 'catalog', label: 'Products & Services', iconName: 'Package', active: true },
    { id: 'inventory', label: 'Inventory Levels', iconName: 'Boxes' },
  ],
  orders: [
    { id: 'orders-list', label: 'Tasks & Fulfillment', iconName: 'Truck', active: true },
    { id: 'schedules', label: 'Schedules', iconName: 'CalendarCheck' },
  ],
  banking: [
    { id: 'bank-accounts-nav', label: 'Bank Accounts', iconName: 'Landmark', active: true },
    { id: 'deposits-nav', label: 'Bank Deposits', iconName: 'ArrowDownToLine' },
    { id: 'reconcile', label: 'Reconciliation', iconName: 'CheckSquare' },
  ],
  marketing: [
    { id: 'campaigns', label: 'Campaigns', iconName: 'Megaphone', active: true },
    { id: 'reviews', label: 'Reviews & Testimonials', iconName: 'MessageSquareQuote' },
  ],
  invoices: [
    { id: 'invoices-list', label: 'Invoices & Bills', iconName: 'Receipt', active: true },
    { id: 'pay-bills', label: 'Bills & Pay Bills', iconName: 'Receipt' },
    { id: 'create-bill', label: 'Create Bill', iconName: 'FileText' },
    { id: 'create-check', label: 'Create Check', iconName: 'CreditCard' },
    { id: 'create-invoice', label: 'Create Invoice', iconName: 'FileText' },
    { id: 'record-payment', label: 'Record Payment', iconName: 'CreditCard' },
    { id: 'create-recurring-payment', label: 'Recurring Payment', iconName: 'CalendarCheck' },
    { id: 'create-estimate', label: 'Create Estimate', iconName: 'FileText' },
    { id: 'create-sales-receipt', label: 'Create Sales Receipt', iconName: 'PlusCircle' },
    { id: 'recurring-sales-receipt', label: 'Recurring Sales Receipt', iconName: 'CalendarCheck' },
    { id: 'create-statement', label: 'Create Statements', iconName: 'FileText' },
    { id: 'record-expense', label: 'Record Expense', iconName: 'CreditCard' },
    { id: 'estimates', label: 'Open Estimates', iconName: 'FileText' },
    { id: 'expenses-list', label: 'Expenses', iconName: 'CreditCard' },
  ],
  storefront: [
    { id: 'store-overview', label: 'Storefront', iconName: 'Store', active: true },
    { id: 'payment-links', label: 'Payment Links', iconName: 'Link2' },
  ],
  support: [
    { id: 'help-center', label: 'Help & Bookkeeping', iconName: 'Headphones', active: true },
  ],
};

export interface WidgetDefinition {
  id: string;
  label: string;
  category: 'operational' | 'widget';
  defaultEnabled: boolean;
}

export const WIDGET_CATALOG: WidgetDefinition[] = [
  // Operational
  { id: 'appCarousel', label: 'App carousel', category: 'operational', defaultEnabled: true },
  { id: 'createActions', label: 'Create actions', category: 'operational', defaultEnabled: true },
  // All widgets (exact list from HTML)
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
  // Customers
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
  // Vendors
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
  // Team
  { id: 'add-employee', label: 'Add employee', group: 'Team' },
  { id: 'add-time-entry', label: 'Add time entry', group: 'Team' },
  // Other
  { id: 'get-live-bookkeeping', label: 'Get Live Bookkeeping', group: 'Other' },
  { id: 'add-bank-deposit', label: 'Add bank deposit', group: 'Other', defaultFavorite: true },
  { id: 'add-product-service', label: 'Add product or service', group: 'Other' },
  { id: 'create-journal-entry', label: 'Create journal entry', group: 'Other' },
  // Business Tax
  { id: 'create-tax-return', label: 'Create tax return', group: 'Business Tax' },
  { id: 'bookkeeper-tax-review', label: 'Bookkeeper tax review', group: 'Business Tax' },
  { id: 'download-tax-summary', label: 'Download tax summary', group: 'Business Tax' },
  // Inventory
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
  'create-invoice': '/create-invoice',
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
  'expenses-list': '/record-expense',
  bills: '/bills',
  'bills-list': '/bills',
  'create-bill': '/create-bill',
  'recurring-bill': '/bills?view=recurring',
  'pay-bills': '/pay-bills',
  'create-check': '/create-check',
  'print-checks': '/create-check?view=print',
  'customers-hub': '/customers',
  'contacts-root': '/customers',
  'all-customers': '/customers',
  'open-leads': '/customers',
  segments: '/customers',
  'add-customer': '/customers?new=1',
  'open-tasks': '/customers/sample-customer?tab=tasks',
};

export function getRouteForActionId(actionId: string): string | null {
  return ACTION_ROUTES[actionId] || null;
}

export interface FlyoutQuickLaunchItem {
  id: string;
  label: string;
  iconName: 'PlusSquare' | 'ShoppingBag' | 'Layers' | 'Image' | 'MessageCircle';
  route?: string;
  section?: RailSectionId;
  actionId?: string;
}

export const FLYOUT_QUICK_LAUNCH: FlyoutQuickLaunchItem[] = [
  {
    id: 'ql-new-invoice',
    label: 'New Invoice',
    iconName: 'PlusSquare',
    route: '/create-invoice',
  },
  {
    id: 'ql-create-product',
    label: 'Create Product',
    iconName: 'ShoppingBag',
    section: 'products',
    actionId: 'add-product-service',
  },
  {
    id: 'ql-studio',
    label: 'Studio',
    iconName: 'Layers',
    section: 'overview',
  },
  {
    id: 'ql-promo-banner',
    label: 'Create Promo Banner',
    iconName: 'Image',
    section: 'marketing',
  },
  {
    id: 'ql-support-ticket',
    label: 'Log Support Ticket',
    iconName: 'MessageCircle',
    section: 'support',
  },
];

export interface FlyoutModuleLink {
  id: string;
  label: string;
  count: number;
  route?: string;
  section?: RailSectionId;
}

export interface FlyoutModuleCard {
  id: string;
  number: number;
  title: string;
  badge: string;
  badgeTone: 'emerald' | 'blue' | 'amber' | 'purple';
  iconName:
    | 'LayoutGrid'
    | 'Megaphone'
    | 'ShoppingBag'
    | 'PenTool'
    | 'Package'
    | 'DollarSign'
    | 'Users'
    | 'MessageSquare'
    | 'Link2';
  description: string;
  links: FlyoutModuleLink[];
  footerSummary: string;
  section: RailSectionId;
  exploreRoute?: string;
}

export const FLYOUT_MODULES: FlyoutModuleCard[] = [
  {
    id: 'mod-dashboard',
    number: 1,
    title: '1. Dashboard',
    badge: 'Core',
    badgeTone: 'emerald',
    iconName: 'LayoutGrid',
    description: 'Operations control tower, vital KPI monitoring, and triage queue.',
    links: [
      { id: 'dash-command', label: 'Command', count: 1, route: '/' },
      { id: 'dash-queues', label: 'Queues', count: 4, route: '/' },
    ],
    footerSummary: '2 groups · 5 routes',
    section: 'dashboard',
    exploreRoute: '/',
  },
  {
    id: 'mod-marketing',
    number: 2,
    title: '2. Marketing',
    badge: 'Growth',
    badgeTone: 'amber',
    iconName: 'Megaphone',
    description: 'Content pipelines, storefront banners, creative popups, and ad channels.',
    links: [
      { id: 'mkt-social', label: 'Social Publishing', count: 6, section: 'marketing' },
      { id: 'mkt-promos', label: 'Promotions', count: 1, section: 'marketing' },
      { id: 'mkt-newsletter', label: 'Newsletter', count: 1, section: 'marketing' },
      { id: 'mkt-automation', label: 'Automation', count: 1, section: 'marketing' },
    ],
    footerSummary: '7 groups · 19 routes',
    section: 'marketing',
  },
  {
    id: 'mod-products',
    number: 3,
    title: '3. Products & Services',
    badge: 'Sell',
    badgeTone: 'emerald',
    iconName: 'ShoppingBag',
    description: 'Blank supplier inventory, product variants, bundles, and channel listings.',
    links: [
      { id: 'prod-catalog', label: 'Catalog Overview', count: 1, section: 'products' },
      { id: 'prod-products', label: 'Products', count: 1, section: 'products' },
      { id: 'prod-categories', label: 'Categories', count: 3, section: 'products' },
    ],
    footerSummary: '3 groups · 5 routes',
    section: 'products',
  },
  {
    id: 'mod-studio',
    number: 4,
    title: '4. Design Studio',
    badge: 'Studio',
    badgeTone: 'blue',
    iconName: 'PenTool',
    description: 'Canvas studio — new designs, variant inspector, catalogs, and published work.',
    links: [
      { id: 'std-studio', label: 'Studio', count: 11, section: 'overview' },
      { id: 'std-designs', label: 'My Designs', count: 1, section: 'overview' },
      { id: 'std-collections', label: 'My Collections', count: 1, section: 'overview' },
      { id: 'std-templates', label: 'My Templates', count: 1, section: 'overview' },
    ],
    footerSummary: '6 groups · 77 routes',
    section: 'overview',
  },
  {
    id: 'mod-orders',
    number: 5,
    title: '5. Orders',
    badge: 'Routing',
    badgeTone: 'blue',
    iconName: 'Package',
    description: 'Fulfillment pipelines, routing rules, batch slips, automated shipping labels.',
    links: [
      { id: 'ord-overview', label: 'Overview', count: 1, section: 'orders' },
      { id: 'ord-orders', label: 'Orders', count: 6, section: 'orders' },
      { id: 'ord-stock', label: 'Stock', count: 3, section: 'orders' },
    ],
    footerSummary: '3 groups · 10 routes',
    section: 'orders',
  },
  {
    id: 'mod-finance',
    number: 6,
    title: '6. Finance',
    badge: 'Fiscal',
    badgeTone: 'blue',
    iconName: 'DollarSign',
    description: 'Accounting, expenses & bills, sales, business tax, and cap table — one ledger.',
    links: [
      { id: 'fin-accounting', label: 'Accounting', count: 6, route: '/add-bank-deposit' },
      { id: 'fin-bills', label: 'Bills & Pay Bills', count: 4, route: '/bills' },
      { id: 'fin-checks', label: 'Create Check', count: 5, route: '/create-check' },
      { id: 'fin-expenses', label: 'Expenses & Bills', count: 10, route: '/record-expense' },
      { id: 'fin-recurring-payments', label: 'Recurring Payments', count: 1, route: '/recurring-payment' },
      { id: 'fin-sales', label: 'Sales', count: 13, route: '/create-invoice' },
      { id: 'fin-tax', label: 'Business Tax', count: 9, route: '/create-statement' },
    ],
    footerSummary: '5 groups · 50 routes',
    section: 'invoices',
    exploreRoute: '/create-invoice',
  },
  {
    id: 'mod-contacts',
    number: 7,
    title: '7. Contacts',
    badge: 'CRM',
    badgeTone: 'blue',
    iconName: 'Users',
    description: 'Customer registry, dynamic segmentation, lifetime value, wholesale clients.',
    links: [
      { id: 'crm-overview', label: 'CRM Overview', count: 1, route: '/customers' },
      { id: 'crm-contacts', label: 'Contacts', count: 1, route: '/customers' },
      { id: 'crm-tools', label: 'CRM Tools', count: 4, route: '/customers' },
      { id: 'crm-seller', label: 'Seller relationships', count: 1, route: '/customers' },
    ],
    footerSummary: '4 groups · 7 routes',
    section: 'contacts',
    exploreRoute: '/customers',
  },
  {
    id: 'mod-support',
    number: 8,
    title: '8. Support',
    badge: 'Help Desk',
    badgeTone: 'blue',
    iconName: 'MessageSquare',
    description: 'Unified inbox, ticket routing, macros, SLA compliance, trust & safety.',
    links: [
      { id: 'sup-overview', label: 'Support Overview', count: 1, section: 'support' },
      { id: 'sup-inbox', label: 'Inbox & Tickets', count: 3, section: 'support' },
      { id: 'sup-queues', label: 'Queues', count: 3, section: 'support' },
      { id: 'sup-sla', label: 'SLA & Routing', count: 4, section: 'support' },
    ],
    footerSummary: '5 groups · 15 routes',
    section: 'support',
  },
  {
    id: 'mod-suppliers',
    number: 9,
    title: '9. Connected Suppliers',
    badge: 'Network',
    badgeTone: 'purple',
    iconName: 'Link2',
    description: 'Supplier directory, integration feeds, onboarding, contracts, compliance.',
    links: [
      { id: 'supp-overview', label: 'Overview', count: 1, section: 'storefront' },
      { id: 'supp-directory', label: 'Supplier Directory', count: 3, section: 'storefront' },
      { id: 'supp-feeds', label: 'Integration Feeds', count: 5, section: 'storefront' },
      { id: 'supp-onboarding', label: 'Onboarding', count: 4, section: 'storefront' },
    ],
    footerSummary: '6 groups · 19 routes',
    section: 'storefront',
  },
];
