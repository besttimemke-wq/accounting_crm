'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  Copy,
  Filter,
  Landmark,
  Plus,
  Scale,
  Search,
  X,
} from 'lucide-react';
import { useWorkspace, type BankRegisterTxRecord } from '@/components/WorkspaceContext';

function fmtCurrency(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function BankRegisterWorkflow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const accountParam = searchParams.get('account') || '';

  const {
    chartAccounts,
    bankRegisterTxs,
    reconciliations,
    saveBankRegisterTx,
    toggleRegisterCleared,
    duplicateRegisterTx,
    showToast,
  } = useWorkspace();

  const registerAccounts = useMemo(() => {
    const bal = chartAccounts.filter(
      (a) => a.status === 'Active' && a.statementBadge === 'BAL'
    );
    const hasCheckingInCoa = bal.some((a) => a.name === 'Checking');
    const hasCheckingTxs = bankRegisterTxs.some((t) => t.accountName === 'Checking');
    const base =
      !hasCheckingInCoa && hasCheckingTxs
        ? [
            {
              id: 'br-checking-register',
              name: 'Checking',
              accountType: 'Bank',
              detailType: 'Checking',
              statementBadge: 'BAL' as const,
              workspaceBalance: 605854.36,
              bankBalance: 0,
              isSubaccount: false,
              status: 'Active' as const,
            },
            ...bal,
          ]
        : bal;
    return base.length > 0 ? base : chartAccounts;
  }, [chartAccounts, bankRegisterTxs]);

  const initialAccount = useMemo(() => {
    if (accountParam && registerAccounts.some((a) => a.name === accountParam)) {
      return accountParam;
    }
    const checking = registerAccounts.find((a) => a.name === 'Checking');
    return checking ? checking.name : registerAccounts[0]?.name || 'Cash';
  }, [accountParam, registerAccounts]);

  const [manualAccount, setManualAccount] = useState<string>(initialAccount);

  const selectedAccount =
    accountParam && registerAccounts.some((a) => a.name === accountParam)
      ? accountParam
      : manualAccount;

  // Filter state
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState<string>('All');
  const [reconcileFilter, setReconcileFilter] = useState<'All' | 'R' | 'C' | 'Uncleared'>(
    'All'
  );

  // Add transaction modal & bottom split menu
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [newTxType, setNewTxType] = useState<BankRegisterTxRecord['txType']>('Expense');
  const [newDate, setNewDate] = useState('12/13/2026');
  const [newRefNo, setNewRefNo] = useState('');
  const [newPayee, setNewPayee] = useState('');
  const [newCategory, setNewCategory] = useState('Advertising & marketing');
  const [newMemo, setNewMemo] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newAmount, setNewAmount] = useState('');

  const accountMeta = useMemo(
    () => chartAccounts.find((a) => a.name === selectedAccount) || null,
    [chartAccounts, selectedAccount]
  );

  const latestRec = useMemo(
    () => reconciliations.find((r) => r.accountName === selectedAccount) || null,
    [reconciliations, selectedAccount]
  );

  // Compute chronological running balance across all transactions for selectedAccount
  const registerRowsWithBalance = useMemo(() => {
    const accountTxs = bankRegisterTxs.filter(
      (t) => t.accountName === selectedAccount
    );

    const computed = accountTxs.reduce<{
      withBalance: { tx: BankRegisterTxRecord; runningBalance: number }[];
      running: number;
    }>(
      (acc, tx) => {
        const nextBalance = Number(
          (acc.running + (tx.deposit || 0) - (tx.payment || 0)).toFixed(2)
        );
        acc.withBalance.push({ tx, runningBalance: nextBalance });
        acc.running = nextBalance;
        return acc;
      },
      { withBalance: [], running: 0 }
    );

    const endingBalance =
      accountTxs.length > 0
        ? computed.running
        : accountMeta?.workspaceBalance ?? 0;

    return {
      withBalance: computed.withBalance,
      endingBalance,
      totalCount: accountTxs.length,
    };
  }, [bankRegisterTxs, selectedAccount, accountMeta]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registerRowsWithBalance.withBalance.filter(({ tx }) => {
      if (txTypeFilter !== 'All' && tx.txType !== txTypeFilter) return false;
      if (reconcileFilter === 'R' && tx.reconcileStatus !== 'R') return false;
      if (reconcileFilter === 'C' && tx.reconcileStatus !== 'C') return false;
      if (reconcileFilter === 'Uncleared' && tx.reconcileStatus !== '') return false;
      if (q) {
        const hay = `${tx.date} ${tx.refNo} ${tx.txType} ${tx.payee} ${tx.accountCategory} ${tx.memo} ${tx.className} ${tx.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registerRowsWithBalance.withBalance, txTypeFilter, reconcileFilter, searchQuery]);

  const handleAccountSelect = (nextAccount: string) => {
    setManualAccount(nextAccount);
    router.replace(`/bank-register?account=${encodeURIComponent(nextAccount)}`);
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newAmount) || 0;
    if (amt <= 0) {
      showToast('Enter a positive transaction amount.');
      return;
    }
    const isDeposit = newTxType === 'Deposit';
    saveBankRegisterTx({
      accountName: selectedAccount,
      date: newDate || '12/13/2026',
      refNo: newRefNo.trim(),
      txType: newTxType,
      payee: newPayee.trim(),
      accountCategory: newCategory,
      memo: newMemo.trim(),
      className: newClassName.trim(),
      location: '',
      foreignCurrency: '',
      exchangeRate: '',
      payment: isDeposit ? 0 : amt,
      deposit: isDeposit ? amt : 0,
      reconcileStatus: '',
    });
    setQuickAddOpen(false);
    setNewRefNo('');
    setNewPayee('');
    setNewMemo('');
    setNewClassName('');
    setNewAmount('');
  };

  const categoryOptions = useMemo(
    () => chartAccounts.filter((a) => a.status === 'Active'),
    [chartAccounts]
  );

  return (
    <div className="min-h-full bg-white pb-20">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Breadcrumb + Aligned Header */}
        <div className="space-y-2 border-b border-neutral-200 pb-5">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px]">
            <Link href="/" className="text-neutral-500 hover:text-neutral-900">
              Home
            </Link>
            <span className="text-neutral-400">/</span>
            <Link href="/accounting" className="text-neutral-500 hover:text-neutral-900">
              Accounting
            </Link>
            <span className="text-neutral-400">/</span>
            <Link
              href="/chart-of-accounts"
              className="text-neutral-500 hover:text-neutral-900"
            >
              Chart of accounts
            </Link>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">Bank Register</span>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <Link
                href="/chart-of-accounts"
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back to Chart of Accounts</span>
              </Link>

              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                  Bank Register
                </h1>
                <select
                  value={selectedAccount}
                  onChange={(e) => handleAccountSelect(e.target.value)}
                  aria-label="Select register account"
                  className="h-9 rounded-lg border border-neutral-300 bg-white px-3 text-[13.5px] font-medium text-neutral-950 focus:border-emerald-700 focus:outline-none"
                >
                  {registerAccounts.map((acc) => (
                    <option key={acc.id} value={acc.name}>
                      {acc.name} ({acc.accountType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-[12.5px] text-neutral-600">
                <span>
                  Bank Balance:{' '}
                  <strong className="font-semibold text-neutral-900 tabular-nums">
                    {accountMeta && accountMeta.bankBalance !== null
                      ? fmtCurrency(accountMeta.bankBalance)
                      : '$0.00'}
                  </strong>
                </span>
                <span>
                  Workspace Balance:{' '}
                  <strong className="font-semibold text-neutral-900 tabular-nums">
                    {fmtCurrency(registerRowsWithBalance.endingBalance)}
                  </strong>
                </span>
                <span>
                  Last Reconciled:{' '}
                  <strong className="font-medium text-neutral-900 tabular-nums">
                    {latestRec ? latestRec.statementEndingDate : 'Not reconciled yet'}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/reconcile?account=${encodeURIComponent(selectedAccount)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Scale className="h-3.5 w-3.5 text-emerald-700" />
                <span>Reconcile</span>
              </Link>

              <Link
                href="/add-bank-deposit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Landmark className="h-3.5 w-3.5 text-neutral-600" />
                <span>Bank Deposit</span>
              </Link>

              <div className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-right">
                <div className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                  Ending Balance
                </div>
                <div className="text-[18px] font-bold tracking-tight text-neutral-950 tabular-nums">
                  {fmtCurrency(registerRowsWithBalance.endingBalance)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Register Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium ${
                  txTypeFilter !== 'All' || reconcileFilter !== 'All'
                    ? 'border-emerald-700 bg-emerald-50/60 text-emerald-900'
                    : 'border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filter</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {filterOpen && (
                <div className="absolute left-0 top-10 z-30 w-72 rounded-xl border border-neutral-200 bg-white p-4 shadow-xl space-y-3">
                  <div>
                    <label className="block text-[11.5px] font-semibold uppercase text-neutral-500 mb-1">
                      Transaction type
                    </label>
                    <select
                      value={txTypeFilter}
                      onChange={(e) => setTxTypeFilter(e.target.value)}
                      className="h-8 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-900"
                    >
                      <option value="All">All types</option>
                      <option value="Expense">Expense</option>
                      <option value="Check">Check</option>
                      <option value="Deposit">Deposit</option>
                      <option value="Transfer">Transfer</option>
                      <option value="Journal">Journal</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11.5px] font-semibold uppercase text-neutral-500 mb-1">
                      Reconciliation status
                    </label>
                    <select
                      value={reconcileFilter}
                      onChange={(e) =>
                        setReconcileFilter(
                          e.target.value as 'All' | 'R' | 'C' | 'Uncleared'
                        )
                      }
                      className="h-8 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-900"
                    >
                      <option value="All">All statuses</option>
                      <option value="R">Reconciled (R)</option>
                      <option value="C">Cleared (C)</option>
                      <option value="Uncleared">Uncleared</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTxTypeFilter('All');
                        setReconcileFilter('All');
                      }}
                      className="text-[12px] font-medium text-neutral-600 hover:text-neutral-900"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterOpen(false)}
                      className="h-7 rounded-lg bg-emerald-800 px-3 text-[12px] font-medium text-white hover:bg-emerald-900"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search payee, ref, account, memo..."
                className="h-9 w-64 rounded-lg border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <span className="text-[12.5px] text-neutral-500 tabular-nums">
              Showing {filteredRows.length} of {registerRowsWithBalance.totalCount}{' '}
              {registerRowsWithBalance.totalCount === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/chart-of-accounts"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Chart of accounts</span>
            </Link>
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add entry</span>
            </button>
          </div>
        </div>

        {/* Dual-Row Accounting Register Table */}
        <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-3.5 py-3">Date</th>
                  <th className="px-3.5 py-3">Ref No. / Type</th>
                  <th className="px-3.5 py-3">Payee / Account</th>
                  <th className="px-3.5 py-3">Memo</th>
                  <th className="px-3.5 py-3">Class / Location</th>
                  <th className="px-3.5 py-3">Foreign Currency / Exchange Rate</th>
                  <th className="px-3.5 py-3 text-right">Payment (USD)</th>
                  <th className="px-3.5 py-3 text-right">Deposit (USD)</th>
                  <th className="w-14 px-3 py-3 text-center" title="Reconcile Status (Click to cycle C / R)">
                    <Check className="mx-auto h-3.5 w-3.5 text-neutral-600" />
                  </th>
                  <th className="px-3.5 py-3 text-right">Balance</th>
                  <th className="w-12 px-3 py-3 text-center">Dup</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="px-4 py-12 text-center text-[13px] text-neutral-500"
                    >
                      No register transactions recorded for {selectedAccount} yet. Click{' '}
                      <button
                        type="button"
                        onClick={() => setQuickAddOpen(true)}
                        className="font-semibold text-emerald-700 hover:underline"
                      >
                        Add entry
                      </button>{' '}
                      to post one now.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map(({ tx, runningBalance }) => (
                    <tr key={tx.id} className="bg-white hover:bg-neutral-50/70 align-top">
                      <td className="whitespace-nowrap px-3.5 py-3 font-medium text-neutral-900 tabular-nums">
                        {tx.date}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3">
                        <div className="font-medium text-neutral-900 tabular-nums">
                          {tx.refNo || '—'}
                        </div>
                        <div className="text-[11.5px] text-neutral-500">{tx.txType}</div>
                      </td>

                      <td className="px-3.5 py-3 min-w-[200px]">
                        <div className="font-medium text-neutral-950">
                          {tx.payee || '—'}
                        </div>
                        <div className="text-[11.5px] text-neutral-500">
                          {tx.accountCategory}
                        </div>
                      </td>

                      <td className="px-3.5 py-3 text-neutral-600 max-w-[180px]">
                        {tx.memo || '—'}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="text-neutral-800">{tx.className || '—'}</div>
                        {tx.location && (
                          <div className="text-[11.5px] text-neutral-500">
                            {tx.location}
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap text-neutral-500">
                        <div>{tx.foreignCurrency || '—'}</div>
                        {tx.exchangeRate && (
                          <div className="text-[11.5px] tabular-nums">
                            {tx.exchangeRate}
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right font-medium text-neutral-900 tabular-nums">
                        {tx.payment > 0 ? fmtCurrency(tx.payment) : ''}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right font-medium text-emerald-700 tabular-nums">
                        {tx.deposit > 0 ? fmtCurrency(tx.deposit) : ''}
                      </td>

                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleRegisterCleared(tx.id)}
                          title="Click to cycle status: Cleared (C) / Reconciled (R)"
                          className={`inline-flex h-6 w-6 items-center justify-center rounded border text-[11px] font-bold transition-colors ${
                            tx.reconcileStatus === 'R'
                              ? 'border-emerald-700 bg-emerald-800 text-white'
                              : tx.reconcileStatus === 'C'
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                : 'border-neutral-300 bg-white text-neutral-400 hover:border-neutral-400'
                          }`}
                        >
                          {tx.reconcileStatus || '·'}
                        </button>
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right font-semibold text-neutral-950 tabular-nums">
                        {fmtCurrency(runningBalance)}
                      </td>

                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => duplicateRegisterTx(tx.id)}
                          title="Duplicate register transaction"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
          <div className="relative inline-flex">
            <button
              type="button"
              onClick={() => {
                setNewTxType('Expense');
                setQuickAddOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-l-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
            >
              <Plus className="h-4 w-4" />
              <span>Add expense</span>
            </button>
            <button
              type="button"
              onClick={() => setAddMenuOpen((v) => !v)}
              aria-label="More register transaction options"
              className="inline-flex h-9 items-center rounded-r-lg border-l border-emerald-700 bg-emerald-800 px-2.5 text-white hover:bg-emerald-900"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {addMenuOpen && (
              <div className="absolute bottom-11 left-0 z-40 w-52 rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    setNewTxType('Check');
                    setQuickAddOpen(true);
                  }}
                  className="block w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                >
                  Quick add Check
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    setNewTxType('Deposit');
                    setQuickAddOpen(true);
                  }}
                  className="block w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                >
                  Quick add Deposit
                </button>
                <div className="my-1 border-t border-neutral-200" />
                <Link
                  href="/record-expense"
                  onClick={() => setAddMenuOpen(false)}
                  className="block w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                >
                  Full Record Expense form
                </Link>
                <Link
                  href="/create-check"
                  onClick={() => setAddMenuOpen(false)}
                  className="block w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                >
                  Full Create Check form
                </Link>
                <Link
                  href="/add-bank-deposit"
                  onClick={() => setAddMenuOpen(false)}
                  className="block w-full px-3.5 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                >
                  Full Bank Deposit form
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 text-[12.5px] text-neutral-500">
            <span className="hidden sm:inline">
              Tip: Click the status cell (`R` / `C` / `·`) to toggle clearance before reconciling.
            </span>
            <Link
              href={`/reconcile?account=${encodeURIComponent(selectedAccount)}`}
              className="font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Reconcile {selectedAccount}
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Add Register Entry Modal */}
      <AnimatePresence>
        {quickAddOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setQuickAddOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-neutral-200 pb-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-neutral-950">
                    Add Register Transaction — {selectedAccount}
                  </h3>
                  <p className="text-[12px] text-neutral-500">
                    Updates register running balance and Chart of Accounts live.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleQuickAddSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Transaction type
                    </label>
                    <select
                      value={newTxType}
                      onChange={(e) =>
                        setNewTxType(
                          e.target.value as BankRegisterTxRecord['txType']
                        )
                      }
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950"
                    >
                      <option value="Expense">Expense</option>
                      <option value="Check">Check</option>
                      <option value="Deposit">Deposit</option>
                      <option value="Transfer">Transfer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Date (MM/DD/YYYY)
                    </label>
                    <input
                      type="text"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Payee
                    </label>
                    <input
                      type="text"
                      value={newPayee}
                      onChange={(e) => setNewPayee(e.target.value)}
                      placeholder="Vendor or customer name"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Ref No.
                    </label>
                    <input
                      type="text"
                      value={newRefNo}
                      onChange={(e) => setNewRefNo(e.target.value)}
                      placeholder="Optional"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Category / Offset account
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950"
                    >
                      {categoryOptions.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Amount (USD)<span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      placeholder="0.00"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] font-medium text-neutral-950 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Class / Department
                    </label>
                    <input
                      type="text"
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      placeholder="e.g. Department 1"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Memo
                    </label>
                    <input
                      type="text"
                      value={newMemo}
                      onChange={(e) => setNewMemo(e.target.value)}
                      placeholder="Optional memo"
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200">
                  <button
                    type="button"
                    onClick={() => setQuickAddOpen(false)}
                    className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-emerald-800 px-5 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save entry
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
