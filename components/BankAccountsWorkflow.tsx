'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Diamond,
  Download,
  HelpCircle,
  Landmark,
  Maximize2,
  MessageSquare,
  Minimize2,
  Paperclip,
  PlayCircle,
  Plus,
  Printer,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  useWorkspace,
  type BankFeedTxRecord,
} from '@/components/WorkspaceContext';

const SUPPORTED_BANKS = [
  { id: 'citi', code: 'citi', name: 'Citi', url: 'citi.com' },
  { id: 'chase', code: 'Chase', name: 'Chase', url: 'chase.com' },
  { id: 'bofa', code: 'BofA', name: 'Bank of America', url: 'bankofamerica.com' },
  { id: 'wf', code: 'WF', name: 'Wells Fargo', url: 'wellsfargo.com' },
  { id: 'cap1', code: 'C1', name: 'Capital One', url: 'capitalone.com' },
  { id: 'usbank', code: 'US', name: 'U.S. Bank', url: 'usbank.com' },
  { id: 'pnc', code: 'PNC', name: 'PNC Bank', url: 'pnc.com' },
  { id: 'regions', code: 'R', name: 'Regions Bank', url: 'regions.com' },
];

function fmtMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function BankAccountsWorkflow() {
  const searchParams = useSearchParams();
  const initialViewParam = searchParams.get('view');
  const {
    connectedBanks,
    bankFeedTxs,
    chartAccounts,
    vendors,
    customers,
    connectBankAccount,
    updateBankFeedTx,
    postBankFeedTx,
    excludeBankFeedTx,
    batchBankFeedAction,
    uploadBankFeedCsv,
    applyRulesToPendingFeed,
    showToast,
  } = useWorkspace();

  const [stepView, setStepView] = useState<'connect' | 'transactions'>(
    initialViewParam === 'connect' ? 'connect' : 'transactions'
  );
  const [connectModalOpen, setConnectModalOpen] = useState(
    initialViewParam === 'modal'
  );
  const [bankSearch, setBankSearch] = useState('');
  const [pendingBankChoice, setPendingBankChoice] = useState<{
    name: string;
    code: string;
  } | null>(null);
  const [newAccountNickname, setNewAccountNickname] = useState('');
  const [newAccountBalance, setNewAccountBalance] = useState('0.00');

  const [selectedBankName, setSelectedBankName] = useState(
    connectedBanks[0]?.accountName || 'Business AMEX'
  );
  const [activeFeedTab, setActiveFeedTab] = useState<'pending' | 'posted' | 'excluded'>(
    'pending'
  );
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'spent' | 'received' | 'match'>('all');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [compactRows, setCompactRows] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Modals
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadCsvText, setUploadCsvText] = useState(
    'Date,Description,Spent,Received\n12/14/2026,GITHUB COPILOT SUBSCRIPTION,19.00,0.00\n12/13/2026,STRIPE SETTLEMENT #9042,0.00,320.00'
  );
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [requestsMenuOpen, setRequestsMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingNoteTx, setEditingNoteTx] = useState<BankFeedTxRecord | null>(null);
  const [noteMemoDraft, setNoteMemoDraft] = useState('');
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);

  const activeBank = useMemo(() => {
    return (
      connectedBanks.find((b) => b.accountName === selectedBankName) ||
      connectedBanks[0] || {
        id: 'default',
        institutionName: 'American Express',
        accountName: 'Business AMEX',
        bankBalance: 0,
        postedBalance: 63,
        connectedAt: '',
      }
    );
  }, [connectedBanks, selectedBankName]);

  const accountFeedTxs = useMemo(
    () => bankFeedTxs.filter((t) => t.bankAccountName === activeBank.accountName),
    [bankFeedTxs, activeBank.accountName]
  );

  const tabCounts = useMemo(
    () => ({
      pending: accountFeedTxs.filter((t) => t.status === 'pending').length,
      posted: accountFeedTxs.filter((t) => t.status === 'posted').length,
      excluded: accountFeedTxs.filter((t) => t.status === 'excluded').length,
    }),
    [accountFeedTxs]
  );

  const visibleTxs = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    const list = accountFeedTxs.filter((t) => {
      if (t.status !== activeFeedTab) return false;
      if (txTypeFilter === 'spent' && t.spent <= 0) return false;
      if (txTypeFilter === 'received' && t.received <= 0) return false;
      if (txTypeFilter === 'match' && t.txType !== 'Match') return false;
      if (q) {
        const hay = `${t.description} ${t.fromTo} ${t.category} ${t.memo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortAsc ? [...list].reverse() : list;
  }, [accountFeedTxs, activeFeedTab, txTypeFilter, txSearch, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(visibleTxs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedTxs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return visibleTxs.slice(start, start + pageSize);
  }, [visibleTxs, safePage]);

  const filteredBanks = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return SUPPORTED_BANKS;
    return SUPPORTED_BANKS.filter(
      (b) => b.name.toLowerCase().includes(q) || b.url.toLowerCase().includes(q)
    );
  }, [bankSearch]);

  const payeeOptions = useMemo(() => {
    const names = [
      ...vendors.filter((v) => v.status === 'Active').map((v) => v.displayName),
      ...customers.filter((c) => c.status === 'Active').map((c) => c.displayName),
    ];
    return Array.from(new Set(names));
  }, [vendors, customers]);

  const categoryOptions = useMemo(
    () => chartAccounts.filter((c) => c.status === 'Active').map((c) => c.name),
    [chartAccounts]
  );

  const handleConfirmConnectBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBankChoice) return;
    const accName =
      newAccountNickname.trim() || `${pendingBankChoice.name} Checking`;
    const created = connectBankAccount({
      institutionName: pendingBankChoice.name,
      accountName: accName,
      beginningBalance: Number(newAccountBalance) || 0,
    });
    setSelectedBankName(created.accountName);
    setPendingBankChoice(null);
    setNewAccountNickname('');
    setNewAccountBalance('0.00');
    setConnectModalOpen(false);
    setStepView('transactions');
    setActiveFeedTab('pending');
  };

  const handleImportCsvSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = uploadCsvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const parsedRows = lines
      .slice(lines[0]?.toLowerCase().startsWith('date') ? 1 : 0)
      .map((line) => {
        const parts = line.split(',').map((s) => s.trim());
        return {
          date: parts[0] || '12/14/2026',
          description: parts[1] || 'Imported bank transaction',
          spent: Number(parts[2]) || 0,
          received: Number(parts[3]) || 0,
        };
      })
      .filter((r) => r.spent > 0 || r.received > 0 || r.description);

    uploadBankFeedCsv(activeBank.accountName, parsedRows);
    setUploadModalOpen(false);
    setStepView('transactions');
    setActiveFeedTab('pending');
  };

  const allOnPageSelected =
    paginatedTxs.length > 0 && paginatedTxs.every((t) => selectedIds.includes(t.id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !paginatedTxs.some((t) => t.id === id))
      );
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...paginatedTxs.map((t) => t.id)]))
      );
    }
  };

  const cellPad = compactRows ? 'py-2' : 'py-3';

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-40 overflow-y-auto bg-white'
          : 'min-h-full bg-white'
      }
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Aligned Breadcrumb + Accounting Sub-Navigation */}
        <div className="space-y-3 border-b border-neutral-200 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px]">
              <Link href="/" className="text-neutral-500 hover:text-neutral-900">
                Home
              </Link>
              <span className="text-neutral-400">/</span>
              <Link href="/accounting" className="text-neutral-500 hover:text-neutral-900">
                Accounting
              </Link>
              <span className="text-neutral-400">/</span>
              <span className="font-medium text-neutral-900">
                {stepView === 'connect' ? 'Connect bank accounts' : 'Bank transactions'}
              </span>
            </nav>

            {/* Clean Sub-Nav Pills */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1 text-[12.5px]">
              <Link
                href="/accounting"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Overview
              </Link>
              <button
                type="button"
                onClick={() => setStepView('transactions')}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  stepView === 'transactions'
                    ? 'bg-neutral-900 text-white'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950'
                }`}
              >
                Bank transactions
              </button>
              <button
                type="button"
                onClick={() => setStepView('connect')}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  stepView === 'connect'
                    ? 'bg-neutral-900 text-white'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950'
                }`}
              >
                Connect account
              </button>
              <Link
                href="/rules"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Rules
              </Link>
              <Link
                href="/receipts"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Receipts
              </Link>
            </div>
          </div>
        </div>

        {/* STEP 1: CONNECT BANK ONBOARDING VIEW */}
        {stepView === 'connect' ? (
          <div className="py-8">
            <div className="mx-auto grid max-w-[1000px] grid-cols-1 gap-10 lg:grid-cols-5 items-start">
              <div className="lg:col-span-3 space-y-6">
                <div className="space-y-2">
                  <h1 className="text-3xl font-normal tracking-tight text-neutral-950">
                    Automate income and expense tracking
                  </h1>
                  <p className="text-[14.5px] text-neutral-600">
                    Save hours of work by tracking finances automatically across connected bank feeds and credit cards.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setHowItWorksOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-900 underline underline-offset-4 hover:text-emerald-800"
                >
                  <PlayCircle className="h-4 w-4 text-emerald-700" />
                  <span>See how it works</span>
                </button>

                <ol className="space-y-5 pt-2">
                  <li className="flex items-center gap-4 text-[15px] font-medium text-neutral-900">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-[18px] font-normal text-neutral-900 tabular-nums">
                      1
                    </span>
                    <span>Connect a bank or credit card to get started</span>
                  </li>
                  <li className="flex items-center gap-4 text-[15px] font-medium text-neutral-900">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-[18px] font-normal text-neutral-900 tabular-nums">
                      2
                    </span>
                    <span>Review and add your transactions</span>
                  </li>
                  <li className="flex items-center gap-4 text-[15px] font-medium text-neutral-900">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-[18px] font-normal text-neutral-900 tabular-nums">
                      3
                    </span>
                    <span>See how your business is doing</span>
                  </li>
                </ol>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingBankChoice(null);
                      setConnectModalOpen(true);
                    }}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-800 px-5 text-[13.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    <Landmark className="h-4 w-4" />
                    <span>Connect account</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(true)}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 text-[13.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Upload transactions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStepView('transactions')}
                    className="inline-flex h-10 items-center gap-1.5 px-3 text-[13px] font-medium text-emerald-800 hover:underline"
                  >
                    <span>Open Bank Transactions ({tabCounts.pending} pending)</span>
                  </button>
                </div>
              </div>

              {/* Profit & Loss Example Card */}
              <div className="lg:col-span-2 rounded-xl border border-neutral-200 bg-white p-6 shadow-xs space-y-5">
                <span className="inline-block rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-700">
                  Example
                </span>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    Profit &amp; Loss
                  </div>
                  <div className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                    $7,876
                  </div>
                  <div className="text-[12px] text-neutral-500">
                    Net profit for last month
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-3">
                    <div className="h-4 w-40 rounded-xs bg-emerald-600" />
                    <div className="text-[12px]">
                      <div className="font-semibold text-neutral-950 tabular-nums">$12,344</div>
                      <div className="text-neutral-500">Income</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-4 w-14 rounded-xs bg-cyan-700" />
                    <div className="text-[12px]">
                      <div className="font-semibold text-neutral-950 tabular-nums">$4,468</div>
                      <div className="text-neutral-500">Expenses</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* STEP 3: BANK TRANSACTIONS GRID */
          <div className="space-y-5">
            {/* Page Header */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-3">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                  Bank transactions
                </h1>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-700 text-white">
                    <Landmark className="h-4 w-4" />
                  </div>
                  <select
                    value={activeBank.accountName}
                    onChange={(e) => {
                      setSelectedBankName(e.target.value);
                      setSelectedIds([]);
                      setPage(1);
                    }}
                    aria-label="Select connected bank account"
                    className="h-9 rounded-lg border border-neutral-300 bg-white px-3 text-[15px] font-medium text-neutral-950 focus:border-emerald-700 focus:outline-none"
                  >
                    {connectedBanks.map((b) => (
                      <option key={b.id} value={b.accountName}>
                        {b.accountName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Balance Card */}
                <div className="w-64 rounded-xl border border-neutral-200 bg-white p-4 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between text-[12px] text-neutral-500">
                    <span className="font-medium text-neutral-700">{activeBank.accountName}</span>
                    <button
                      type="button"
                      onClick={() => setHowItWorksOpen(true)}
                      aria-label="Balance details"
                      className="text-neutral-400 hover:text-neutral-700"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-[18px] font-semibold text-neutral-950 tabular-nums">
                    Bank: {fmtMoney(activeBank.bankBalance)}
                  </div>
                  <div className="flex items-center gap-3 text-[12px] text-neutral-600 tabular-nums">
                    <span>Posted: {fmtMoney(activeBank.postedBalance)}</span>
                    <span>{tabCounts.pending} pending</span>
                    <span>{tabCounts.posted} posted</span>
                  </div>
                </div>
              </div>

              {/* Right Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Give feedback</span>
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setRequestsMenuOpen((v) => !v)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    <span>Requests</span>
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                  </button>
                  {requestsMenuOpen && (
                    <div className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setRequestsMenuOpen(false);
                          setUploadModalOpen(true);
                        }}
                        className="block w-full px-3.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                      >
                        Upload CSV statement
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRequestsMenuOpen(false);
                          applyRulesToPendingFeed();
                        }}
                        className="block w-full px-3.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                      >
                        Run bank rules now
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPendingBankChoice(null);
                    setConnectModalOpen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Link account</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Tabs & Quick Links Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg border border-neutral-300 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setActiveFeedTab('pending');
                    setSelectedIds([]);
                    setPage(1);
                  }}
                  className={`px-4 py-1.5 text-[13px] font-medium border-r border-neutral-300 transition-colors tabular-nums ${
                    activeFeedTab === 'pending'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  Pending ({tabCounts.pending})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFeedTab('posted');
                    setSelectedIds([]);
                    setPage(1);
                  }}
                  className={`px-4 py-1.5 text-[13px] font-medium border-r border-neutral-300 transition-colors tabular-nums ${
                    activeFeedTab === 'posted'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  Posted ({tabCounts.posted})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFeedTab('excluded');
                    setSelectedIds([]);
                    setPage(1);
                  }}
                  className={`px-4 py-1.5 text-[13px] font-medium transition-colors tabular-nums ${
                    activeFeedTab === 'excluded'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  Excluded ({tabCounts.excluded})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[13px]">
                <button
                  type="button"
                  onClick={() => applyRulesToPendingFeed()}
                  className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:text-emerald-900"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Apply bank rules</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHowItWorksOpen(true)}
                  className="font-medium text-neutral-700 hover:text-neutral-950"
                >
                  Tutorial
                </button>
                <Link
                  href={`/bank-register?account=${encodeURIComponent(activeBank.accountName)}`}
                  className="font-medium text-emerald-700 hover:text-emerald-900"
                >
                  Go to bank register
                </Link>
              </div>
            </div>

            {/* Batch Selection Bar */}
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-2.5 text-[13px]">
                <span className="font-medium text-neutral-900 tabular-nums">
                  {selectedIds.length} transaction(s) selected
                </span>
                <div className="flex items-center gap-2">
                  {activeFeedTab === 'pending' && (
                    <button
                      type="button"
                      onClick={() => {
                        batchBankFeedAction(selectedIds, 'post');
                        setSelectedIds([]);
                      }}
                      className="h-8 rounded-lg bg-emerald-800 px-3 text-[12px] font-medium text-white hover:bg-emerald-900"
                    >
                      Post selected
                    </button>
                  )}
                  {activeFeedTab !== 'excluded' ? (
                    <button
                      type="button"
                      onClick={() => {
                        batchBankFeedAction(selectedIds, 'exclude');
                        setSelectedIds([]);
                      }}
                      className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      Exclude selected
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        batchBankFeedAction(selectedIds, 'restore');
                        setSelectedIds([]);
                      }}
                      className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      Restore to Pending
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Table Card */}
            <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50/70 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={txSearch}
                      onChange={(e) => {
                        setTxSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search"
                      className="h-8 w-52 rounded-lg border border-neutral-300 bg-white pl-8 pr-3 text-[12.5px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>

                  <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] text-neutral-700">
                    <Calendar className="h-3.5 w-3.5 text-neutral-500" />
                    <span>All dates</span>
                  </span>

                  <select
                    value={txTypeFilter}
                    onChange={(e) => {
                      setTxTypeFilter(
                        e.target.value as 'all' | 'spent' | 'received' | 'match'
                      );
                      setPage(1);
                    }}
                    aria-label="Filter transactions"
                    className="h-8 rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-800 focus:border-emerald-700 focus:outline-none"
                  >
                    <option value="all">All transactions ({visibleTxs.length})</option>
                    <option value="spent">Spent only</option>
                    <option value="received">Received only</option>
                    <option value="match">Matches found</option>
                  </select>
                </div>

                <div className="relative flex items-center gap-2 text-[12px] text-neutral-600 tabular-nums">
                  <span>
                    {visibleTxs.length === 0
                      ? '0-0 of 0'
                      : `${(safePage - 1) * pageSize + 1}-${Math.min(
                          safePage * pageSize,
                          visibleTxs.length
                        )} of ${visibleTxs.length}`}
                  </span>
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span>
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    title="Print"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen((v) => !v)}
                    title="Grid settings"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                  >
                    <Settings className="h-3.5 w-3.5" />
                  </button>

                  {settingsOpen && (
                    <div className="absolute right-0 top-9 z-30 w-48 rounded-lg border border-neutral-200 bg-white p-2 shadow-lg">
                      <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50">
                        <input
                          type="checkbox"
                          checked={compactRows}
                          onChange={(e) => setCompactRows(e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-neutral-300 text-emerald-700"
                        />
                        <span>Compact row height</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* Grid Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    <tr>
                      <th className="w-10 px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={allOnPageSelected}
                          onChange={toggleSelectAll}
                          aria-label="Select all transactions"
                          className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                        />
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSortAsc((v) => !v)}
                          className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                        >
                          <span>Date</span>
                          <ChevronDown
                            className={`h-3 w-3 transition-transform ${
                              sortAsc ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </th>
                      <th className="px-4 py-3">Bank Description</th>
                      <th className="px-4 py-3 text-right">Spent</th>
                      <th className="px-4 py-3 text-right">Received</th>
                      <th className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-2">
                          <Paperclip className="h-3.5 w-3.5" />
                          <MessageSquare className="h-3.5 w-3.5" />
                        </span>
                      </th>
                      <th className="px-4 py-3">From/To</th>
                      <th className="px-4 py-3">Match/Categorize</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {paginatedTxs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-4 py-12 text-center text-[13px] text-neutral-500"
                        >
                          No {activeFeedTab} transactions in {activeBank.accountName}.
                        </td>
                      </tr>
                    ) : (
                      paginatedTxs.map((tx) => {
                        const isSelected = selectedIds.includes(tx.id);
                        return (
                          <tr
                            key={tx.id}
                            className={`transition-colors ${
                              tx.isDuplicateCandidate ? 'opacity-65' : ''
                            } ${
                              isSelected
                                ? 'bg-emerald-50/40'
                                : 'bg-white hover:bg-neutral-50/70'
                            }`}
                          >
                            <td className={`px-4 ${cellPad} text-center`}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() =>
                                  setSelectedIds((prev) =>
                                    prev.includes(tx.id)
                                      ? prev.filter((id) => id !== tx.id)
                                      : [...prev, tx.id]
                                  )
                                }
                                aria-label={`Select ${tx.description}`}
                                className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                              />
                            </td>

                            <td
                              className={`px-4 ${cellPad} whitespace-nowrap text-neutral-800 tabular-nums`}
                            >
                              {tx.date}
                            </td>

                            <td className={`px-4 ${cellPad}`}>
                              <div className="font-medium text-neutral-950">
                                {tx.description}
                              </div>
                              {tx.matchedRuleName && (
                                <div className="mt-0.5 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-medium text-emerald-800">
                                  <SlidersHorizontal className="h-2.5 w-2.5" />
                                  <span>Rule: {tx.matchedRuleName}</span>
                                </div>
                              )}
                            </td>

                            <td
                              className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-neutral-950 tabular-nums`}
                            >
                              {tx.spent > 0 ? fmtMoney(tx.spent) : ''}
                            </td>

                            <td
                              className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-emerald-800 tabular-nums`}
                            >
                              {tx.received > 0 ? fmtMoney(tx.received) : ''}
                            </td>

                            <td className={`px-4 ${cellPad} text-center`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNoteTx(tx);
                                  setNoteMemoDraft(tx.memo || '');
                                }}
                                title={tx.memo || 'Add memo or attachment'}
                                className="inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <MessageSquare
                                  className={`h-3.5 w-3.5 ${
                                    tx.memo ? 'text-emerald-700' : ''
                                  }`}
                                />
                              </button>
                            </td>

                            <td className={`px-4 ${cellPad}`}>
                              <select
                                value={tx.fromTo}
                                onChange={(e) =>
                                  updateBankFeedTx(tx.id, { fromTo: e.target.value })
                                }
                                aria-label={`Payee for ${tx.description}`}
                                className="h-8 w-40 rounded border border-neutral-200 bg-white px-2 text-[12.5px] text-neutral-800 focus:border-emerald-700 focus:outline-none"
                              >
                                <option value="">
                                  {tx.received > 0 ? 'Select customer' : 'Select vendor'}
                                </option>
                                {payeeOptions.map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td className={`px-4 ${cellPad}`}>
                              {tx.txType === 'Match' && tx.matchedLabel ? (
                                <div className="space-y-0.5">
                                  <div className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-900">
                                    <Diamond className="h-3 w-3 text-emerald-700" />
                                    <span>{tx.matchedLabel}</span>
                                  </div>
                                  {tx.matchedSubtext && (
                                    <div className="text-[11px] text-neutral-500 tabular-nums">
                                      {tx.matchedSubtext}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <select
                                  value={tx.category}
                                  onChange={(e) =>
                                    updateBankFeedTx(tx.id, { category: e.target.value })
                                  }
                                  aria-label={`Category for ${tx.description}`}
                                  className="h-8 w-44 rounded border border-neutral-200 bg-white px-2 text-[12.5px] text-neutral-800 focus:border-emerald-700 focus:outline-none"
                                >
                                  <option value="">Select category</option>
                                  {categoryOptions.map((c) => (
                                    <option key={c} value={c}>
                                      {c}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>

                            <td
                              className={`relative px-4 ${cellPad} whitespace-nowrap text-right`}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                {activeFeedTab === 'pending' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBankFeedTx(tx.id, {
                                          txType: 'Match',
                                          matchedLabel:
                                            tx.matchedLabel || `Matched · ${tx.date}`,
                                          matchedSubtext:
                                            tx.spent > 0
                                              ? `-${fmtMoney(tx.spent)}`
                                              : fmtMoney(tx.received),
                                        })
                                      }
                                      className="h-7 rounded border border-neutral-300 bg-white px-2 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                                    >
                                      Match
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBankFeedTx(tx.id, {
                                          txType:
                                            tx.received > 0 ? 'Deposit' : 'Expense',
                                        })
                                      }
                                      className="h-7 rounded border border-neutral-300 bg-white px-2 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                                    >
                                      Categorize
                                    </button>
                                    <div className="relative inline-flex">
                                      <button
                                        type="button"
                                        onClick={() => postBankFeedTx(tx.id)}
                                        className="h-7 rounded-l border border-emerald-800 bg-emerald-800 px-2.5 text-[12px] font-medium text-white hover:bg-emerald-900"
                                      >
                                        {tx.txType === 'Match' ? 'Match' : 'Post'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setOpenRowMenuId((curr) =>
                                            curr === tx.id ? null : tx.id
                                          )
                                        }
                                        aria-label="More row actions"
                                        className="inline-flex h-7 items-center rounded-r border border-l-0 border-emerald-800 bg-emerald-800 px-1.5 text-white hover:bg-emerald-900"
                                      >
                                        <ChevronDown className="h-3 w-3" />
                                      </button>
                                      {openRowMenuId === tx.id && (
                                        <div className="absolute right-0 top-8 z-30 w-36 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-lg">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setOpenRowMenuId(null);
                                              excludeBankFeedTx(tx.id);
                                            }}
                                            className="block w-full px-3 py-1.5 text-[12px] text-neutral-800 hover:bg-neutral-50"
                                          >
                                            Exclude
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </>
                                ) : activeFeedTab === 'posted' ? (
                                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700">
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Posted</span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => excludeBankFeedTx(tx.id)}
                                    className="h-7 rounded border border-neutral-300 bg-white px-2.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                                  >
                                    Undo
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STEP 2 MODAL: CONNECT BANK OR CREDIT CARD */}
      <AnimatePresence>
        {connectModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setConnectModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <h2 className="text-[17px] font-semibold text-neutral-950">
                  Connect a bank or credit card
                </h2>
                <button
                  type="button"
                  onClick={() => setConnectModalOpen(false)}
                  aria-label="Close connect bank modal"
                  className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-8">
                <div className="mx-auto max-w-2xl space-y-6">
                  {pendingBankChoice ? (
                    <form onSubmit={handleConfirmConnectBank} className="space-y-5">
                      <button
                        type="button"
                        onClick={() => setPendingBankChoice(null)}
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-600 hover:text-neutral-950"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Choose a different institution</span>
                      </button>

                      <div>
                        <h3 className="text-xl font-semibold text-neutral-950">
                          Connect {pendingBankChoice.name}
                        </h3>
                        <p className="mt-1 text-[13px] text-neutral-500">
                          Name the ledger account and set the opening bank feed balance.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-[12.5px] font-medium text-neutral-800 mb-1.5">
                            Account name
                          </label>
                          <input
                            type="text"
                            value={newAccountNickname}
                            onChange={(e) => setNewAccountNickname(e.target.value)}
                            placeholder={`${pendingBankChoice.name} Checking`}
                            className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[12.5px] font-medium text-neutral-800 mb-1.5">
                            Current bank balance
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={newAccountBalance}
                            onChange={(e) => setNewAccountBalance(e.target.value)}
                            className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums focus:border-emerald-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setPendingBankChoice(null)}
                          className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          className="h-9 rounded-lg bg-emerald-800 px-5 text-[13px] font-medium text-white hover:bg-emerald-900"
                        >
                          Connect &amp; import feed
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div>
                        <h3 className="text-2xl font-semibold tracking-tight text-neutral-950">
                          Let&apos;s get a picture of your profits
                        </h3>
                        <p className="mt-1 text-[13.5px] text-neutral-600">
                          Connect your bank or credit card to bring in your transactions.
                        </p>
                      </div>

                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                        <input
                          type="text"
                          value={bankSearch}
                          onChange={(e) => setBankSearch(e.target.value)}
                          placeholder="Search by name or sign-in URL"
                          className="h-11 w-full rounded-lg border border-neutral-300 bg-white pl-10 pr-4 text-[14px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        {filteredBanks.map((bank) => (
                          <button
                            key={bank.id}
                            type="button"
                            onClick={() => {
                              setPendingBankChoice({ name: bank.name, code: bank.code });
                              setNewAccountNickname(`${bank.name} Business`);
                            }}
                            className="flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-4 text-left transition-shadow hover:border-neutral-400 hover:shadow-sm"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-900 bg-neutral-50 text-[11px] font-bold text-neutral-900">
                              {bank.code}
                            </div>
                            <div>
                              <div className="text-[14.5px] font-medium text-neutral-950">
                                {bank.name}
                              </div>
                              <div className="text-[11.5px] text-neutral-500">
                                {bank.url}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CSV Upload Modal */}
      <AnimatePresence>
        {uploadModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setUploadModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Upload bank transactions ({activeBank.accountName})
                </h3>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleImportCsvSubmit} className="space-y-3">
                <p className="text-[12.5px] text-neutral-500">
                  Paste CSV rows with columns: Date, Description, Spent, Received.
                </p>
                <textarea
                  rows={5}
                  value={uploadCsvText}
                  onChange={(e) => setUploadCsvText(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white p-3 font-mono text-[12px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(false)}
                    className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    Upload to Pending
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Memo / Attachment Editor Modal */}
      <AnimatePresence>
        {editingNoteTx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setEditingNoteTx(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Add memo — {editingNoteTx.description}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingNoteTx(null)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={3}
                value={noteMemoDraft}
                onChange={(e) => setNoteMemoDraft(e.target.value)}
                placeholder="Add audit note or receipt reference..."
                className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNoteTx(null)}
                  className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateBankFeedTx(editingNoteTx.id, { memo: noteMemoDraft });
                    setEditingNoteTx(null);
                    showToast('Saved transaction memo');
                  }}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  Save memo
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tutorial / Feedback Modal */}
      <AnimatePresence>
        {(howItWorksOpen || feedbackOpen) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => {
              setHowItWorksOpen(false);
              setFeedbackOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  {howItWorksOpen
                    ? 'How Bank Feeds Work'
                    : 'Share Bank Feed Feedback'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setHowItWorksOpen(false);
                    setFeedbackOpen(false);
                  }}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {howItWorksOpen ? (
                <div className="space-y-2 text-[13px] text-neutral-600">
                  <p>
                    1. Connect any bank or credit card institution to stream daily feed lines into Pending.
                  </p>
                  <p>
                    2. Review suggested matches or assign a payee and category—or automate with Bank Rules.
                  </p>
                  <p>
                    3. Post lines to update your Bank Register and Chart of Accounts balances immediately.
                  </p>
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share feedback on bank matching or feed connections..."
                  className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                />
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (feedbackOpen) {
                      setFeedbackText('');
                      showToast('Feedback submitted');
                    }
                    setHowItWorksOpen(false);
                    setFeedbackOpen(false);
                  }}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  {howItWorksOpen ? 'Got it' : 'Submit'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
