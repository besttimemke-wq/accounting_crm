'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  Maximize2,
  Minimize2,
  MoreVertical,
  Plus,
  Printer,
  Settings,
  X,
} from 'lucide-react';
import { useWorkspace, type BankRegisterTxRecord } from '@/components/WorkspaceContext';

export type RegisterKind = 'ar' | 'ap' | 'asset' | 'liability' | 'equity';

const KIND_META: Record<
  RegisterKind,
  {
    title: string;
    route: string;
    accountTypes: string[];
    defaultAccount: string;
    hasReconcile: boolean;
    footerLabel: string;
    addPrimaryLabel: string;
    balanceLabel: string;
  }
> = {
  ar: {
    title: 'A/R Register',
    route: '/ar-register',
    accountTypes: ['Accounts receivable (A/R)'],
    defaultAccount: 'Accounts receivable',
    hasReconcile: false,
    footerLabel: '',
    addPrimaryLabel: 'Add invoice',
    balanceLabel: 'Ending balance',
  },
  ap: {
    title: 'A/P Register',
    route: '/ap-register',
    accountTypes: ['Accounts payable (A/P)'],
    defaultAccount: 'Accounts payable',
    hasReconcile: false,
    footerLabel: '',
    addPrimaryLabel: 'Add bill',
    balanceLabel: 'Ending balance',
  },
  asset: {
    title: 'Asset Register',
    route: '/asset-register',
    accountTypes: ['Other Current Assets', 'Fixed Assets', 'Other Assets'],
    defaultAccount: 'Loans to shareholders',
    hasReconcile: true,
    footerLabel: 'Add deposit',
    addPrimaryLabel: 'Add deposit',
    balanceLabel: 'Ending balance',
  },
  liability: {
    title: 'Liability Register',
    route: '/liability-register',
    accountTypes: ['Other Current Liabilities', 'Long Term Liabilities'],
    defaultAccount: 'Customer prepayments',
    hasReconcile: true,
    footerLabel: 'Add journal entry',
    addPrimaryLabel: 'Add journal entry',
    balanceLabel: 'Ending balance',
  },
  equity: {
    title: 'Equity Register',
    route: '/equity-register',
    accountTypes: ['Equity'],
    defaultAccount: 'Accumulated adjustments',
    hasReconcile: true,
    footerLabel: 'Add journal entry',
    addPrimaryLabel: 'Add journal entry',
    balanceLabel: 'Ending balance',
  },
};

function fmtMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function SpecializedRegisterWorkflow({
  registerKind,
}: {
  registerKind: RegisterKind;
}) {
  const meta = KIND_META[registerKind];
  const router = useRouter();
  const searchParams = useSearchParams();
  const accountParam = searchParams.get('account') || '';

  const {
    chartAccounts,
    bankRegisterTxs,
    saveBankRegisterTx,
    toggleRegisterCleared,
    showToast,
  } = useWorkspace();

  const matchingAccounts = useMemo(() => {
    const allowed = new Set(meta.accountTypes);
    const list = chartAccounts.filter(
      (a) => a.status === 'Active' && allowed.has(a.accountType)
    );
    return list.length > 0 ? list : chartAccounts;
  }, [chartAccounts, meta.accountTypes]);

  const initialAccount = useMemo(() => {
    if (accountParam && matchingAccounts.some((a) => a.name === accountParam)) {
      return accountParam;
    }
    const preferred = matchingAccounts.find((a) => a.name === meta.defaultAccount);
    return preferred ? preferred.name : matchingAccounts[0]?.name || meta.defaultAccount;
  }, [accountParam, matchingAccounts, meta.defaultAccount]);

  const [manualAccount, setManualAccount] = useState<string>(initialAccount);
  const selectedAccount =
    accountParam && matchingAccounts.some((a) => a.name === accountParam)
      ? accountParam
      : manualAccount;

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [filterType, setFilterType] = useState<string>('All');
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [compactRows, setCompactRows] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addDropdownOpen, setAddDropdownOpen] = useState(false);

  // Quick-add modal state
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [newTxDate, setNewTxDate] = useState('12/14/2026');
  const [newDueDate, setNewDueDate] = useState('12/14/2026');
  const [newRefNo, setNewRefNo] = useState('');
  const [newPayee, setNewPayee] = useState('');
  const [newMemo, setNewMemo] = useState('');
  const [newCategory, setNewCategory] = useState(
    registerKind === 'ap'
      ? 'Cost of Goods Sold'
      : registerKind === 'ar'
        ? 'Services'
        : 'Opening balance equity'
  );
  const [newDirection, setNewDirection] = useState<'increase' | 'decrease'>('increase');
  const [newAmount, setNewAmount] = useState('');

  const selectedAccountMeta = useMemo(
    () => chartAccounts.find((a) => a.name === selectedAccount) || null,
    [chartAccounts, selectedAccount]
  );

  const registerRowsWithBalance = useMemo(() => {
    const accountTxs = bankRegisterTxs.filter(
      (t) => t.accountName === selectedAccount
    );

    const chronological = [...accountTxs].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );

    const totalApPayments = chronological.reduce(
      (sum, tx) => sum + (tx.payment || 0),
      0
    );

    const computed = chronological.reduce<{
      rows: { tx: BankRegisterTxRecord; runningBalance: number }[];
      running: number;
      remainingApPayments: number;
    }>(
      (acc, tx) => {
        const nextBalance = Number(
          (acc.running + (tx.deposit || 0) - (tx.payment || 0)).toFixed(2)
        );
        let rowBalance = nextBalance;
        let nextRemainingAp = acc.remainingApPayments;
        if (registerKind === 'ap') {
          if (tx.txType === 'Bill Payment' || (tx.payment || 0) > 0) {
            rowBalance = 0;
          } else {
            const billed = tx.deposit || 0;
            const applied = Math.min(billed, acc.remainingApPayments);
            nextRemainingAp = Number((acc.remainingApPayments - applied).toFixed(2));
            rowBalance = Number((billed - applied).toFixed(2));
          }
        }
        return {
          rows: [...acc.rows, { tx, runningBalance: rowBalance }],
          running: nextBalance,
          remainingApPayments: nextRemainingAp,
        };
      },
      { rows: [], running: 0, remainingApPayments: totalApPayments }
    );

    const endingBalance =
      accountTxs.length > 0
        ? computed.running
        : selectedAccountMeta?.workspaceBalance ?? 0;

    return {
      rows: computed.rows,
      endingBalance,
      totalCount: accountTxs.length,
    };
  }, [bankRegisterTxs, selectedAccount, selectedAccountMeta, registerKind]);

  const filteredRows = useMemo(() => {
    const base = registerRowsWithBalance.rows.filter(({ tx }) => {
      if (filterType !== 'All' && tx.txType !== filterType) return false;
      return true;
    });
    return sortAsc ? base : [...base].reverse();
  }, [registerRowsWithBalance.rows, filterType, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage]);

  const startIdx = filteredRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(safePage * pageSize, filteredRows.length);

  const handleAccountSelect = (nextAccount: string) => {
    setManualAccount(nextAccount);
    setPage(1);
    router.replace(`${meta.route}?account=${encodeURIComponent(nextAccount)}`);
  };

  const handleExportCsv = () => {
    const csvRows = [
      ['Date', 'Type', 'Ref No.', 'Payee', 'Account', 'Memo', 'Increase', 'Decrease', 'Balance'],
      ...filteredRows.map(({ tx, runningBalance }) => [
        tx.date,
        tx.txType,
        `"${(tx.refNo || '').replace(/"/g, '""')}"`,
        `"${(tx.payee || '').replace(/"/g, '""')}"`,
        `"${(tx.accountCategory || '').replace(/"/g, '""')}"`,
        `"${(tx.memo || '').replace(/"/g, '""')}"`,
        tx.deposit ? tx.deposit.toFixed(2) : '0.00',
        tx.payment ? tx.payment.toFixed(2) : '0.00',
        runningBalance.toFixed(2),
      ]),
    ];
    const blob = new Blob([csvRows.map((r) => r.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `${selectedAccount.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-register.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${selectedAccount} register CSV`);
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newAmount) || 0;
    if (amt <= 0) {
      showToast('Enter a positive amount.');
      return;
    }

    const txType: BankRegisterTxRecord['txType'] =
      registerKind === 'ap'
        ? newDirection === 'increase'
          ? 'Bill'
          : 'Bill Payment'
        : registerKind === 'ar'
          ? newDirection === 'increase'
            ? 'Invoice'
            : 'Payment'
          : registerKind === 'asset'
            ? newDirection === 'increase'
              ? 'Deposit'
              : 'Journal'
            : 'Journal';

    saveBankRegisterTx({
      accountName: selectedAccount,
      date: newTxDate || '12/14/2026',
      refNo: newRefNo.trim(),
      txType,
      payee: newPayee.trim(),
      accountCategory: newCategory,
      memo: newMemo.trim(),
      dueDate: registerKind === 'ap' || registerKind === 'ar' ? newDueDate : undefined,
      splitRow: txType === 'Bill Payment',
      className: '',
      location: '',
      foreignCurrency: '',
      exchangeRate: '',
      payment: newDirection === 'decrease' ? amt : 0,
      deposit: newDirection === 'increase' ? amt : 0,
      reconcileStatus: '',
    });

    setQuickAddOpen(false);
    setNewRefNo('');
    setNewPayee('');
    setNewMemo('');
    setNewAmount('');
  };

  const renderPaginationBar = () => (
    <div className="flex flex-wrap items-center justify-end gap-4 text-[12px] text-neutral-600 tabular-nums">
      <span>
        Go to: {safePage} of {totalPages}
      </span>
      <button
        type="button"
        disabled={safePage <= 1}
        onClick={() => setPage(1)}
        className="font-medium text-sky-700 hover:underline disabled:text-neutral-400 disabled:no-underline"
      >
        &lt; First
      </button>
      <button
        type="button"
        disabled={safePage <= 1}
        onClick={() => setPage((p) => Math.max(1, p - 1))}
        className="font-medium text-sky-700 hover:underline disabled:text-neutral-400 disabled:no-underline"
      >
        Previous
      </button>
      <span>
        {startIdx}-{endIdx} of {filteredRows.length}
      </span>
      <button
        type="button"
        disabled={safePage >= totalPages}
        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        className="font-medium text-sky-700 hover:underline disabled:text-neutral-400 disabled:no-underline"
      >
        Next
      </button>
      <button
        type="button"
        disabled={safePage >= totalPages}
        onClick={() => setPage(totalPages)}
        className="font-medium text-sky-700 hover:underline disabled:text-neutral-400 disabled:no-underline"
      >
        Last &gt;
      </button>
    </div>
  );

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
        {/* Aligned Breadcrumb & Header */}
        <div className="space-y-2 border-b border-neutral-200 pb-5">
          <div className="flex items-center justify-between gap-4">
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
              <span className="font-medium text-neutral-900">{meta.title}</span>
            </nav>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                aria-label={isFullscreen ? 'Exit full screen' : 'Expand full screen'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <Link
                href={`/account-report?account=${encodeURIComponent(selectedAccount)}`}
                title="Run Account QuickReport"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              >
                <MoreVertical className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Link
                href="/chart-of-accounts"
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back to Chart of Accounts</span>
              </Link>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                {meta.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/account-report?account=${encodeURIComponent(selectedAccount)}`}
                className="inline-flex h-9 items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Run report
              </Link>
              {meta.hasReconcile ? (
                <Link
                  href={`/reconcile?account=${encodeURIComponent(selectedAccount)}`}
                  className="inline-flex h-9 items-center rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  Reconcile
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  <Plus className="h-4 w-4" />
                  <span>{meta.addPrimaryLabel}</span>
                </button>
              )}
            </div>
          </div>

          {/* Account Selector Row + Ending Balance */}
          <div className="flex flex-col gap-4 pt-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full sm:w-80">
              <label
                htmlFor="specialized-register-account"
                className="block text-[11.5px] font-medium uppercase tracking-wide text-neutral-500 mb-1"
              >
                Account
              </label>
              <select
                id="specialized-register-account"
                value={selectedAccount}
                onChange={(e) => handleAccountSelect(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] font-medium text-neutral-950 focus:border-emerald-700 focus:outline-none"
              >
                {matchingAccounts.map((acc) => (
                  <option key={acc.id} value={acc.name}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                {meta.balanceLabel}
              </div>
              <div className="text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                {fmtMoney(registerRowsWithBalance.endingBalance)}
              </div>
            </div>
          </div>
        </div>

        {/* Top Pagination */}
        {renderPaginationBar()}

        {/* Table Card */}
        <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
          {/* Table Toolbar */}
          <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50/70 px-4 py-2.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterMenuOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Filter className="h-3.5 w-3.5 text-neutral-500" />
                <span>{filterType}</span>
                <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
              </button>

              {filterMenuOpen && (
                <div className="absolute left-0 top-9 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                  {[
                    'All',
                    ...(registerKind === 'ap'
                      ? ['Bill', 'Bill Payment']
                      : registerKind === 'ar'
                        ? ['Invoice', 'Payment']
                        : ['Deposit', 'Journal', 'Expense']),
                  ].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setFilterType(t);
                        setFilterMenuOpen(false);
                        setPage(1);
                      }}
                      className={`block w-full px-3.5 py-1.5 text-left text-[12.5px] hover:bg-neutral-50 ${
                        filterType === t
                          ? 'font-semibold text-emerald-800'
                          : 'text-neutral-800'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => window.print()}
                title="Print register"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                title="Export CSV"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                title="Register settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>

              {settingsOpen && (
                <div className="absolute right-0 top-9 z-30 w-48 rounded-lg border border-neutral-200 bg-white p-2 shadow-lg">
                  <label className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50 rounded">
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

          {/* Register Table */}
          <div className="overflow-x-auto">
            {registerKind === 'ap' && (
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-neutral-100/70 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                  <tr>
                    <th className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setSortAsc((v) => !v)}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Date</span>
                        <ChevronDown
                          className={`h-3 w-3 transition-transform ${sortAsc ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">Ref No.</th>
                    <th className="px-4 py-2.5">Payee</th>
                    <th className="px-4 py-2.5">Memo</th>
                    <th className="px-4 py-2.5">Due Date</th>
                    <th className="px-4 py-2.5 text-right">Billed</th>
                    <th className="px-4 py-2.5 text-right">Paid</th>
                    <th className="px-4 py-2.5 text-right">Open Balance</th>
                  </tr>
                  <tr className="border-t border-neutral-200 bg-neutral-50/70 text-[10px] font-medium text-neutral-500">
                    <th className="px-4 py-1.5" />
                    <th className="px-4 py-1.5">Type</th>
                    <th className="px-4 py-1.5">Account</th>
                    <th className="px-4 py-1.5" colSpan={5} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-[13px] text-neutral-500">
                        There are no transactions matching the selected criteria
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map(({ tx, runningBalance }) => (
                      <tr
                        key={tx.id}
                        className={
                          tx.splitRow
                            ? 'bg-sky-50/40 hover:bg-sky-50/70'
                            : 'bg-white hover:bg-neutral-50/70'
                        }
                      >
                        <td className={`px-4 ${cellPad} whitespace-nowrap font-medium text-neutral-900 tabular-nums`}>
                          {tx.date}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap`}>
                          <div className="font-medium text-neutral-900 tabular-nums">
                            {tx.refNo || '—'}
                          </div>
                          <div className="text-[11px] text-neutral-500">{tx.txType}</div>
                        </td>
                        <td className={`px-4 ${cellPad}`}>
                          <div className="font-medium text-neutral-950">{tx.payee || '—'}</div>
                          <div className="text-[11px] text-neutral-500">{tx.accountCategory}</div>
                        </td>
                        <td className={`px-4 ${cellPad} text-neutral-600`}>{tx.memo || ''}</td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap text-neutral-700 tabular-nums`}>
                          {tx.dueDate || ''}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-neutral-900 tabular-nums`}>
                          {tx.deposit > 0 ? fmtMoney(tx.deposit) : ''}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-neutral-900 tabular-nums`}>
                          {tx.payment > 0 || tx.txType === 'Bill Payment'
                            ? fmtMoney(tx.payment)
                            : ''}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-semibold text-neutral-950 tabular-nums`}>
                          {fmtMoney(tx.txType === 'Bill Payment' ? 0 : runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {registerKind === 'ar' && (
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-neutral-100/70 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                  <tr>
                    <th className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setSortAsc((v) => !v)}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Date</span>
                        <ChevronDown
                          className={`h-3 w-3 transition-transform ${sortAsc ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">Ref No.</th>
                    <th className="px-4 py-2.5">Payee</th>
                    <th className="px-4 py-2.5 text-right">Charge / Credit</th>
                    <th className="px-4 py-2.5 text-right">Payment</th>
                    <th className="px-4 py-2.5 text-right">Open Balance</th>
                  </tr>
                  <tr className="border-t border-neutral-200 bg-neutral-50/70 text-[10px] font-medium text-neutral-500">
                    <th className="px-4 py-1.5" />
                    <th className="px-4 py-1.5">Type</th>
                    <th className="px-4 py-1.5">Memo</th>
                    <th className="px-4 py-1.5" />
                    <th className="px-4 py-1.5 text-right">Due Date</th>
                    <th className="px-4 py-1.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-[13px] text-neutral-500">
                        There are no transactions matching the selected criteria
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map(({ tx, runningBalance }) => (
                      <tr key={tx.id} className="bg-white hover:bg-neutral-50/70">
                        <td className={`px-4 ${cellPad} whitespace-nowrap font-medium text-neutral-900 tabular-nums`}>
                          {tx.date}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap`}>
                          <div className="font-medium text-neutral-900 tabular-nums">
                            {tx.refNo || '—'}
                          </div>
                          <div className="text-[11px] text-neutral-500">{tx.txType}</div>
                        </td>
                        <td className={`px-4 ${cellPad}`}>
                          <div className="font-medium text-neutral-950">{tx.payee || '—'}</div>
                          <div className="text-[11px] text-neutral-500">
                            {tx.memo || tx.accountCategory}
                          </div>
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-neutral-900 tabular-nums`}>
                          {tx.deposit > 0 ? fmtMoney(tx.deposit) : ''}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap text-right tabular-nums`}>
                          <div className="font-medium text-emerald-700">
                            {tx.payment > 0 ? fmtMoney(tx.payment) : ''}
                          </div>
                          {tx.dueDate && (
                            <div className="text-[11px] text-neutral-500">{tx.dueDate}</div>
                          )}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-semibold text-neutral-950 tabular-nums`}>
                          {fmtMoney(runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {(registerKind === 'asset' ||
              registerKind === 'liability' ||
              registerKind === 'equity') && (
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-neutral-100/70 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                  <tr>
                    <th className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setSortAsc((v) => !v)}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Date</span>
                        <ChevronDown
                          className={`h-3 w-3 transition-transform ${sortAsc ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">Ref No.</th>
                    <th className="px-4 py-2.5">Payee</th>
                    <th className="px-4 py-2.5">Memo</th>
                    {registerKind === 'asset' ? (
                      <>
                        <th className="px-4 py-2.5 text-right">Decrease</th>
                        <th className="px-4 py-2.5 text-right">Increase</th>
                      </>
                    ) : (
                      <>
                        <th className="px-4 py-2.5 text-right">Increase</th>
                        <th className="px-4 py-2.5 text-right">Decrease</th>
                      </>
                    )}
                    <th className="w-14 px-3 py-2.5 text-center" />
                    <th className="px-4 py-2.5 text-right">Balance</th>
                  </tr>
                  <tr className="border-t border-neutral-200 bg-neutral-50/70 text-[10px] font-medium text-neutral-500">
                    <th className="px-4 py-1.5" />
                    <th className="px-4 py-1.5">Type</th>
                    <th className="px-4 py-1.5">Account</th>
                    <th className="px-4 py-1.5" colSpan={3} />
                    <th className="px-3 py-1.5 text-center">
                      <FileText className="mx-auto h-3.5 w-3.5 text-neutral-500" />
                    </th>
                    <th className="px-4 py-1.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-[13px] text-neutral-500">
                        There are no transactions matching the selected criteria
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map(({ tx, runningBalance }) => (
                      <tr key={tx.id} className="bg-white hover:bg-neutral-50/70">
                        <td className={`px-4 ${cellPad} whitespace-nowrap font-medium text-neutral-900 tabular-nums`}>
                          {tx.date}
                        </td>
                        <td className={`px-4 ${cellPad} whitespace-nowrap`}>
                          <div className="font-medium text-neutral-900 tabular-nums">
                            {tx.refNo || '—'}
                          </div>
                          <div className="text-[11px] text-neutral-500">{tx.txType}</div>
                        </td>
                        <td className={`px-4 ${cellPad}`}>
                          <div className="font-medium text-neutral-950">{tx.payee || '—'}</div>
                          <div className="text-[11px] text-neutral-500">{tx.accountCategory}</div>
                        </td>
                        <td className={`px-4 ${cellPad} text-neutral-600`}>{tx.memo || ''}</td>

                        {registerKind === 'asset' ? (
                          <>
                            <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-neutral-900 tabular-nums`}>
                              {tx.payment > 0 ? fmtMoney(tx.payment) : ''}
                            </td>
                            <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-emerald-700 tabular-nums`}>
                              {tx.deposit > 0 ? fmtMoney(tx.deposit) : ''}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-emerald-700 tabular-nums`}>
                              {tx.deposit > 0 ? fmtMoney(tx.deposit) : ''}
                            </td>
                            <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-medium text-neutral-900 tabular-nums`}>
                              {tx.payment > 0 ? fmtMoney(tx.payment) : ''}
                            </td>
                          </>
                        )}

                        <td className={`px-3 ${cellPad} text-center`}>
                          <button
                            type="button"
                            onClick={() => toggleRegisterCleared(tx.id)}
                            title="Toggle cleared/reconciled status"
                            className={`inline-flex h-6 w-6 items-center justify-center rounded border text-[11px] font-bold ${
                              tx.reconcileStatus === 'R'
                                ? 'border-emerald-700 bg-emerald-800 text-white'
                                : tx.reconcileStatus === 'C'
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                  : 'border-neutral-300 bg-white text-neutral-400'
                            }`}
                          >
                            {tx.reconcileStatus || '·'}
                          </button>
                        </td>

                        <td className={`px-4 ${cellPad} whitespace-nowrap text-right font-semibold text-neutral-950 tabular-nums`}>
                          {fmtMoney(runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Bottom Add Deposit / Add Journal Entry Strip */}
          {meta.footerLabel && (
            <div className="relative border-t border-neutral-200 bg-neutral-50/70 px-4 py-2.5">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-900 hover:text-emerald-800"
                >
                  <span>{meta.footerLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddDropdownOpen((v) => !v)}
                  aria-label="More register entry options"
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-600 hover:bg-neutral-200/70"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {addDropdownOpen && (
                <div className="absolute left-4 bottom-10 z-30 w-52 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setAddDropdownOpen(false);
                      setQuickAddOpen(true);
                    }}
                    className="block w-full px-3.5 py-2 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                  >
                    Quick {meta.footerLabel.toLowerCase()}
                  </button>
                  <Link
                    href="/journal-entry"
                    onClick={() => setAddDropdownOpen(false)}
                    className="block w-full px-3.5 py-2 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                  >
                    Open Journal Entry form
                  </Link>
                  {registerKind === 'asset' && (
                    <Link
                      href="/add-bank-deposit"
                      onClick={() => setAddDropdownOpen(false)}
                      className="block w-full px-3.5 py-2 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                    >
                      Open Bank Deposit form
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Pagination */}
        {renderPaginationBar()}
      </div>

      {/* Quick Add Entry Modal */}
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
                    {meta.addPrimaryLabel} — {selectedAccount}
                  </h3>
                  <p className="text-[12px] text-neutral-500">
                    Updates register balance and Chart of Accounts live.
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
                      Effect
                    </label>
                    <select
                      value={newDirection}
                      onChange={(e) =>
                        setNewDirection(e.target.value as 'increase' | 'decrease')
                      }
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950"
                    >
                      <option value="increase">
                        {registerKind === 'ap'
                          ? 'Billed (Increase A/P)'
                          : registerKind === 'ar'
                            ? 'Charge / Invoice (Increase A/R)'
                            : 'Increase'}
                      </option>
                      <option value="decrease">
                        {registerKind === 'ap'
                          ? 'Bill Payment (Decrease A/P)'
                          : registerKind === 'ar'
                            ? 'Payment / Credit (Decrease A/R)'
                            : 'Decrease'}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Date (MM/DD/YYYY)
                    </label>
                    <input
                      type="text"
                      value={newTxDate}
                      onChange={(e) => setNewTxDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Payee / Name
                    </label>
                    <input
                      type="text"
                      value={newPayee}
                      onChange={(e) => setNewPayee(e.target.value)}
                      placeholder="Vendor, customer, or shareholder"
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
                      Offset account
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950"
                    >
                      {chartAccounts
                        .filter((a) => a.status === 'Active')
                        .map((a) => (
                          <option key={a.id} value={a.name}>
                            {a.name}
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

                {(registerKind === 'ap' || registerKind === 'ar') && (
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Due date
                    </label>
                    <input
                      type="text"
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums"
                    />
                  </div>
                )}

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

                <div className="flex justify-end gap-2 border-t border-neutral-200 pt-3">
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
