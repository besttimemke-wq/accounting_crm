'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  Download,
  Info,
  Mail,
  MessageSquare,
  MoreVertical,
  Printer,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/components/WorkspaceContext';

interface QuickReportLine {
  id: string;
  distributionAccount: string;
  transactionDate: string;
  transactionType: string;
  num: string;
  name: string;
  description: string;
  accountName: string;
  cleared: string;
  amount: number;
}

function fmtMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

function parseSortableDate(d: string): number {
  if (!d) return 0;
  if (d.includes('/')) {
    const [m, day, y] = d.split('/').map(Number);
    if (y && m && day) return new Date(y, m - 1, day).getTime();
  }
  const t = Date.parse(d);
  return Number.isNaN(t) ? 0 : t;
}

export default function AccountReportWorkflow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const accountParam = searchParams.get('account') || '';
  const idParam = searchParams.get('id') || '';

  const {
    chartAccounts,
    bankRegisterTxs,
    bills,
    recordedExpenses,
    salesReceipts,
    invoices,
    checks,
    journalEntries,
    saveCustomReport,
    showToast,
  } = useWorkspace();

  const activeAccounts = useMemo(
    () => chartAccounts.filter((a) => a.status === 'Active'),
    [chartAccounts]
  );

  const initialAccountObj = useMemo(() => {
    if (idParam) {
      const byId = activeAccounts.find((a) => a.id === idParam);
      if (byId) return byId;
    }
    if (accountParam) {
      const byName = activeAccounts.find((a) => a.name === accountParam);
      if (byName) return byName;
    }
    return (
      activeAccounts.find((a) => a.statementBadge === 'P&L') ||
      activeAccounts[0] ||
      null
    );
  }, [idParam, accountParam, activeAccounts]);

  const [manualAccountId, setManualAccountId] = useState<string>(
    initialAccountObj?.id || ''
  );

  const selectedAccount = useMemo(() => {
    if (idParam) {
      const found = activeAccounts.find((a) => a.id === idParam);
      if (found) return found;
    }
    if (accountParam) {
      const found = activeAccounts.find((a) => a.name === accountParam);
      if (found) return found;
    }
    return (
      activeAccounts.find((a) => a.id === manualAccountId) ||
      initialAccountObj
    );
  }, [idParam, accountParam, activeAccounts, manualAccountId, initialAccountObj]);

  // Filter & toolbar state
  const [reportPeriod, setReportPeriod] = useState<
    'since_90_days' | 'this_month' | 'this_quarter' | 'ytd' | 'all'
  >('since_90_days');
  const [fromDate, setFromDate] = useState('09/15/2026');
  const [toDate, setToDate] = useState('12/14/2026');
  const [density, setDensity] = useState<'Compact' | 'Cozy'>('Compact');
  const [densityOpen, setDensityOpen] = useState(false);
  const [sortCol, setSortCol] = useState<keyof QuickReportLine>('transactionDate');
  const [sortAsc, setSortAsc] = useState(true);

  // Modals & Add note
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [showZeroAmounts, setShowZeroAmounts] = useState(true);
  const [visibleCols, setVisibleCols] = useState({
    distributionAccount: true,
    transactionDate: true,
    transactionType: true,
    num: true,
    name: true,
    description: true,
    accountName: true,
    cleared: true,
    amount: true,
    balance: true,
  });
  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [savedReportName, setSavedReportName] = useState('');
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [reportNote, setReportNote] = useState('');
  const [infoModal, setInfoModal] = useState<'updates' | 'learn' | 'feedback' | null>(null);
  const [feedbackText, setFeedbackText] = useState('');

  const handlePeriodChange = (
    nextPeriod: 'since_90_days' | 'this_month' | 'this_quarter' | 'ytd' | 'all'
  ) => {
    setReportPeriod(nextPeriod);
    if (nextPeriod === 'since_90_days') {
      setFromDate('09/15/2026');
      setToDate('12/14/2026');
    } else if (nextPeriod === 'this_month') {
      setFromDate('12/01/2026');
      setToDate('12/14/2026');
    } else if (nextPeriod === 'this_quarter') {
      setFromDate('10/01/2026');
      setToDate('12/14/2026');
    } else if (nextPeriod === 'ytd') {
      setFromDate('01/01/2026');
      setToDate('12/14/2026');
    } else {
      setFromDate('01/01/2018');
      setToDate('12/31/2026');
    }
  };

  const handleAccountSelect = (nextId: string) => {
    setManualAccountId(nextId);
    const acc = activeAccounts.find((a) => a.id === nextId);
    if (acc) {
      router.replace(
        `/account-report?account=${encodeURIComponent(acc.name)}&id=${encodeURIComponent(acc.id)}`
      );
    }
  };

  // Gather matching ledger activity across all modules for selectedAccount
  const matchingLines = useMemo(() => {
    if (!selectedAccount) return [];
    const target = selectedAccount.name;
    const raw: QuickReportLine[] = [];

    bankRegisterTxs.forEach((tx) => {
      if (tx.accountName === target || tx.accountCategory === target) {
        const amt =
          tx.accountName === target
            ? (tx.deposit || 0) - (tx.payment || 0)
            : (tx.payment || 0) - (tx.deposit || 0);
        raw.push({
          id: `qr-br-${tx.id}`,
          distributionAccount: target,
          transactionDate: tx.date,
          transactionType: tx.txType,
          num: tx.refNo || '',
          name: tx.payee || '',
          description: tx.memo || tx.className || '',
          accountName: tx.accountName === target ? tx.accountCategory : tx.accountName,
          cleared: tx.reconcileStatus || '',
          amount: amt,
        });
      }
    });

    bills.forEach((b) => {
      const matchingBillLines = b.lines.filter((l) => l.category === target);
      if (matchingBillLines.length > 0) {
        matchingBillLines.forEach((l) => {
          raw.push({
            id: `qr-bill-${b.id}-${l.id}`,
            distributionAccount: target,
            transactionDate: b.billDate,
            transactionType: 'Bill',
            num: b.billNo,
            name: b.vendor,
            description: l.description || b.memo || '',
            accountName: 'Accounts payable',
            cleared: b.status === 'paid' ? 'R' : '',
            amount: l.amount,
          });
        });
      } else if (b.category === target) {
        raw.push({
          id: `qr-bill-${b.id}`,
          distributionAccount: target,
          transactionDate: b.billDate,
          transactionType: 'Bill',
          num: b.billNo,
          name: b.vendor,
          description: b.memo || '',
          accountName: 'Accounts payable',
          cleared: b.status === 'paid' ? 'R' : '',
          amount: b.amount,
        });
      }
    });

    recordedExpenses.forEach((ex) => {
      if (ex.primaryCategory === target || ex.paymentAccount === target) {
        raw.push({
          id: `qr-exp-${ex.id}`,
          distributionAccount: target,
          transactionDate: ex.paymentDate,
          transactionType: 'Expense',
          num: ex.refNo || '',
          name: ex.payee,
          description: ex.memo || '',
          accountName:
            ex.primaryCategory === target ? ex.paymentAccount : ex.primaryCategory,
          cleared: '',
          amount: ex.primaryCategory === target ? ex.total : -ex.total,
        });
      }
    });

    salesReceipts.forEach((sr) => {
      if (sr.depositTo === target) {
        raw.push({
          id: `qr-sr-${sr.id}`,
          distributionAccount: target,
          transactionDate: sr.date,
          transactionType: 'Sales Receipt',
          num: sr.receiptNo,
          name: sr.customerName,
          description: sr.paymentMethod ? `Paid via ${sr.paymentMethod}` : '',
          accountName: 'Services',
          cleared: '',
          amount: sr.total,
        });
      }
    });

    invoices.forEach((inv) => {
      if (target === 'Accounts Receivable (A/R)') {
        raw.push({
          id: `qr-inv-${inv.id}`,
          distributionAccount: target,
          transactionDate: inv.invoiceDate,
          transactionType: 'Invoice',
          num: inv.invoiceNo,
          name: inv.customerName,
          description: inv.terms ? `Terms: ${inv.terms}` : '',
          accountName: 'Services',
          cleared: '',
          amount: inv.total,
        });
      }
    });

    checks.forEach((chk) => {
      if (chk.bankAccount === target) {
        raw.push({
          id: `qr-chk-${chk.id}`,
          distributionAccount: target,
          transactionDate: chk.paymentDate,
          transactionType: 'Check',
          num: chk.checkNo,
          name: chk.payee,
          description: chk.memo || '',
          accountName: chk.lines[0]?.category || '-Split-',
          cleared: '',
          amount: -chk.amount,
        });
      } else {
        chk.lines.forEach((l) => {
          if (l.category === target) {
            raw.push({
              id: `qr-chk-${chk.id}-${l.id}`,
              distributionAccount: target,
              transactionDate: chk.paymentDate,
              transactionType: 'Check',
              num: chk.checkNo,
              name: chk.payee,
              description: l.description || chk.memo || '',
              accountName: chk.bankAccount,
              cleared: '',
              amount: l.amount,
            });
          }
        });
      }
    });

    journalEntries.forEach((je) => {
      je.lines.forEach((line) => {
        if (line.account === target) {
          raw.push({
            id: `qr-je-${je.id}-${line.id}`,
            distributionAccount: target,
            transactionDate: je.journalDate,
            transactionType: 'Journal Entry',
            num: je.journalNo,
            name: line.name || '',
            description: line.description || je.memo || '',
            accountName: '-Split-',
            cleared: '',
            amount: (line.debit || 0) - (line.credit || 0),
          });
        }
      });
    });

    const fromMs = parseSortableDate(fromDate);
    const toMs = parseSortableDate(toDate);

    return raw.filter((line) => {
      if (!showZeroAmounts && Math.abs(line.amount) < 0.001) return false;
      const t = parseSortableDate(line.transactionDate);
      if (fromMs && t && t < fromMs) return false;
      if (toMs && t && t > toMs) return false;
      return true;
    });
  }, [
    selectedAccount,
    bankRegisterTxs,
    bills,
    recordedExpenses,
    salesReceipts,
    invoices,
    checks,
    journalEntries,
    fromDate,
    toDate,
    showZeroAmounts,
  ]);

  const sortedRowsWithBalance = useMemo(() => {
    const sorted = [...matchingLines].sort((a, b) => {
      if (sortCol === 'transactionDate') {
        const diff =
          parseSortableDate(a.transactionDate) - parseSortableDate(b.transactionDate);
        return sortAsc ? diff : -diff;
      }
      if (sortCol === 'amount') {
        return sortAsc ? a.amount - b.amount : b.amount - a.amount;
      }
      const va = String(a[sortCol] || '');
      const vb = String(b[sortCol] || '');
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });

    return sorted.reduce<{
      rows: (QuickReportLine & { balance: number })[];
      running: number;
    }>(
      (acc, line) => {
        const next = Number((acc.running + line.amount).toFixed(2));
        acc.rows.push({ ...line, balance: next });
        acc.running = next;
        return acc;
      },
      { rows: [], running: 0 }
    ).rows;
  }, [matchingLines, sortCol, sortAsc]);

  const toggleSort = (col: keyof QuickReportLine) => {
    if (sortCol === col) {
      setSortAsc((v) => !v);
    } else {
      setSortCol(col);
      setSortAsc(true);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Distribution account',
      'Transaction date',
      'Transaction type',
      'Num',
      'Name',
      'Description',
      'Account Name',
      'Cleared',
      'Amount',
      'Balance',
    ];
    const rows = [
      headers,
      ...sortedRowsWithBalance.map((r) => [
        `"${r.distributionAccount}"`,
        r.transactionDate,
        r.transactionType,
        `"${r.num}"`,
        `"${r.name}"`,
        `"${r.description}"`,
        `"${r.accountName}"`,
        r.cleared,
        r.amount.toFixed(2),
        r.balance.toFixed(2),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `${(selectedAccount?.name || 'account').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-quickreport.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported Account QuickReport CSV');
  };

  const periodHeading =
    reportPeriod === 'since_90_days'
      ? `Since ${fromDate}`
      : `${fromDate} – ${toDate}`;

  const rowPad = density === 'Compact' ? 'py-2.5' : 'py-3.5';

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Unified Aligned Header */}
        <div className="space-y-2 border-b border-neutral-200 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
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
              <span className="font-medium text-neutral-900">Account QuickReport</span>
            </nav>

            <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-medium text-slate-700">
              <button
                type="button"
                onClick={() => setInfoModal('updates')}
                className="inline-flex items-center gap-1.5 hover:text-blue-700 hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Reporting updates</span>
              </button>
              <button
                type="button"
                onClick={() => setInfoModal('learn')}
                className="inline-flex items-center gap-1.5 hover:text-blue-700 hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Learn more</span>
              </button>
              <button
                type="button"
                onClick={() => setInfoModal('feedback')}
                className="inline-flex items-center gap-1.5 hover:text-blue-700 hover:underline"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Give feedback</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/chart-of-accounts"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-neutral-700 hover:text-neutral-950"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Back to chart of accounts</span>
                </Link>
                <Link
                  href="/reports"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-neutral-800 hover:underline"
                >
                  <span>All Reports</span>
                </Link>
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Account QuickReport
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-none border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-600" />
                <span>Customize</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSavedReportName(
                    `${selectedAccount?.name || 'Account'} QuickReport`
                  );
                  setSaveAsOpen(true);
                }}
                className="inline-flex h-9 items-center rounded-none bg-blue-700 px-4 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save As
              </button>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-end gap-4 rounded-none border border-slate-200 bg-white px-5 py-4">
          <div className="min-w-[230px] flex-1 max-w-xs">
            <label
              htmlFor="report-account-select"
              className="block text-[11.5px] font-medium text-neutral-500 mb-1"
            >
              Account
            </label>
            <select
              id="report-account-select"
              value={selectedAccount?.id || ''}
              onChange={(e) => handleAccountSelect(e.target.value)}
              className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] font-medium text-neutral-950 focus:border-blue-700 focus:outline-none"
            >
              {activeAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.parentName ? `${acc.parentName} : ${acc.name}` : acc.name} (
                  {acc.accountType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="report-period-select"
              className="block text-[11.5px] font-medium text-neutral-500 mb-1"
            >
              Report period
            </label>
            <select
              id="report-period-select"
              value={reportPeriod}
              onChange={(e) =>
                handlePeriodChange(
                  e.target.value as
                    | 'since_90_days'
                    | 'this_month'
                    | 'this_quarter'
                    | 'ytd'
                    | 'all'
                )
              }
              className="h-9 min-w-[160px] rounded-none border border-slate-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-blue-700 focus:outline-none"
            >
              <option value="since_90_days">Since 90 days ago</option>
              <option value="this_month">This month</option>
              <option value="this_quarter">This quarter</option>
              <option value="ytd">This year to date</option>
              <option value="all">All dates</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="report-from-input"
              className="block text-[11.5px] font-medium text-neutral-500 mb-1"
            >
              From
            </label>
            <input
              id="report-from-input"
              type="text"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 w-36 rounded-none border border-slate-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="report-to-input"
              className="block text-[11.5px] font-medium text-neutral-500 mb-1"
            >
              To
            </label>
            <input
              id="report-to-input"
              type="text"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 w-36 rounded-none border border-slate-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>
        </div>

        {/* Pure White Report Sheet */}
        <div className="mx-auto w-full max-w-[1200px] rounded-none border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Report Toolbar */}
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3 text-[12px] text-neutral-600">
            <div className="relative">
              <button
                type="button"
                onClick={() => setDensityOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 font-medium text-neutral-700 hover:text-neutral-950"
              >
                <span>{density} | 100%</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {densityOpen && (
                <div className="absolute left-0 top-7 z-30 w-36 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                  {(['Compact', 'Cozy'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setDensity(d);
                        setDensityOpen(false);
                      }}
                      className="block w-full px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                    >
                      {d} | 100%
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => showToast('Report refreshed')}
                title="Refresh report"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEmailOpen(true)}
                title="Email report"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              >
                <Mail className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                title="Print report"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              >
                <Printer className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                title="Export CSV"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                title="More report options"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Report Centered Heading */}
          <div className="border-b border-neutral-100 px-6 py-6 text-center">
            <h2 className="text-lg font-semibold text-neutral-950">ManageKube LLC</h2>
            <p className="mt-0.5 text-[13px] font-medium text-neutral-800">
              Account QuickReport —{' '}
              {selectedAccount?.parentName
                ? `${selectedAccount.parentName} : ${selectedAccount.name}`
                : selectedAccount?.name || 'All Accounts'}
            </p>
            <p className="mt-0.5 text-[12px] text-neutral-500 tabular-nums">
              {periodHeading}
            </p>
          </div>

          {/* Info Banner when empty */}
          {sortedRowsWithBalance.length === 0 && (
            <div className="mx-6 mt-5 flex items-center gap-3 rounded border border-neutral-200 bg-neutral-50 px-4 py-3 text-[12.5px] font-medium text-neutral-700">
              <Info className="h-4 w-4 shrink-0 text-neutral-500" />
              <span>
                Your selection doesn&apos;t have any info. Change your selection or start a new search.
              </span>
            </div>
          )}

          {/* Report Table */}
          <div className="p-6 overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="border-y border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-700">
                <tr>
                  {visibleCols.distributionAccount && (
                    <th className="px-2.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('distributionAccount')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Distribution account</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.transactionDate && (
                    <th className="px-2.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('transactionDate')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Transaction date</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.transactionType && (
                    <th className="px-2.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('transactionType')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Transaction type</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.num && (
                    <th className="px-2.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('num')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Num</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.name && (
                    <th className="px-2.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Name</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.description && (
                    <th className="px-2.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('description')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Description</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.accountName && (
                    <th className="px-2.5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('accountName')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Account Name</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.cleared && (
                    <th className="px-2.5 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleSort('cleared')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Cleared</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.amount && (
                    <th className="px-2.5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('amount')}
                        className="inline-flex items-center gap-1 uppercase hover:text-neutral-950"
                      >
                        <span>Amount</span>
                        <ArrowUpDown className="h-3 w-3 text-neutral-400" />
                      </button>
                    </th>
                  )}
                  {visibleCols.balance && (
                    <th className="px-2.5 py-3 text-right">Balance</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {sortedRowsWithBalance.map((row) => (
                  <tr key={row.id} className="hover:bg-neutral-50/70">
                    {visibleCols.distributionAccount && (
                      <td className={`px-2.5 ${rowPad} font-medium text-neutral-950`}>
                        {row.distributionAccount}
                      </td>
                    )}
                    {visibleCols.transactionDate && (
                      <td className={`px-2.5 ${rowPad} whitespace-nowrap text-neutral-700 tabular-nums`}>
                        {row.transactionDate}
                      </td>
                    )}
                    {visibleCols.transactionType && (
                      <td className={`px-2.5 ${rowPad} whitespace-nowrap text-neutral-700`}>
                        {row.transactionType}
                      </td>
                    )}
                    {visibleCols.num && (
                      <td className={`px-2.5 ${rowPad} text-neutral-600 tabular-nums`}>
                        {row.num || '—'}
                      </td>
                    )}
                    {visibleCols.name && (
                      <td className={`px-2.5 ${rowPad} font-medium text-neutral-900`}>
                        {row.name || '—'}
                      </td>
                    )}
                    {visibleCols.description && (
                      <td className={`px-2.5 ${rowPad} text-neutral-600`}>
                        {row.description || '—'}
                      </td>
                    )}
                    {visibleCols.accountName && (
                      <td className={`px-2.5 ${rowPad} text-neutral-700`}>
                        {row.accountName || '—'}
                      </td>
                    )}
                    {visibleCols.cleared && (
                      <td className={`px-2.5 ${rowPad} text-center text-neutral-700`}>
                        {row.cleared || '—'}
                      </td>
                    )}
                    {visibleCols.amount && (
                      <td className={`px-2.5 ${rowPad} whitespace-nowrap text-right font-medium text-neutral-900 tabular-nums`}>
                        {fmtMoney(row.amount)}
                      </td>
                    )}
                    {visibleCols.balance && (
                      <td className={`px-2.5 ${rowPad} whitespace-nowrap text-right font-semibold text-neutral-950 tabular-nums`}>
                        {fmtMoney(row.balance)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Note & Timestamp Footer */}
          <div className="border-t border-neutral-200 px-6 py-4 space-y-3">
            {noteOpen && (
              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="Enter a note to attach to this report..."
                  className="w-full rounded-none border border-slate-300 bg-white px-3 py-2 text-[12.5px] text-neutral-900 focus:border-blue-700 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setNoteOpen(false)}
                    className="h-7 rounded-md border border-neutral-300 bg-white px-3 text-[12px] font-medium text-neutral-700"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <button
                type="button"
                onClick={() => setNoteOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 font-medium text-neutral-800 hover:underline"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{reportNote ? 'Edit note' : 'Add note'}</span>
              </button>
              <span className="text-neutral-500">
                Monday, December 14, 2026 02:50 AM GMT-06:00
              </span>
            </div>

            {reportNote && !noteOpen && (
              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2 text-[12.5px] text-neutral-800">
                {reportNote}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customize Report Modal */}
      <AnimatePresence>
        {customizeOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setCustomizeOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-none border border-slate-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-neutral-200 pb-3">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Customize Report
                </h3>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-800">
                  <input
                    type="checkbox"
                    checked={showZeroAmounts}
                    onChange={(e) => setShowZeroAmounts(e.target.checked)}
                    className="h-4 w-4 rounded border-neutral-300 text-neutral-900 accent-blue-700"
                  />
                  <span>Include $0.00 transactions</span>
                </label>

                <div className="border-t border-neutral-200 pt-3">
                  <div className="text-[11.5px] font-semibold uppercase tracking-wide text-neutral-500 mb-2">
                    Visible Columns
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[12.5px]">
                    {(
                      [
                        ['distributionAccount', 'Distribution account'],
                        ['transactionDate', 'Transaction date'],
                        ['transactionType', 'Transaction type'],
                        ['num', 'Num'],
                        ['name', 'Name'],
                        ['description', 'Description'],
                        ['accountName', 'Account Name'],
                        ['cleared', 'Cleared'],
                        ['amount', 'Amount'],
                        ['balance', 'Balance'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex cursor-pointer items-center gap-2 text-neutral-800">
                        <input
                          type="checkbox"
                          checked={visibleCols[key]}
                          onChange={(e) =>
                            setVisibleCols((prev) => ({
                              ...prev,
                              [key]: e.target.checked,
                            }))
                          }
                          className="h-3.5 w-3.5 rounded border-neutral-300 text-neutral-900 accent-blue-700"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="h-8 rounded-none bg-blue-700 px-4 text-[12.5px] font-medium text-white hover:bg-blue-800"
                >
                  Run report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Save As Modal */}
      <AnimatePresence>
        {saveAsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setSaveAsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-none border border-slate-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Save Custom Report
                </h3>
                <button
                  type="button"
                  onClick={() => setSaveAsOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                  Report name
                </label>
                <input
                  type="text"
                  value={savedReportName}
                  onChange={(e) => setSavedReportName(e.target.value)}
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-neutral-950"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSaveAsOpen(false)}
                  className="h-8 rounded-none border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveCustomReport({
                      name: savedReportName || `${selectedAccount?.name || 'Account'} QuickReport`,
                      baseReportId: 'transaction-detail-by-account',
                      group: 'QuickReport',
                      dateRange:
                        reportPeriod === 'this_quarter'
                          ? 'this_quarter'
                          : reportPeriod === 'this_month'
                            ? 'this_month'
                            : reportPeriod === 'ytd'
                              ? 'ytd'
                              : reportPeriod === 'all'
                                ? 'all'
                                : 'since_90_days',
                    });
                    setSaveAsOpen(false);
                  }}
                  className="h-8 rounded-none bg-blue-700 px-4 text-[12.5px] font-medium text-white hover:bg-blue-800"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Email Report Modal */}
      <AnimatePresence>
        {emailOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setEmailOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-none border border-slate-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Email Account QuickReport
                </h3>
                <button
                  type="button"
                  onClick={() => setEmailOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                  Recipient email
                </label>
                <input
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="finance@managekube.com"
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-neutral-950"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEmailOpen(false)}
                  className="h-8 rounded-none border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailOpen(false);
                    showToast(`Sent report to ${emailTo || 'recipient'}`);
                  }}
                  className="h-8 rounded-none bg-blue-700 px-4 text-[12.5px] font-medium text-white hover:bg-blue-800"
                >
                  Send report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info / Updates / Feedback Modal */}
      <AnimatePresence>
        {infoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setInfoModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-none border border-slate-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  {infoModal === 'updates'
                    ? 'Reporting Updates'
                    : infoModal === 'learn'
                      ? 'About Account QuickReports'
                      : 'Give Report Feedback'}
                </h3>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {infoModal === 'feedback' ? (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Tell us how we can improve Account QuickReports..."
                    className="w-full rounded-none border border-slate-300 bg-white px-3 py-2 text-[13px]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setInfoModal(null)}
                      className="h-8 rounded-none border border-slate-300 bg-white px-3 text-[12.5px]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInfoModal(null);
                        setFeedbackText('');
                        showToast('Thank you for your feedback');
                      }}
                      className="h-8 rounded-none bg-blue-700 px-4 text-[12.5px] font-medium text-white hover:bg-blue-800"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-[13px] text-neutral-600">
                    {infoModal === 'updates'
                      ? 'Account QuickReports now pull live activity from Bills, Expenses, Sales Receipts, Invoices, Checks, Bank Registers, and Journal Entries with customizable column visibility and CSV export.'
                      : 'Use Account QuickReport to inspect every transaction posted to an Income, COGS, Expense, or Balance Sheet account across custom date windows.'}
                  </p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setInfoModal(null)}
                      className="h-8 rounded-none bg-blue-700 px-4 text-[12.5px] font-medium text-white hover:bg-blue-800"
                    >
                      Got it
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
