'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  FileSpreadsheet,
  Landmark,
  Layers,
  Plus,
  Receipt,
  Scale,
  SlidersHorizontal,
} from 'lucide-react';
import { useWorkspace } from '@/components/WorkspaceContext';

function fmtCurrency(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function AccountingOverview() {
  const {
    chartAccounts,
    bankRegisterTxs,
    reconciliations,
    bankDeposits,
    journalEntries,
    connectedBanks,
    bankFeedTxs,
    bankRules,
    receiptDocs,
  } = useWorkspace();

  const bankAccounts = useMemo(
    () =>
      chartAccounts.filter(
        (a) =>
          a.status === 'Active' &&
          (a.accountType === 'Bank' ||
            a.name === 'Accounts Receivable (A/R)' ||
            a.name === 'Undeposited Funds' ||
            a.name === 'Accounts payable')
      ),
    [chartAccounts]
  );

  const checkingAccount = useMemo(
    () => chartAccounts.find((a) => a.name === 'Checking') || null,
    [chartAccounts]
  );

  const totalCashAndBank = useMemo(
    () =>
      chartAccounts
        .filter((a) => a.status === 'Active' && a.accountType === 'Bank')
        .reduce((sum, a) => sum + (a.workspaceBalance || 0), 0),
    [chartAccounts]
  );

  const unclearedCount = useMemo(
    () => bankRegisterTxs.filter((t) => t.reconcileStatus !== 'R').length,
    [bankRegisterTxs]
  );

  const latestReconciliation = reconciliations[0] || null;

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-6">
        {/* Breadcrumb + Aligned Header */}
        <div className="space-y-3 border-b border-neutral-200 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px]">
              <Link href="/" className="text-neutral-500 hover:text-neutral-900">
                Home
              </Link>
              <span className="text-neutral-400">/</span>
              <span className="font-medium text-neutral-900">Accounting</span>
            </nav>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1 text-[12.5px]">
              <span className="rounded-md bg-neutral-900 px-3 py-1 font-medium text-white">
                Overview
              </span>
              <Link
                href="/bank-accounts"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Bank transactions
              </Link>
              <Link
                href="/bank-accounts?view=connect"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Connect account
              </Link>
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

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Accounting Overview
              </h1>
              <p className="mt-1 text-[13px] text-neutral-500">
                Manage connected bank feeds, rules, receipts, deposits, reconciliations, registers, and your chart of accounts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/bank-accounts?view=connect"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Landmark className="h-3.5 w-3.5 text-emerald-700" />
                <span>Connect bank</span>
              </Link>
              <Link
                href="/add-bank-deposit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Bank deposit</span>
              </Link>
              <Link
                href="/journal-entry"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-neutral-600" />
                <span>Journal entry</span>
              </Link>
              <Link
                href="/reconcile"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
              >
                <Scale className="h-4 w-4" />
                <span>Reconcile account</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 4-Metric KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="text-[12px] font-medium text-neutral-500">
              Checking Balance
            </div>
            <div className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
              {checkingAccount && checkingAccount.workspaceBalance !== null
                ? fmtCurrency(checkingAccount.workspaceBalance)
                : '$0.00'}
            </div>
            <div className="mt-2">
              <Link
                href="/bank-register?account=Checking"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:text-emerald-900"
              >
                <span>Open Checking register</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="text-[12px] font-medium text-neutral-500">
              Total Bank &amp; Cash Balance
            </div>
            <div className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
              {fmtCurrency(totalCashAndBank)}
            </div>
            <div className="mt-2 text-[12px] text-neutral-500">
              Across {chartAccounts.filter((a) => a.accountType === 'Bank' && a.status === 'Active').length} active bank accounts
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="text-[12px] font-medium text-neutral-500">
              Completed Reconciliations
            </div>
            <div className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
              {reconciliations.length}
            </div>
            <div className="mt-2 text-[12px] text-neutral-500 tabular-nums">
              {latestReconciliation
                ? `Last statement ${latestReconciliation.statementEndingDate} (${latestReconciliation.accountName})`
                : 'No statements reconciled yet'}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="text-[12px] font-medium text-neutral-500">
              Uncleared Register Items
            </div>
            <div className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
              {unclearedCount}
            </div>
            <div className="mt-2">
              <Link
                href="/reconcile"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:text-emerald-900"
              >
                <span>Start reconciliation</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Bank & Key Balance Sheet Accounts */}
          <div className="lg:col-span-2 rounded-xl border border-neutral-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <div>
                <h2 className="text-[15px] font-semibold text-neutral-950">
                  Bank Accounts &amp; Key Ledgers
                </h2>
                <p className="text-[12px] text-neutral-500">
                  Jump directly into any account register or launch statement reconciliation.
                </p>
              </div>
              <Link
                href="/chart-of-accounts"
                className="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
              >
                View all ({chartAccounts.filter((a) => a.status === 'Active').length})
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th className="px-5 py-3">Account</th>
                    <th className="px-5 py-3">Detail type</th>
                    <th className="px-5 py-3 text-right">Workspace balance</th>
                    <th className="px-5 py-3 text-right">Last reconciled</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {bankAccounts.map((acc) => {
                    const lastRec = reconciliations.find(
                      (r) => r.accountName === acc.name
                    );
                    const registerHref =
                      acc.accountType === 'Accounts receivable (A/R)'
                        ? `/ar-register?account=${encodeURIComponent(acc.name)}`
                        : acc.accountType === 'Accounts payable (A/P)'
                          ? `/ap-register?account=${encodeURIComponent(acc.name)}`
                          : acc.accountType === 'Other Current Assets'
                            ? `/asset-register?account=${encodeURIComponent(acc.name)}`
                            : `/bank-register?account=${encodeURIComponent(acc.name)}`;
                    const registerLabel =
                      acc.accountType === 'Accounts receivable (A/R)'
                        ? 'A/R Register'
                        : acc.accountType === 'Accounts payable (A/P)'
                          ? 'A/P Register'
                          : acc.accountType === 'Other Current Assets'
                            ? 'Asset Register'
                            : 'Bank Register';
                    return (
                      <tr key={acc.id} className="hover:bg-neutral-50/70">
                        <td className="px-5 py-3 font-medium text-neutral-950">
                          {acc.name}
                        </td>
                        <td className="px-5 py-3 text-neutral-600">
                          {acc.detailType}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-neutral-950 tabular-nums">
                          {acc.workspaceBalance !== null
                            ? fmtCurrency(acc.workspaceBalance)
                            : '$0.00'}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-600 tabular-nums">
                          {lastRec ? lastRec.statementEndingDate : '—'}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={registerHref}
                              className="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
                            >
                              {registerLabel}
                            </Link>
                            <span className="text-neutral-300">|</span>
                            <Link
                              href={`/reconcile?account=${encodeURIComponent(acc.name)}`}
                              className="text-[12.5px] font-medium text-neutral-700 hover:text-neutral-950"
                            >
                              Reconcile
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Accounting Workflows Directory */}
          <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
            <div>
              <h2 className="text-[15px] font-semibold text-neutral-950">
                Accounting Tools
              </h2>
              <p className="text-[12px] text-neutral-500">
                Quick access across banking, reconciliation, and general ledger routes.
              </p>
            </div>

            <div className="divide-y divide-neutral-200 border-t border-neutral-200">
              <Link
                href="/bank-accounts"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <Landmark className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Bank Accounts &amp; Feeds
                    </div>
                    <div className="text-[11.5px] text-neutral-500 tabular-nums">
                      {connectedBanks.length} connected · {bankFeedTxs.filter((t) => t.status === 'pending').length} pending
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>

              <Link
                href="/rules"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <SlidersHorizontal className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Bank Rules Engine
                    </div>
                    <div className="text-[11.5px] text-neutral-500 tabular-nums">
                      {bankRules.filter((r) => r.active).length} active automation rule{bankRules.filter((r) => r.active).length === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>

              <Link
                href="/receipts"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <Receipt className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Receipts Capture
                    </div>
                    <div className="text-[11.5px] text-neutral-500 tabular-nums">
                      {receiptDocs.filter((r) => r.status === 'for-review').length} receipt{receiptDocs.filter((r) => r.status === 'for-review').length === 1 ? '' : 's'} for review
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>

              <Link
                href="/reconcile"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <Scale className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Reconciliation
                    </div>
                    <div className="text-[11.5px] text-neutral-500">
                      Match statements &amp; review history
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>

              <Link
                href="/bank-register"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <Layers className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Bank Register
                    </div>
                    <div className="text-[11.5px] text-neutral-500">
                      Line-by-line register &amp; running balance
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>

              <Link
                href="/chart-of-accounts"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Chart of Accounts
                    </div>
                    <div className="text-[11.5px] text-neutral-500">
                      Accounts, subaccounts, and balances
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>

              <Link
                href="/add-bank-deposit"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <Landmark className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Bank Deposits
                    </div>
                    <div className="text-[11.5px] text-neutral-500">
                      {bankDeposits.length} deposit{bankDeposits.length === 1 ? '' : 's'} recorded
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>

              <Link
                href="/journal-entry"
                className="flex items-center justify-between py-3 hover:bg-neutral-50/70 px-1 rounded"
              >
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-[13px] font-medium text-neutral-950">
                      Journal Entry
                    </div>
                    <div className="text-[11.5px] text-neutral-500">
                      {journalEntries.length} manual journal entr{journalEntries.length === 1 ? 'y' : 'ies'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-400" />
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Register Activity */}
        <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-neutral-950">
                Recent Checking Register Activity
              </h2>
              <p className="text-[12px] text-neutral-500">
                Latest postings across deposits, expenses, and statement reconciliations.
              </p>
            </div>
            <Link
              href="/bank-register?account=Checking"
              className="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
            >
              Open full register
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Account</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Payee</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {bankRegisterTxs.slice(-6).reverse().map((tx) => (
                  <tr key={tx.id} className="hover:bg-neutral-50/70">
                    <td className="px-5 py-3 text-neutral-700 tabular-nums">{tx.date}</td>
                    <td className="px-5 py-3 text-neutral-800">{tx.accountName}</td>
                    <td className="px-5 py-3 text-neutral-700">{tx.txType}</td>
                    <td className="px-5 py-3 font-medium text-neutral-950">
                      {tx.payee || '—'}
                    </td>
                    <td className="px-5 py-3 text-neutral-600">{tx.accountCategory}</td>
                    <td className="px-5 py-3 text-center text-[11.5px] font-semibold text-neutral-700">
                      {tx.reconcileStatus || 'Uncleared'}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">
                      {tx.deposit > 0 ? (
                        <span className="text-emerald-700">+{fmtCurrency(tx.deposit)}</span>
                      ) : tx.payment > 0 ? (
                        <span className="text-neutral-950">-{fmtCurrency(tx.payment)}</span>
                      ) : (
                        <span className="text-neutral-500">$0.00</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
