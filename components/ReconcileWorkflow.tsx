'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  Filter,
  HelpCircle,
  History,
  Maximize2,
  Minimize2,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkspace, type BankRegisterTxRecord } from '@/components/WorkspaceContext';

type ViewMode = 'reconcile' | 'summary' | 'history';

function fmtCurrency(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function ReconcileWorkflow() {
  const searchParams = useSearchParams();
  const initialAccountParam = searchParams.get('account') || '';

  const {
    chartAccounts,
    bankRegisterTxs,
    reconciliations,
    saveReconciliation,
    showToast,
  } = useWorkspace();

  const reconcilableAccounts = useMemo(() => {
    const filtered = chartAccounts.filter(
      (a) => a.status === 'Active' && a.statementBadge === 'BAL'
    );
    const hasCheckingInCoa = filtered.some((a) => a.name === 'Checking');
    const hasCheckingTxs = bankRegisterTxs.some((t) => t.accountName === 'Checking');
    const base =
      !hasCheckingInCoa && hasCheckingTxs
        ? [
            {
              id: 'rec-checking-register',
              name: 'Checking',
              accountType: 'Bank',
              detailType: 'Checking',
              statementBadge: 'BAL' as const,
              workspaceBalance: 605854.36,
              bankBalance: 0,
              isSubaccount: false,
              status: 'Active' as const,
            },
            ...filtered,
          ]
        : filtered;
    return base.length > 0 ? base : chartAccounts;
  }, [chartAccounts, bankRegisterTxs]);

  const defaultAccount = useMemo(() => {
    if (
      initialAccountParam &&
      reconcilableAccounts.some((a) => a.name === initialAccountParam)
    ) {
      return initialAccountParam;
    }
    const checking = reconcilableAccounts.find((a) => a.name === 'Checking');
    return checking ? checking.name : reconcilableAccounts[0]?.name || 'Cash';
  }, [initialAccountParam, reconcilableAccounts]);

  const expenseAccounts = useMemo(
    () =>
      chartAccounts.filter(
        (a) =>
          a.status === 'Active' &&
          (a.accountType === 'Expenses' ||
            a.accountType === 'Other Expense' ||
            a.accountType === 'Cost of Goods Sold')
      ),
    [chartAccounts]
  );

  const incomeAccounts = useMemo(
    () =>
      chartAccounts.filter(
        (a) =>
          a.status === 'Active' &&
          (a.accountType === 'Income' || a.accountType === 'Other Income')
      ),
    [chartAccounts]
  );

  const [viewMode, setViewMode] = useState<ViewMode>('reconcile');
  const [selectedAccount, setSelectedAccount] = useState<string>(defaultAccount);
  const [historyAccountFilter, setHistoryAccountFilter] = useState<string>('All');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Setup state
  const latestRecForAccount = useMemo(() => {
    return (
      reconciliations.find((r) => r.accountName === selectedAccount) || null
    );
  }, [reconciliations, selectedAccount]);

  const computedBeginningBalance = latestRecForAccount
    ? latestRecForAccount.endingBalance
    : 0;

  const [endingBalanceInput, setEndingBalanceInput] = useState<string>('605854.36');
  const [endingDateInput, setEndingDateInput] = useState<string>('2019-01-31');

  const [serviceChargeDate, setServiceChargeDate] = useState<string>('2019-01-31');
  const [serviceChargeInput, setServiceChargeInput] = useState<string>('');
  const [serviceChargeAccount, setServiceChargeAccount] = useState<string>('Office expenses');

  const [interestDate, setInterestDate] = useState<string>('2019-01-31');
  const [interestInput, setInterestInput] = useState<string>('');
  const [interestAccount, setInterestAccount] = useState<string>('Interest income');

  // Worksheet state
  const [worksheetActive, setWorksheetActive] = useState(false);
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'payments' | 'deposits'>('all');
  const [txSearch, setTxSearch] = useState('');
  const [clearedIds, setClearedIds] = useState<string[]>([]);

  // Modals
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const activeAccountMeta = useMemo(
    () => chartAccounts.find((a) => a.name === selectedAccount) || null,
    [chartAccounts, selectedAccount]
  );

  const accountRegisterTxs = useMemo(() => {
    return bankRegisterTxs.filter((t) => t.accountName === selectedAccount);
  }, [bankRegisterTxs, selectedAccount]);

  const unclearedTxs = useMemo(() => {
    return accountRegisterTxs.filter((t) => t.reconcileStatus !== 'R');
  }, [accountRegisterTxs]);

  const filteredWorksheetTxs = useMemo(() => {
    return unclearedTxs.filter((tx) => {
      if (txTypeFilter === 'payments' && tx.payment <= 0) return false;
      if (txTypeFilter === 'deposits' && tx.deposit <= 0) return false;
      if (txSearch.trim()) {
        const q = txSearch.toLowerCase();
        const hay = `${tx.date} ${tx.payee} ${tx.accountCategory} ${tx.refNo} ${tx.memo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unclearedTxs, txTypeFilter, txSearch]);

  const parsedEndingBalance = Number(endingBalanceInput) || 0;
  const parsedServiceCharge = Number(serviceChargeInput) || 0;
  const parsedInterest = Number(interestInput) || 0;

  const clearedSummary = useMemo(() => {
    const clearedSet = new Set(clearedIds);
    let paymentsTotal = 0;
    let depositsTotal = 0;
    let paymentsCount = 0;
    let depositsCount = 0;

    accountRegisterTxs.forEach((tx) => {
      if (clearedSet.has(tx.id)) {
        if (tx.payment > 0) {
          paymentsTotal += tx.payment;
          paymentsCount += 1;
        }
        if (tx.deposit > 0) {
          depositsTotal += tx.deposit;
          depositsCount += 1;
        }
      }
    });

    const clearedBalance =
      computedBeginningBalance +
      depositsTotal -
      paymentsTotal -
      parsedServiceCharge +
      parsedInterest;

    const difference = Number((parsedEndingBalance - clearedBalance).toFixed(2));

    return {
      paymentsTotal,
      depositsTotal,
      paymentsCount,
      depositsCount,
      clearedBalance,
      difference,
    };
  }, [
    accountRegisterTxs,
    clearedIds,
    computedBeginningBalance,
    parsedEndingBalance,
    parsedServiceCharge,
    parsedInterest,
  ]);

  const handleAccountChange = (nextName: string) => {
    setSelectedAccount(nextName);
    setWorksheetActive(false);
    setClearedIds([]);
    const rec = reconciliations.find((r) => r.accountName === nextName);
    const acct = chartAccounts.find((c) => c.name === nextName);
    if (acct && acct.workspaceBalance !== null) {
      setEndingBalanceInput(acct.workspaceBalance.toFixed(2));
    } else if (rec) {
      setEndingBalanceInput(rec.endingBalance.toFixed(2));
    } else {
      setEndingBalanceInput('0.00');
    }
  };

  const handleStartReconciling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!endingDateInput) {
      showToast('Enter a statement ending date to begin.');
      return;
    }
    const preCleared = unclearedTxs
      .filter((t) => t.reconcileStatus === 'C')
      .map((t) => t.id);
    setClearedIds(preCleared);
    setWorksheetActive(true);
    setViewMode('reconcile');
  };

  const toggleTxCleared = (txId: string) => {
    setClearedIds((prev) =>
      prev.includes(txId) ? prev.filter((id) => id !== txId) : [...prev, txId]
    );
  };

  const formatMmDdYyyy = (isoOrStr: string) => {
    if (!isoOrStr) return '';
    if (isoOrStr.includes('/')) return isoOrStr;
    const parts = isoOrStr.split('-');
    if (parts.length !== 3) return isoOrStr;
    return `${parts[1]}/${parts[2]}/${parts[0]}`;
  };

  const handleFinishReconciliation = () => {
    if (Math.abs(clearedSummary.difference) > 0.009) {
      showToast(
        `Difference is ${fmtCurrency(clearedSummary.difference)}. Adjust cleared items or ending balance to $0.00 before finishing.`
      );
      return;
    }

    saveReconciliation({
      accountName: selectedAccount,
      statementEndingDate: formatMmDdYyyy(endingDateInput),
      beginningBalance: computedBeginningBalance,
      endingBalance: parsedEndingBalance,
      clearedTxIds: clearedIds,
      serviceCharge: parsedServiceCharge,
      serviceChargeDate: formatMmDdYyyy(serviceChargeDate),
      serviceChargeAccount,
      interestEarned: parsedInterest,
      interestEarnedDate: formatMmDdYyyy(interestDate),
      interestEarnedAccount: interestAccount,
    });

    setWorksheetActive(false);
    setClearedIds([]);
    setServiceChargeInput('');
    setInterestInput('');
    setViewMode('history');
  };

  const summaryRows = useMemo(() => {
    return reconcilableAccounts.map((acc) => {
      const accRecs = reconciliations.filter((r) => r.accountName === acc.name);
      const latestRec = accRecs[0] || null;
      const txs = bankRegisterTxs.filter((t) => t.accountName === acc.name);
      const uncleared = txs.filter((t) => t.reconcileStatus !== 'R').length;
      return {
        account: acc,
        latestRec,
        unclearedCount: uncleared,
        totalTxCount: txs.length,
      };
    });
  }, [reconcilableAccounts, reconciliations, bankRegisterTxs]);

  const filteredHistory = useMemo(() => {
    if (historyAccountFilter === 'All') return reconciliations;
    return reconciliations.filter((r) => r.accountName === historyAccountFilter);
  }, [reconciliations, historyAccountFilter]);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-40 overflow-y-auto bg-white'
          : 'min-h-full bg-white'
      }
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-6">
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
            <span className="font-medium text-neutral-900">Reconcile</span>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Reconcile
              </h1>
              <p className="mt-1 text-[13px] text-neutral-500">
                Match your workspace register against your bank or credit card statement.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setLearnMoreOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50"
              >
                <HelpCircle className="h-3.5 w-3.5 text-neutral-500" />
                <span>Learn more</span>
              </button>

              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                title="Reconciliation report preview"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
              >
                <BarChart3 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                title={isFullscreen ? 'Exit full screen' : 'Expand full screen'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>

              <div className="hidden h-5 w-px bg-neutral-200 sm:block" />

              <Link
                href="/chart-of-accounts"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-emerald-700 hover:bg-emerald-50/50"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Chart of accounts</span>
              </Link>

              <Link
                href={`/bank-register?account=${encodeURIComponent(selectedAccount)}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-emerald-700 hover:bg-emerald-50/50"
              >
                <span>Register</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('reconcile')}
                  className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors ${
                    viewMode === 'reconcile'
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Reconcile
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('summary')}
                  className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors ${
                    viewMode === 'summary'
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  Summary
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('history')}
                  className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors ${
                    viewMode === 'history'
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  History by account
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* VIEW 1: RECONCILE SETUP OR LIVE WORKSHEET */}
        {viewMode === 'reconcile' && !worksheetActive && (
          <form onSubmit={handleStartReconciling} className="space-y-6">
            <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-xs space-y-8">
              {/* Step 1: Account selector */}
              <div className="space-y-3">
                <h2 className="text-[15px] font-semibold text-neutral-900">
                  Which account do you want to reconcile?
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end">
                  <div>
                    <label
                      htmlFor="reconcile-account-select"
                      className="block text-[12.5px] font-medium text-neutral-700 mb-1.5"
                    >
                      Account
                    </label>
                    <select
                      id="reconcile-account-select"
                      value={selectedAccount}
                      onChange={(e) => handleAccountChange(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    >
                      {reconcilableAccounts.map((acc) => (
                        <option key={acc.id} value={acc.name}>
                          {acc.name} ({acc.accountType})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                      Workspace Balance
                    </div>
                    <div className="mt-0.5 text-[15px] font-semibold text-neutral-950 tabular-nums">
                      {activeAccountMeta && activeAccountMeta.workspaceBalance !== null
                        ? fmtCurrency(activeAccountMeta.workspaceBalance)
                        : '$0.00'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                      Last Statement Reconciled
                    </div>
                    <div className="mt-0.5 text-[14px] font-medium text-neutral-900 tabular-nums">
                      {latestRecForAccount
                        ? `${latestRecForAccount.statementEndingDate} (${fmtCurrency(latestRecForAccount.endingBalance)})`
                        : 'No prior reconciliation'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-neutral-200" />

              {/* Step 2: Statement info */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-neutral-900">
                    Add the following information<span className="text-rose-600">*</span>
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-neutral-500">
                    Enter the ending balance and ending date shown on your bank statement.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-700 mb-1.5">
                      Beginning balance
                    </label>
                    <div className="flex h-9 items-center rounded-lg border border-neutral-200 bg-neutral-50/50 px-3 text-[13.5px] font-semibold text-neutral-900 tabular-nums">
                      {fmtCurrency(computedBeginningBalance)}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reconcile-ending-balance"
                      className="block text-[12.5px] font-medium text-neutral-700 mb-1.5"
                    >
                      Ending balance<span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reconcile-ending-balance"
                      type="number"
                      step="0.01"
                      required
                      value={endingBalanceInput}
                      onChange={(e) => setEndingBalanceInput(e.target.value)}
                      placeholder="0.00"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13.5px] font-medium text-neutral-950 tabular-nums focus:border-emerald-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reconcile-ending-date"
                      className="block text-[12.5px] font-medium text-neutral-700 mb-1.5"
                    >
                      Ending date<span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reconcile-ending-date"
                      type="date"
                      required
                      value={endingDateInput}
                      onChange={(e) => setEndingDateInput(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-neutral-200" />

              {/* Step 3: Optional Service Charge / Interest Earned */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-neutral-900">
                    Enter the service charge or interest earned, if necessary
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-neutral-500">
                    Optional statement fees or interest will be automatically posted to the register upon completion.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-700 mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      value={serviceChargeDate}
                      onChange={(e) => setServiceChargeDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-700 mb-1.5">
                      Service charge
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={serviceChargeInput}
                      onChange={(e) => setServiceChargeInput(e.target.value)}
                      placeholder="0.00"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-700 mb-1.5">
                      Expense account
                    </label>
                    <select
                      value={serviceChargeAccount}
                      onChange={(e) => setServiceChargeAccount(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    >
                      {expenseAccounts.map((acc) => (
                        <option key={acc.id} value={acc.name}>
                          {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-700 mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      value={interestDate}
                      onChange={(e) => setInterestDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-700 mb-1.5">
                      Interest earned
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={interestInput}
                      onChange={(e) => setInterestInput(e.target.value)}
                      placeholder="0.00"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-medium text-neutral-700 mb-1.5">
                      Income account
                    </label>
                    <select
                      value={interestAccount}
                      onChange={(e) => setInterestAccount(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    >
                      {incomeAccounts.map((acc) => (
                        <option key={acc.id} value={acc.name}>
                          {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-5">
                <div className="text-[12.5px] text-neutral-500">
                  {unclearedTxs.length} uncleared register{' '}
                  {unclearedTxs.length === 1 ? 'transaction' : 'transactions'} ready to review in{' '}
                  <span className="font-medium text-neutral-900">{selectedAccount}</span>.
                </div>

                <div className="flex items-center gap-3">
                  <Link
                    href={`/bank-register?account=${encodeURIComponent(selectedAccount)}`}
                    className="inline-flex h-9 items-center rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Open Bank Register
                  </Link>
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-800 px-5 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    <span>Start reconciling</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* VIEW 1B: LIVE WORKSHEET */}
        {viewMode === 'reconcile' && worksheetActive && (
          <div className="space-y-5">
            {/* Live Equation Summary Strip */}
            <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setWorksheetActive(false)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Edit info</span>
                  </button>
                  <div>
                    <h2 className="text-[15px] font-semibold text-neutral-950">
                      Reconciling {selectedAccount}
                    </h2>
                    <p className="text-[12px] text-neutral-500">
                      Statement ending date {formatMmDdYyyy(endingDateInput)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => showToast('Reconciliation progress saved for later')}
                    className="inline-flex h-9 items-center rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Save for later
                  </button>
                  <button
                    type="button"
                    onClick={handleFinishReconciliation}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-5 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Finish now</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-lg border border-neutral-200 bg-white p-3">
                  <div className="text-[11px] font-medium text-neutral-500">
                    Statement Ending Balance
                  </div>
                  <div className="mt-1 text-[16px] font-semibold text-neutral-950 tabular-nums">
                    {fmtCurrency(parsedEndingBalance)}
                  </div>
                </div>

                <div className="rounded-lg border border-neutral-200 bg-white p-3">
                  <div className="text-[11px] font-medium text-neutral-500">
                    Beginning Balance
                  </div>
                  <div className="mt-1 text-[16px] font-semibold text-neutral-900 tabular-nums">
                    {fmtCurrency(computedBeginningBalance)}
                  </div>
                </div>

                <div className="rounded-lg border border-neutral-200 bg-white p-3">
                  <div className="text-[11px] font-medium text-neutral-500">
                    {clearedSummary.paymentsCount} Payments Cleared
                  </div>
                  <div className="mt-1 text-[16px] font-semibold text-neutral-900 tabular-nums">
                    -{fmtCurrency(clearedSummary.paymentsTotal + parsedServiceCharge)}
                  </div>
                </div>

                <div className="rounded-lg border border-neutral-200 bg-white p-3">
                  <div className="text-[11px] font-medium text-neutral-500">
                    {clearedSummary.depositsCount} Deposits Cleared
                  </div>
                  <div className="mt-1 text-[16px] font-semibold text-neutral-900 tabular-nums">
                    +{fmtCurrency(clearedSummary.depositsTotal + parsedInterest)}
                  </div>
                </div>

                <div className="rounded-lg border border-neutral-200 bg-white p-3">
                  <div className="text-[11px] font-medium text-neutral-500">
                    Cleared Balance
                  </div>
                  <div className="mt-1 text-[16px] font-semibold text-neutral-950 tabular-nums">
                    {fmtCurrency(clearedSummary.clearedBalance)}
                  </div>
                </div>

                <div
                  className={`rounded-lg border p-3 ${
                    Math.abs(clearedSummary.difference) < 0.01
                      ? 'border-emerald-300 bg-emerald-50/60'
                      : 'border-amber-300 bg-amber-50/50'
                  }`}
                >
                  <div className="text-[11px] font-medium text-neutral-600">
                    Difference
                  </div>
                  <div
                    className={`mt-1 text-[16px] font-bold tabular-nums ${
                      Math.abs(clearedSummary.difference) < 0.01
                        ? 'text-emerald-800'
                        : 'text-amber-800'
                    }`}
                  >
                    {fmtCurrency(clearedSummary.difference)}
                  </div>
                </div>
              </div>
            </div>

            {/* Transactions Worksheet Table */}
            <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-neutral-200 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5">
                    {(['all', 'payments', 'deposits'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTxTypeFilter(t)}
                        className={`rounded-md px-3 py-1 text-[12px] font-medium capitalize ${
                          txTypeFilter === t
                            ? 'bg-neutral-900 text-white'
                            : 'text-neutral-600 hover:text-neutral-900'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                      placeholder="Filter payee, account, memo..."
                      className="h-8 w-56 rounded-lg border border-neutral-200 bg-white pl-8 pr-3 text-[12.5px] text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => setClearedIds(unclearedTxs.map((t) => t.id))}
                    className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Select all ({unclearedTxs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setClearedIds([])}
                    className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Clear selection
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-neutral-200 bg-white text-[11.5px] font-semibold uppercase tracking-wide text-neutral-500">
                    <tr>
                      <th className="w-12 px-4 py-3 text-center">Clear</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Ref No.</th>
                      <th className="px-4 py-3">Payee</th>
                      <th className="px-4 py-3">Account</th>
                      <th className="px-4 py-3">Memo</th>
                      <th className="px-4 py-3 text-right">Payment</th>
                      <th className="px-4 py-3 text-right">Deposit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {filteredWorksheetTxs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-4 py-10 text-center text-[13px] text-neutral-500"
                        >
                          No uncleared transactions match the current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredWorksheetTxs.map((tx: BankRegisterTxRecord) => {
                        const isChecked = clearedIds.includes(tx.id);
                        return (
                          <tr
                            key={tx.id}
                            onClick={() => toggleTxCleared(tx.id)}
                            className={`cursor-pointer transition-colors ${
                              isChecked ? 'bg-emerald-50/40' : 'bg-white hover:bg-neutral-50/70'
                            }`}
                          >
                            <td className="px-4 py-3 text-center">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleTxCleared(tx.id)}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`Clear ${tx.payee || tx.txType}`}
                                className="h-4 w-4 rounded border-neutral-300 text-emerald-700 focus:ring-emerald-600"
                              />
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-neutral-700 tabular-nums">
                              {tx.date}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-neutral-700">
                              {tx.txType}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-neutral-500 tabular-nums">
                              {tx.refNo || '—'}
                            </td>
                            <td className="px-4 py-3 font-medium text-neutral-900">
                              {tx.payee || '—'}
                            </td>
                            <td className="px-4 py-3 text-neutral-600">
                              {tx.accountCategory}
                            </td>
                            <td className="px-4 py-3 text-neutral-500">
                              {tx.memo || tx.className || '—'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-neutral-900 tabular-nums">
                              {tx.payment > 0 ? fmtCurrency(tx.payment) : '—'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-emerald-700 tabular-nums">
                              {tx.deposit > 0 ? fmtCurrency(tx.deposit) : '—'}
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

        {/* VIEW 2: SUMMARY */}
        {viewMode === 'summary' && (
          <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-6 py-4">
              <div>
                <h2 className="text-[15px] font-semibold text-neutral-950">
                  Reconciliation Summary by Account
                </h2>
                <p className="mt-0.5 text-[12.5px] text-neutral-500">
                  Review last reconciled dates, statement balances, and pending uncleared items across balance sheet accounts.
                </p>
              </div>
              <Link
                href="/chart-of-accounts"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Manage Chart of Accounts</span>
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-white text-[11.5px] font-semibold uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th className="px-5 py-3">Account</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Last Reconciled</th>
                    <th className="px-5 py-3 text-right">Last Reconciled Balance</th>
                    <th className="px-5 py-3 text-right">Uncleared Items</th>
                    <th className="px-5 py-3 text-right">Workspace Balance</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {summaryRows.map(({ account, latestRec, unclearedCount }) => (
                    <tr key={account.id} className="hover:bg-neutral-50/70">
                      <td className="px-5 py-3 font-medium text-neutral-950">
                        {account.name}
                      </td>
                      <td className="px-5 py-3 text-neutral-600">{account.accountType}</td>
                      <td className="px-5 py-3 text-neutral-700 tabular-nums">
                        {latestRec ? latestRec.statementEndingDate : 'Never'}
                      </td>
                      <td className="px-5 py-3 text-right font-medium text-neutral-900 tabular-nums">
                        {latestRec ? fmtCurrency(latestRec.endingBalance) : '—'}
                      </td>
                      <td className="px-5 py-3 text-right text-neutral-700 tabular-nums">
                        {unclearedCount}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-neutral-950 tabular-nums">
                        {account.workspaceBalance !== null
                          ? fmtCurrency(account.workspaceBalance)
                          : '$0.00'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/bank-register?account=${encodeURIComponent(account.name)}`}
                            className="text-[12.5px] font-medium text-neutral-700 hover:text-neutral-950"
                          >
                            Register
                          </Link>
                          <span className="text-neutral-300">|</span>
                          <button
                            type="button"
                            onClick={() => {
                              handleAccountChange(account.name);
                              setViewMode('reconcile');
                            }}
                            className="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
                          >
                            Reconcile
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VIEW 3: HISTORY BY ACCOUNT */}
        {viewMode === 'history' && (
          <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-neutral-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <History className="h-4 w-4 text-neutral-500" />
                <div>
                  <h2 className="text-[15px] font-semibold text-neutral-950">
                    Reconciliation History by Account
                  </h2>
                  <p className="text-[12px] text-neutral-500">
                    Audit trail of completed statement reconciliations.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-neutral-400" />
                <select
                  value={historyAccountFilter}
                  onChange={(e) => setHistoryAccountFilter(e.target.value)}
                  className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="All">All accounts</option>
                  {reconcilableAccounts.map((acc) => (
                    <option key={acc.id} value={acc.name}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-white text-[11.5px] font-semibold uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th className="px-5 py-3">Statement Ending Date</th>
                    <th className="px-5 py-3">Account</th>
                    <th className="px-5 py-3 text-right">Beginning Balance</th>
                    <th className="px-5 py-3 text-right">Ending Balance</th>
                    <th className="px-5 py-3 text-right">Cleared Items</th>
                    <th className="px-5 py-3 text-right">Service Charge</th>
                    <th className="px-5 py-3 text-right">Interest Earned</th>
                    <th className="px-5 py-3 text-right">Register</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-10 text-center text-[13px] text-neutral-500"
                      >
                        No reconciliations recorded for this account yet.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((rec) => (
                      <tr key={rec.id} className="hover:bg-neutral-50/70">
                        <td className="px-5 py-3 font-medium text-neutral-950 tabular-nums">
                          {rec.statementEndingDate}
                        </td>
                        <td className="px-5 py-3 text-neutral-800">{rec.accountName}</td>
                        <td className="px-5 py-3 text-right text-neutral-700 tabular-nums">
                          {fmtCurrency(rec.beginningBalance)}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-neutral-950 tabular-nums">
                          {fmtCurrency(rec.endingBalance)}
                        </td>
                        <td className="px-5 py-3 text-right text-neutral-700 tabular-nums">
                          {rec.clearedCount}
                        </td>
                        <td className="px-5 py-3 text-right text-neutral-600 tabular-nums">
                          {rec.serviceCharge > 0 ? fmtCurrency(rec.serviceCharge) : '$0.00'}
                        </td>
                        <td className="px-5 py-3 text-right text-emerald-700 tabular-nums">
                          {rec.interestEarned > 0 ? fmtCurrency(rec.interestEarned) : '$0.00'}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/bank-register?account=${encodeURIComponent(rec.accountName)}`}
                            className="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
                          >
                            View register
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Learn More Modal */}
      <AnimatePresence>
        {learnMoreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setLearnMoreOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-emerald-700" />
                  <h3 className="text-[16px] font-semibold text-neutral-950">
                    How Account Reconciliation Works
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLearnMoreOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-[13px] text-neutral-700 list-decimal pl-5">
                <li>
                  Select the bank or liability account that matches your monthly statement.
                </li>
                <li>
                  Verify your beginning balance and enter the statement ending balance and date.
                </li>
                <li>
                  Record any bank service charges or interest earned directly on the statement.
                </li>
                <li>
                  Check off matching cleared payments and deposits until the difference equals{' '}
                  <span className="font-semibold text-emerald-800">$0.00</span>, then select{' '}
                  <span className="font-semibold">Finish now</span>.
                </li>
              </ol>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setLearnMoreOpen(false)}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reconciliation Report Preview Modal */}
      <AnimatePresence>
        {reportModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setReportModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-neutral-200 pb-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-neutral-950">
                    Reconciliation Snapshot — {selectedAccount}
                  </h3>
                  <p className="text-[12px] text-neutral-500">
                    ManageKube LLC · Live register & statement comparison
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-lg border border-neutral-200 p-3">
                  <div className="text-[11px] uppercase text-neutral-500">
                    Reconciled Ending Balance
                  </div>
                  <div className="mt-1 text-[16px] font-semibold text-neutral-950 tabular-nums">
                    {latestRecForAccount
                      ? fmtCurrency(latestRecForAccount.endingBalance)
                      : '$0.00'}
                  </div>
                </div>
                <div className="rounded-lg border border-neutral-200 p-3">
                  <div className="text-[11px] uppercase text-neutral-500">
                    Current Register Balance
                  </div>
                  <div className="mt-1 text-[16px] font-semibold text-neutral-950 tabular-nums">
                    {activeAccountMeta && activeAccountMeta.workspaceBalance !== null
                      ? fmtCurrency(activeAccountMeta.workspaceBalance)
                      : '$0.00'}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-neutral-200 p-3 text-[12.5px] text-neutral-600 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                  Uncleared register entries remaining
                </span>
                <span className="font-semibold text-neutral-950 tabular-nums">
                  {unclearedTxs.length}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Link
                  href={`/bank-register?account=${encodeURIComponent(selectedAccount)}`}
                  className="inline-flex h-8 items-center rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Open Register
                </Link>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Done</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
