'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Download,
  HelpCircle,
  Lock,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace, type ChartAccountRecord } from '@/components/WorkspaceContext';

const ACCOUNT_TYPES = [
  'Bank',
  'Accounts receivable (A/R)',
  'Other Current Assets',
  'Fixed Assets',
  'Other Assets',
  'Accounts payable (A/P)',
  'Other Current Liabilities',
  'Long Term Liabilities',
  'Equity',
  'Income',
  'Cost of Goods Sold',
  'Expenses',
  'Other Income',
  'Other Expense',
];

const DETAIL_TYPES_BY_ACCOUNT_TYPE: Record<string, string[]> = {
  Bank: ['Checking', 'Savings', 'Cash on hand', 'Money Market', 'Trust account'],
  'Accounts receivable (A/R)': ['Accounts Receivable (A/R)'],
  'Other Current Assets': [
    'Inventory',
    'Loans to Stockholders',
    'Prepaid Expenses',
    'Investment - Tax-Exempt Securities',
    'Undeposited Funds',
    'Other Current Assets',
  ],
  'Fixed Assets': [
    'Buildings',
    'Accumulated Depreciation',
    'Machinery & Equipment',
    'Furniture & Fixtures',
    'Land',
    'Vehicles',
  ],
  'Other Assets': [
    'Intangible Assets',
    'Accumulated Amortization of Other Assets',
    'Security Deposits',
  ],
  'Accounts payable (A/P)': ['Accounts Payable (A/P)'],
  'Other Current Liabilities': [
    'Other Current Liabilities',
    'Line of Credit',
    'Payroll Tax Payable',
    'Sales Tax Payable',
    'Loan Payable',
  ],
  'Long Term Liabilities': ['Other Long Term Liabilities', 'Notes Payable'],
  Equity: [
    'Accumulated Adjustment',
    'Paid-In Capital or Surplus',
    'Common Stock',
    'Opening Balance Equity',
    'Retained Earnings',
    'Partner Contributions',
    'Partner Distributions',
    'Treasury Stock',
  ],
  Income: [
    'Service/Fee Income',
    'Sales of Product Income',
    'Non-Profit Income',
    'Discounts/Refunds Given',
  ],
  'Cost of Goods Sold': [
    'Supplies & Materials - COGS',
    'Cost of labor - COS',
    'Other Costs of Services - COS',
    'Shipping, Freight & Delivery - COS',
  ],
  Expenses: [
    'Advertising/Promotional',
    'Amortization expense',
    'Bad Debts',
    'Rent or Lease of Buildings',
    'Commissions & fees',
    'Cost of Labor',
    'Charitable Contributions',
    'Other Business Expenses',
    'Payroll Expenses',
    'Payroll Wage Expenses',
    'Payroll Tax Expenses',
    'Entertainment',
    'Equipment Rental',
    'Insurance',
    'Legal & Professional Fees',
    'Entertainment Meals',
    'Travel Meals',
    'Promotional Meals',
    'Office/General Administrative Expenses',
    'Repair & Maintenance',
    'Supplies & Materials',
    'Taxes Paid',
    'Travel',
    'Unapplied Cash Bill Payment Expense',
    'Other Miscellaneous Service Cost',
    'Utilities',
    'Auto',
  ],
  'Other Income': [
    'Other Miscellaneous Income',
    'Interest Earned',
    'Dividend Income',
    'Other Investment Income',
  ],
  'Other Expense': ['Other Miscellaneous Expense', 'Amortization', 'Depreciation'],
};

const BALANCE_SHEET_TYPES = new Set([
  'Bank',
  'Accounts receivable (A/R)',
  'Other Current Assets',
  'Fixed Assets',
  'Other Assets',
  'Accounts payable (A/P)',
  'Other Current Liabilities',
  'Long Term Liabilities',
  'Equity',
]);

function fmtMoney(n: number | null): string {
  if (n === null || n === undefined) return '';
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

function getPerspectiveRegisterRoute(acc: ChartAccountRecord): string {
  const q = `account=${encodeURIComponent(acc.name)}`;
  switch (acc.accountType) {
    case 'Bank':
      return `/bank-register?${q}`;
    case 'Accounts receivable (A/R)':
      return `/ar-register?${q}`;
    case 'Other Current Assets':
    case 'Fixed Assets':
    case 'Other Assets':
      return `/asset-register?${q}`;
    case 'Accounts payable (A/P)':
      return `/ap-register?${q}`;
    case 'Other Current Liabilities':
    case 'Long Term Liabilities':
      return `/liability-register?${q}`;
    case 'Equity':
      return `/equity-register?${q}`;
    default:
      return `/account-report?${q}&id=${encodeURIComponent(acc.id)}`;
  }
}

function getAccountReportRoute(acc: ChartAccountRecord): string {
  return `/account-report?account=${encodeURIComponent(acc.name)}&id=${encodeURIComponent(acc.id)}`;
}

export default function ChartOfAccountsWorkflow() {
  const router = useRouter();
  const {
    chartAccounts,
    saveChartAccount,
    toggleChartAccountStatus,
    showToast,
  } = useWorkspace();

  // Filter & table state
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [compactView, setCompactView] = useState(false);
  const [sortField, setSortField] = useState<'default' | 'name' | 'type'>('default');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 75;

  // Menus & Inline Cleanup
  const [cleanupMenuOpen, setCleanupMenuOpen] = useState(false);
  const [cleanupMode, setCleanupMode] = useState(false);
  const [inlineEditMode, setInlineEditMode] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);

  // Modals
  const [summaryReportOpen, setSummaryReportOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [cleanupHistoryOpen, setCleanupHistoryOpen] = useState(false);
  const [tutorialModalOpen, setTutorialModalOpen] = useState(false);

  // Slide-over Account Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [formName, setFormName] = useState('');
  const [formNumber, setFormNumber] = useState('');
  const [formAccountType, setFormAccountType] = useState('Expenses');
  const [formDetailType, setFormDetailType] = useState('Advertising/Promotional');
  const [formIsSubaccount, setFormIsSubaccount] = useState(false);
  const [formParentName, setFormParentName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formLocked, setFormLocked] = useState(false);
  const [formWorkspaceBalance, setFormWorkspaceBalance] = useState<string>('0');
  const [accountTypeHelpOpen, setAccountTypeHelpOpen] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);

  // Import CSV text
  const [importCsvText, setImportCsvText] = useState(
    'Name,Account type,Detail type,Balance\nTravel & Lodging,Expenses,Travel,0.00\nMerchant Savings,Bank,Savings,12500.00'
  );

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = chartAccounts.filter((acc) => {
      if (!includeInactive && acc.status === 'Inactive') return false;
      if (typeFilter !== 'All' && acc.accountType !== typeFilter) return false;
      if (q) {
        const hay = `${acc.name} ${acc.accountNumber || ''} ${acc.accountType} ${acc.detailType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortField === 'name') {
      return [...list].sort((a, b) =>
        sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
      );
    }
    if (sortField === 'type') {
      return [...list].sort((a, b) =>
        sortAsc
          ? a.accountType.localeCompare(b.accountType)
          : b.accountType.localeCompare(a.accountType)
      );
    }
    return list;
  }, [chartAccounts, searchQuery, typeFilter, includeInactive, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedAccounts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAccounts.slice(start, start + pageSize);
  }, [filteredAccounts, safePage]);

  const openNewAccountDrawer = (opts?: { parentAccount?: ChartAccountRecord }) => {
    setEditingId(undefined);
    setFormName('');
    setFormNumber('');
    const acctType = opts?.parentAccount?.accountType || 'Expenses';
    setFormAccountType(acctType);
    const details = DETAIL_TYPES_BY_ACCOUNT_TYPE[acctType] || ['Other Miscellaneous Expense'];
    setFormDetailType(opts?.parentAccount?.detailType || details[0]);
    if (opts?.parentAccount) {
      setFormIsSubaccount(true);
      setFormParentName(opts.parentAccount.name);
    } else {
      setFormIsSubaccount(false);
      setFormParentName('');
    }
    setFormDescription('');
    setFormLocked(false);
    setFormWorkspaceBalance('0');
    setAccountTypeHelpOpen(false);
    setSaveMenuOpen(false);
    setDrawerOpen(true);
  };

  const openEditDrawer = (acc: ChartAccountRecord) => {
    setEditingId(acc.id);
    setFormName(acc.name);
    setFormNumber(acc.accountNumber || '');
    setFormAccountType(acc.accountType);
    setFormDetailType(acc.detailType);
    setFormIsSubaccount(acc.isSubaccount);
    setFormParentName(acc.parentName || '');
    setFormDescription(acc.description || '');
    setFormLocked(Boolean(acc.locked));
    setFormWorkspaceBalance(
      acc.workspaceBalance !== null ? String(acc.workspaceBalance) : '0'
    );
    setAccountTypeHelpOpen(false);
    setSaveMenuOpen(false);
    setDrawerOpen(true);
  };

  const handleAccountTypeChange = (nextType: string) => {
    setFormAccountType(nextType);
    const details = DETAIL_TYPES_BY_ACCOUNT_TYPE[nextType] || ['Other'];
    setFormDetailType(details[0]);
  };

  const handleSaveDrawer = (closeAfter: boolean) => {
    if (!formName.trim()) {
      showToast('Account name is required.');
      return;
    }
    if (formIsSubaccount && !formParentName) {
      showToast('Select a parent account for this subaccount.');
      return;
    }

    const isBal = BALANCE_SHEET_TYPES.has(formAccountType);
    const parsedBal = Number(formWorkspaceBalance) || 0;

    saveChartAccount({
      id: editingId,
      name: formName.trim(),
      accountNumber: formNumber.trim() || undefined,
      accountType: formAccountType,
      detailType: formDetailType,
      statementBadge: isBal ? 'BAL' : 'P&L',
      workspaceBalance: isBal ? parsedBal : null,
      bankBalance: formAccountType === 'Bank' ? 0 : null,
      isSubaccount: formIsSubaccount,
      parentName: formIsSubaccount ? formParentName : undefined,
      description: formDescription.trim() || undefined,
      locked: formLocked,
      status: 'Active',
    });

    if (closeAfter) {
      setDrawerOpen(false);
    } else {
      openNewAccountDrawer();
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Name', 'Account Type', 'Detail Type', 'Statement', 'Workspace Balance', 'Bank Balance', 'Status'],
      ...filteredAccounts.map((a) => [
        `"${a.name.replace(/"/g, '""')}"`,
        `"${a.accountType}"`,
        `"${a.detailType}"`,
        a.statementBadge,
        a.workspaceBalance !== null ? a.workspaceBalance.toFixed(2) : '',
        a.bankBalance !== null ? a.bankBalance.toFixed(2) : '',
        a.status,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'chart-of-accounts.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported Chart of Accounts CSV');
  };

  const handleImportCsv = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = importCsvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length <= 1) {
      showToast('Paste at least one account row below the header.');
      return;
    }
    let count = 0;
    lines.slice(1).forEach((line) => {
      const cols = line.split(',').map((c) => c.trim());
      if (!cols[0]) return;
      const acctType = ACCOUNT_TYPES.includes(cols[1]) ? cols[1] : 'Expenses';
      const detail =
        cols[2] || (DETAIL_TYPES_BY_ACCOUNT_TYPE[acctType] || ['General'])[0];
      const bal = Number(cols[3]) || 0;
      const isBal = BALANCE_SHEET_TYPES.has(acctType);
      saveChartAccount({
        name: cols[0],
        accountType: acctType,
        detailType: detail,
        statementBadge: isBal ? 'BAL' : 'P&L',
        workspaceBalance: isBal ? bal : null,
        bankBalance: acctType === 'Bank' ? 0 : null,
        isSubaccount: false,
        status: 'Active',
      });
      count += 1;
    });
    setImportModalOpen(false);
    showToast(`Imported ${count} account${count === 1 ? '' : 's'}`);
  };

  const toggleSort = (field: 'name' | 'type') => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const allOnPageSelected =
    paginatedAccounts.length > 0 &&
    paginatedAccounts.every((a) => selectedIds.includes(a.id));

  const toggleSelectAllOnPage = () => {
    if (allOnPageSelected) {
      const pageSet = new Set(paginatedAccounts.map((a) => a.id));
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...paginatedAccounts.map((a) => a.id)]))
      );
    }
  };

  const activeDetailOptions = useMemo(() => {
    const base = DETAIL_TYPES_BY_ACCOUNT_TYPE[formAccountType] || ['Other'];
    return base.includes(formDetailType) ? base : [formDetailType, ...base];
  }, [formAccountType, formDetailType]);

  const matchingParentOptions = useMemo(() => {
    return chartAccounts.filter(
      (a) =>
        a.status === 'Active' &&
        a.accountType === formAccountType &&
        a.id !== editingId
    );
  }, [chartAccounts, formAccountType, editingId]);

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Breadcrumb + Unified Aligned Header */}
        <div className="space-y-2 border-b border-neutral-200 pb-5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px]">
            <Link href="/" className="text-neutral-500 hover:text-neutral-900">
              Home
            </Link>
            <span className="text-neutral-400">/</span>
            <Link href="/accounting" className="text-neutral-500 hover:text-neutral-900">
              Accounting
            </Link>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">Chart of accounts</span>
          </nav>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Chart of accounts
              </h1>
              <p className="mt-1 text-[13px] text-neutral-500">
                Organize asset, liability, equity, income, and expense accounts across your ledger.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Clean up dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setCleanupMenuOpen((v) => !v);
                    setNewMenuOpen(false);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Clean up</span>
                  <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                </button>

                {cleanupMenuOpen && (
                  <div className="absolute right-0 z-30 mt-1.5 w-56 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setCleanupMode((v) => !v);
                        setCleanupMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      <span>{cleanupMode ? 'Exit cleanup session' : 'Start cleanup session'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInlineEditMode((v) => !v);
                        setCleanupMenuOpen(false);
                        showToast(
                          inlineEditMode
                            ? 'Inline edit mode turned off'
                            : 'Inline edit mode enabled — edit names directly'
                        );
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      <span>
                        {inlineEditMode ? 'Disable inline edit mode' : 'Enable inline edit mode'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCleanupHistoryOpen(true);
                        setCleanupMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      <span>View cleanup history</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSummaryReportOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <BarChart3 className="h-3.5 w-3.5 text-neutral-500" />
                <span>Run report</span>
              </button>

              <Link
                href="/reconcile"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <span>Reconcile</span>
              </Link>

              {/* Split Primary New Account Button */}
              <div className="relative inline-flex">
                <button
                  type="button"
                  onClick={() => openNewAccountDrawer()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-l-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  <Plus className="h-4 w-4" />
                  <span>New account</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewMenuOpen((v) => !v);
                    setCleanupMenuOpen(false);
                  }}
                  aria-label="More new account options"
                  className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 bg-emerald-800 px-2 text-white hover:bg-emerald-900"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {newMenuOpen && (
                  <div className="absolute right-0 top-10 z-30 w-52 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setNewMenuOpen(false);
                        setImportModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      <Upload className="h-3.5 w-3.5 text-neutral-500" />
                      <span>Import chart of accounts</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Cleanup Session Banner */}
        {cleanupMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3 text-[13px]">
            <div className="text-neutral-800">
              <span className="font-semibold text-emerald-900">Cleanup mode active:</span>{' '}
              Select accounts below to batch mark inactive or review duplicates ({selectedIds.length} selected).
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  selectedIds.forEach((id) => toggleChartAccountStatus(id));
                  setSelectedIds([]);
                }}
                className="h-8 rounded-lg bg-emerald-800 px-3 text-[12px] font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
              >
                Toggle selected active/inactive
              </button>
              <button
                type="button"
                onClick={() => setCleanupMode(false)}
                className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by name or number"
                className="h-9 w-64 rounded-lg border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by account type"
              className="h-9 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
            >
              <option value="All">All account types</option>
              {ACCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] text-neutral-700 hover:bg-neutral-50">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-neutral-300 text-emerald-700"
              />
              <span>Include inactive</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompactView((v) => !v)}
              className={`h-8 rounded-lg border px-2.5 text-[12px] font-medium ${
                compactView
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              {compactView ? 'Comfortable' : 'Compact'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              title="Export Chart of Accounts CSV"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-visible">
          {/* Top Pagination Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-5 py-2.5 text-[12.5px] text-neutral-600">
            <div className="tabular-nums font-medium text-neutral-800">
              {filteredAccounts.length === 0
                ? '0 accounts'
                : `${(safePage - 1) * pageSize + 1} - ${Math.min(
                    safePage * pageSize,
                    filteredAccounts.length
                  )} of ${filteredAccounts.length}`}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>
              <span className="px-2 tabular-nums">
                {filteredAccounts.length === 0
                  ? '0 - 0'
                  : `${(safePage - 1) * pageSize + 1} - ${Math.min(
                      safePage * pageSize,
                      filteredAccounts.length
                    )}`}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-neutral-200 bg-white text-[11.5px] font-semibold uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="w-10 px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAllOnPage}
                      aria-label="Select all accounts on page"
                      className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                    />
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-neutral-900"
                    >
                      <span>Name</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('type')}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-neutral-900"
                    >
                      <span>Account type</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Detail type</th>
                  <th className="px-4 py-3 text-right">Workspace balance</th>
                  <th className="px-4 py-3 text-right">Bank balance</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {paginatedAccounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-[13px] text-neutral-500"
                    >
                      No accounts match the active filter.
                    </td>
                  </tr>
                ) : (
                  paginatedAccounts.map((acc) => {
                    const isSelected = selectedIds.includes(acc.id);
                    const isMenuOpen = openRowMenuId === acc.id;
                    const rowPad = compactView ? 'py-2' : 'py-3';

                    return (
                      <tr
                        key={acc.id}
                        className={`transition-colors ${
                          acc.status === 'Inactive' ? 'opacity-60' : ''
                        } ${isSelected ? 'bg-emerald-50/40' : 'bg-white hover:bg-neutral-50/70'}`}
                      >
                        <td className={`px-4 ${rowPad} text-center`}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                prev.includes(acc.id)
                                  ? prev.filter((id) => id !== acc.id)
                                  : [...prev, acc.id]
                              )
                            }
                            aria-label={`Select ${acc.name}`}
                            className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                          />
                        </td>

                        <td className={`px-4 ${rowPad}`}>
                          <div
                            className={`flex items-center gap-2 ${
                              acc.isSubaccount ? 'pl-5' : ''
                            }`}
                          >
                            {acc.isSubaccount && (
                              <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                            )}
                            {inlineEditMode ? (
                              <input
                                type="text"
                                defaultValue={acc.name}
                                onBlur={(e) => {
                                  const next = e.target.value.trim();
                                  if (next && next !== acc.name) {
                                    saveChartAccount({ ...acc, name: next });
                                  }
                                }}
                                className="h-7 rounded border border-neutral-300 bg-white px-2 text-[13px] font-medium text-neutral-950 focus:border-emerald-700 focus:outline-none"
                              />
                            ) : (
                              <span className="font-medium text-neutral-950">
                                {acc.name}
                              </span>
                            )}
                            <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-neutral-600">
                              {acc.statementBadge}
                            </span>
                            {acc.locked && (
                              <Lock className="h-3 w-3 text-neutral-400" aria-label="Locked" />
                            )}
                          </div>
                        </td>

                        <td className={`px-4 ${rowPad} text-neutral-700`}>
                          {acc.accountType}
                        </td>

                        <td className={`px-4 ${rowPad} text-neutral-600`}>
                          {acc.detailType}
                        </td>

                        <td
                          className={`whitespace-nowrap px-4 ${rowPad} text-right font-medium text-neutral-950 tabular-nums`}
                        >
                          {fmtMoney(acc.workspaceBalance)}
                        </td>

                        <td
                          className={`whitespace-nowrap px-4 ${rowPad} text-right text-neutral-700 tabular-nums`}
                        >
                          {fmtMoney(acc.bankBalance)}
                        </td>

                        <td className={`relative whitespace-nowrap px-4 ${rowPad} text-right`}>
                          <div className="inline-flex items-center gap-1">
                            {acc.statementBadge === 'BAL' ? (
                              <Link
                                href={getPerspectiveRegisterRoute(acc)}
                                className="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
                              >
                                View register
                              </Link>
                            ) : (
                              <Link
                                href={getAccountReportRoute(acc)}
                                className="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
                              >
                                Run report
                              </Link>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setOpenRowMenuId((curr) =>
                                  curr === acc.id ? null : acc.id
                                )
                              }
                              aria-label={`Actions for ${acc.name}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {isMenuOpen && (
                            <div
                              onMouseLeave={() => setOpenRowMenuId(null)}
                              className="absolute right-4 top-10 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-lg"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  openEditDrawer(acc);
                                }}
                                className="block w-full px-3.5 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  router.push(getAccountReportRoute(acc));
                                }}
                                className="block w-full px-3.5 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Run report
                              </button>
                              {acc.statementBadge === 'BAL' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    router.push(
                                      `/reconcile?account=${encodeURIComponent(acc.name)}`
                                    );
                                  }}
                                  className="block w-full px-3.5 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                >
                                  Reconcile
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  openNewAccountDrawer({ parentAccount: acc });
                                }}
                                className="block w-full px-3.5 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Create subaccount
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  toggleChartAccountStatus(acc.id);
                                }}
                                className="block w-full px-3.5 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                {acc.status === 'Active' ? 'Make inactive' : 'Make active'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-5 py-3 text-[12.5px] text-neutral-600">
            <div className="tabular-nums">
              {filteredAccounts.length === 0
                ? '0 accounts'
                : `${(safePage - 1) * pageSize + 1} - ${Math.min(
                    safePage * pageSize,
                    filteredAccounts.length
                  )} of ${filteredAccounts.length}`}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>
              <span className="px-2 tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Slide-Over Account Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/30"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-[520px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <div>
                  <h2 className="text-[17px] font-semibold text-neutral-950">
                    {editingId ? 'Edit account' : 'New account'}
                  </h2>
                  <p className="text-[12px] text-neutral-500">
                    Configure account classification, subaccount hierarchy, and controls.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close account drawer"
                  className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[12.5px] font-medium text-neutral-800 mb-1.5">
                      Account name<span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Software Subscriptions"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-800 mb-1.5">
                      Account number
                    </label>
                    <input
                      type="text"
                      value={formNumber}
                      onChange={(e) => setFormNumber(e.target.value)}
                      placeholder="Optional"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[12.5px] font-medium text-neutral-800">
                      Account type<span className="text-rose-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setAccountTypeHelpOpen((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-700 hover:text-emerald-900"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>Help choosing</span>
                    </button>
                  </div>
                  <select
                    value={formAccountType}
                    onChange={(e) => handleAccountTypeChange(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                  >
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {accountTypeHelpOpen && (
                    <div className="mt-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-[12px] text-neutral-600">
                      Choose <span className="font-semibold">Bank</span>,{' '}
                      <span className="font-semibold">Assets</span>,{' '}
                      <span className="font-semibold">Liabilities</span>, or{' '}
                      <span className="font-semibold">Equity</span> for Balance Sheet items, and{' '}
                      <span className="font-semibold">Income</span>,{' '}
                      <span className="font-semibold">COGS</span>, or{' '}
                      <span className="font-semibold">Expenses</span> for Profit &amp; Loss tracking.
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-neutral-800 mb-1.5">
                    Detail type<span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formDetailType}
                    onChange={(e) => setFormDetailType(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                  >
                    {activeDetailOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {BALANCE_SHEET_TYPES.has(formAccountType) && (
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-800 mb-1.5">
                      Opening / Workspace balance
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formWorkspaceBalance}
                      onChange={(e) => setFormWorkspaceBalance(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-neutral-900">
                    <input
                      type="checkbox"
                      checked={formIsSubaccount}
                      onChange={(e) => setFormIsSubaccount(e.target.checked)}
                      className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                    />
                    <span>Make this a subaccount</span>
                  </label>

                  {formIsSubaccount && (
                    <div>
                      <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                        Parent account<span className="text-rose-600">*</span>
                      </label>
                      <select
                        value={formParentName}
                        onChange={(e) => setFormParentName(e.target.value)}
                        className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                      >
                        <option value="">Select parent account...</option>
                        {matchingParentOptions.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-neutral-800 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Optional notes on when to use this account..."
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                {/* Lock Account Control */}
                <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-4">
                  <div>
                    <div className="text-[13px] font-medium text-neutral-900">Lock account</div>
                    <p className="text-[11.5px] text-neutral-500">
                      Prevent accidental edits or posting to closed accounts.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setFormLocked(false)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium ${
                        !formLocked
                          ? 'bg-neutral-900 text-white'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      <Unlock className="h-3 w-3" />
                      <span>Unlocked</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormLocked(true)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium ${
                        formLocked
                          ? 'bg-neutral-900 text-white'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      <Lock className="h-3 w-3" />
                      <span>Locked</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setTutorialModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>Video tutorials: Structuring your Chart of Accounts</span>
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-200 px-6 py-4 bg-white">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Cancel
                </button>

                <div className="relative inline-flex">
                  <button
                    type="button"
                    onClick={() => handleSaveDrawer(true)}
                    className="h-9 rounded-l-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save and close
                  </button>
                  <button
                    type="button"
                    onClick={() => setSaveMenuOpen((v) => !v)}
                    aria-label="More save options"
                    className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 bg-emerald-800 px-2 text-white hover:bg-emerald-900"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {saveMenuOpen && (
                    <div className="absolute bottom-10 right-0 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => handleSaveDrawer(false)}
                        className="block w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                      >
                        Save and new
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Account List Summary Report Modal */}
      <AnimatePresence>
        {summaryReportOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setSummaryReportOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Account Listing Summary
                </h3>
                <button
                  type="button"
                  onClick={() => setSummaryReportOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-lg border border-neutral-200 p-3">
                  <div className="text-[11px] uppercase text-neutral-500">Total Active Accounts</div>
                  <div className="mt-1 text-[18px] font-semibold text-neutral-950 tabular-nums">
                    {chartAccounts.filter((a) => a.status === 'Active').length}
                  </div>
                </div>
                <div className="rounded-lg border border-neutral-200 p-3">
                  <div className="text-[11px] uppercase text-neutral-500">Total Bank Balance</div>
                  <div className="mt-1 text-[18px] font-semibold text-emerald-800 tabular-nums">
                    {fmtMoney(
                      chartAccounts
                        .filter((a) => a.accountType === 'Bank')
                        .reduce((s, a) => s + (a.workspaceBalance || 0), 0)
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryReportOpen(false)}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Import Modal */}
      <AnimatePresence>
        {importModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setImportModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Import Chart of Accounts
                </h3>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleImportCsv} className="space-y-3">
                <p className="text-[12.5px] text-neutral-500">
                  Paste CSV rows with columns: Name, Account type, Detail type, Balance.
                </p>
                <textarea
                  rows={5}
                  value={importCsvText}
                  onChange={(e) => setImportCsvText(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white p-3 font-mono text-[12px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(false)}
                    className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    Import accounts
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cleanup History / Tutorials Simple Modals */}
      <AnimatePresence>
        {(cleanupHistoryOpen || tutorialModalOpen) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => {
              setCleanupHistoryOpen(false);
              setTutorialModalOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-3"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  {cleanupHistoryOpen
                    ? 'Chart Cleanup History'
                    : 'Structuring Your Chart of Accounts'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setCleanupHistoryOpen(false);
                    setTutorialModalOpen(false);
                  }}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] text-neutral-600">
                {cleanupHistoryOpen
                  ? 'All active accounts are organized cleanly with zero duplicate account numbers or orphaned subaccounts.'
                  : 'Use parent accounts for major categories like Fixed Assets or Expenses, and subaccounts when you want detailed line-item reporting underneath.'}
              </p>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCleanupHistoryOpen(false);
                    setTutorialModalOpen(false);
                  }}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
