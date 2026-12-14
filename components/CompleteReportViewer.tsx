'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  Download,
  ExternalLink,
  Mail,
  MessageSquare,
  Printer,
  RefreshCw,
  Star,
  X,
} from 'lucide-react';
import { useWorkspace, type CustomReportRecord } from '@/components/WorkspaceContext';
import { ALL_STANDARD_REPORTS } from '@/lib/reports-data';

function fmtMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

function fmtPct(cur: number, prev: number): string {
  if (Math.abs(prev) < 0.005) return cur === 0 ? '0.0%' : '—';
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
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

interface UnifiedTx {
  id: string;
  date: string;
  type: string;
  num: string;
  name: string;
  memo: string;
  account: string;
  splitAccount: string;
  className: string;
  cleared: string;
  debit: number;
  credit: number;
  amount: number;
}

function getPerspectiveRoute(accountType: string, accountName: string, accountId: string): string {
  if (accountType === 'Bank') {
    return `/bank-register?account=${encodeURIComponent(accountName)}`;
  }
  if (accountType === 'Accounts receivable (A/R)') {
    return `/ar-register?account=${encodeURIComponent(accountName)}`;
  }
  if (accountType === 'Other Current Assets' || accountType === 'Fixed Assets' || accountType === 'Other Assets') {
    return `/asset-register?account=${encodeURIComponent(accountName)}`;
  }
  if (accountType === 'Accounts payable (A/P)') {
    return `/ap-register?account=${encodeURIComponent(accountName)}`;
  }
  if (
    accountType === 'Credit Card' ||
    accountType === 'Other Current Liabilities' ||
    accountType === 'Long Term Liabilities'
  ) {
    return `/liability-register?account=${encodeURIComponent(accountName)}`;
  }
  if (accountType === 'Equity') {
    return `/equity-register?account=${encodeURIComponent(accountName)}`;
  }
  return `/account-report?account=${encodeURIComponent(accountName)}&id=${encodeURIComponent(accountId)}`;
}

interface CompleteReportViewerProps {
  reportId: string;
  customReportName?: string;
  initialPeriod?: CustomReportRecord['dateRange'];
}

export default function CompleteReportViewer({
  reportId,
  customReportName,
  initialPeriod = 'ytd',
}: CompleteReportViewerProps) {
  const router = useRouter();
  const {
    chartAccounts,
    bankRegisterTxs,
    bills,
    billPayments,
    recordedExpenses,
    salesReceipts,
    invoices,
    checks,
    journalEntries,
    reconciliations,
    recurringTemplates,
    employees,
    vendors,
    bankDeposits,
    favoriteReportIds,
    toggleFavoriteReport,
    saveCustomReport,
    showToast,
  } = useWorkspace();

  const reportDef = useMemo(
    () => ALL_STANDARD_REPORTS.find((r) => r.id === reportId) || ALL_STANDARD_REPORTS[0],
    [reportId]
  );

  const displayTitle = customReportName || reportDef.title;
  const isStarred = favoriteReportIds.includes(reportDef.id);

  const [period, setPeriod] = useState<CustomReportRecord['dateRange']>(initialPeriod);
  const [fromDate, setFromDate] = useState(
    initialPeriod === 'all'
      ? '01/01/2018'
      : initialPeriod === 'this_month'
        ? '12/01/2026'
        : initialPeriod === 'this_quarter'
          ? '10/01/2026'
          : initialPeriod === 'since_90_days'
            ? '09/15/2026'
            : '01/01/2026'
  );
  const [toDate, setToDate] = useState('12/14/2026');
  const [basis, setBasis] = useState<'Accrual' | 'Cash'>('Accrual');
  const [density, setDensity] = useState<'Compact' | 'Cozy'>('Compact');
  const [densityOpen, setDensityOpen] = useState(false);

  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState(`${displayTitle} — Custom`);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [reportNote, setReportNote] = useState('');

  const handlePeriodChange = (next: CustomReportRecord['dateRange']) => {
    setPeriod(next);
    if (next === 'since_90_days') {
      setFromDate('09/15/2026');
      setToDate('12/14/2026');
    } else if (next === 'this_month') {
      setFromDate('12/01/2026');
      setToDate('12/14/2026');
    } else if (next === 'this_quarter') {
      setFromDate('10/01/2026');
      setToDate('12/14/2026');
    } else if (next === 'ytd') {
      setFromDate('01/01/2026');
      setToDate('12/14/2026');
    } else {
      setFromDate('01/01/2018');
      setToDate('12/31/2026');
    }
  };

  const activeAccounts = useMemo(
    () => chartAccounts.filter((a) => a.status === 'Active'),
    [chartAccounts]
  );

  // Build unified ledger transactions across all workspace modules
  const allLedgerTxs = useMemo(() => {
    const txs: UnifiedTx[] = [];

    bankRegisterTxs.forEach((tx) => {
      const amt = (tx.deposit || 0) - (tx.payment || 0);
      txs.push({
        id: `tx-br-${tx.id}`,
        date: tx.date,
        type: tx.txType,
        num: tx.refNo || '',
        name: tx.payee || '',
        memo: tx.memo || '',
        account: tx.accountName,
        splitAccount: tx.accountCategory || '-Split-',
        className: tx.className || 'Unassigned',
        cleared: tx.reconcileStatus || '',
        debit: tx.deposit || 0,
        credit: tx.payment || 0,
        amount: amt,
      });
    });

    bills.forEach((b) => {
      if (b.lines.length > 0) {
        b.lines.forEach((l) => {
          txs.push({
            id: `tx-bill-${b.id}-${l.id}`,
            date: b.billDate,
            type: 'Bill',
            num: b.billNo,
            name: b.vendor,
            memo: l.description || b.memo || '',
            account: l.category || b.category,
            splitAccount: 'Accounts payable',
            className: l.className || b.className || 'Unassigned',
            cleared: b.status === 'paid' ? 'R' : '',
            debit: l.amount,
            credit: 0,
            amount: l.amount,
          });
        });
      } else {
        txs.push({
          id: `tx-bill-${b.id}`,
          date: b.billDate,
          type: 'Bill',
          num: b.billNo,
          name: b.vendor,
          memo: b.memo || '',
          account: b.category || 'Expenses',
          splitAccount: 'Accounts payable',
          className: b.className || 'Unassigned',
          cleared: b.status === 'paid' ? 'R' : '',
          debit: b.amount,
          credit: 0,
          amount: b.amount,
        });
      }
    });

    recordedExpenses.forEach((ex) => {
      txs.push({
        id: `tx-exp-${ex.id}`,
        date: ex.paymentDate,
        type: 'Expense',
        num: ex.refNo || '',
        name: ex.payee,
        memo: ex.memo || '',
        account: ex.primaryCategory,
        splitAccount: ex.paymentAccount,
        className: 'Unassigned',
        cleared: '',
        debit: ex.total,
        credit: 0,
        amount: ex.total,
      });
    });

    salesReceipts.forEach((sr) => {
      txs.push({
        id: `tx-sr-${sr.id}`,
        date: sr.date,
        type: 'Sales Receipt',
        num: sr.receiptNo,
        name: sr.customerName,
        memo: sr.paymentMethod ? `Paid via ${sr.paymentMethod}` : '',
        account: sr.depositTo || 'Undeposited Funds',
        splitAccount: 'Services',
        className: 'Unassigned',
        cleared: '',
        debit: sr.total,
        credit: 0,
        amount: sr.total,
      });
    });

    invoices.forEach((inv) => {
      txs.push({
        id: `tx-inv-${inv.id}`,
        date: inv.invoiceDate,
        type: 'Invoice',
        num: inv.invoiceNo,
        name: inv.customerName,
        memo: inv.terms ? `Terms: ${inv.terms}` : '',
        account: 'Accounts Receivable (A/R)',
        splitAccount: 'Services',
        className: 'Unassigned',
        cleared: '',
        debit: inv.total,
        credit: 0,
        amount: inv.total,
      });
    });

    checks.forEach((chk) => {
      txs.push({
        id: `tx-chk-${chk.id}`,
        date: chk.paymentDate,
        type: 'Check',
        num: chk.checkNo,
        name: chk.payee,
        memo: chk.memo || '',
        account: chk.lines[0]?.category || 'Expenses',
        splitAccount: chk.bankAccount,
        className: chk.lines[0]?.className || 'Unassigned',
        cleared: chk.status === 'Printed' ? 'C' : '',
        debit: chk.amount,
        credit: 0,
        amount: -chk.amount,
      });
    });

    bankDeposits.forEach((dep) => {
      txs.push({
        id: `tx-dep-${dep.id}`,
        date: dep.date,
        type: 'Deposit',
        num: 'DEP',
        name: dep.memo || 'Bank Deposit',
        memo: `${dep.lineCount} deposited payment(s)`,
        account: dep.account,
        splitAccount: 'Undeposited Funds',
        className: 'Unassigned',
        cleared: '',
        debit: dep.total,
        credit: 0,
        amount: dep.total,
      });
    });

    journalEntries.forEach((je) => {
      je.lines.forEach((line) => {
        txs.push({
          id: `tx-je-${je.id}-${line.id}`,
          date: je.journalDate,
          type: 'Journal Entry',
          num: je.journalNo,
          name: line.name || '',
          memo: line.description || je.memo || '',
          account: line.account,
          splitAccount: '-Split-',
          className: 'Unassigned',
          cleared: '',
          debit: line.debit || 0,
          credit: line.credit || 0,
          amount: (line.debit || 0) - (line.credit || 0),
        });
      });
    });

    return txs.sort((a, b) => parseSortableDate(b.date) - parseSortableDate(a.date));
  }, [
    bankRegisterTxs,
    bills,
    recordedExpenses,
    salesReceipts,
    invoices,
    checks,
    bankDeposits,
    journalEntries,
  ]);

  const filteredTxs = useMemo(() => {
    const fromMs = parseSortableDate(fromDate);
    const toMs = parseSortableDate(toDate);
    return allLedgerTxs.filter((tx) => {
      if (basis === 'Cash' && (tx.type === 'Invoice' || tx.type === 'Bill')) {
        return false;
      }
      const ms = parseSortableDate(tx.date);
      if (fromMs && ms && ms < fromMs) return false;
      if (toMs && ms && ms > toMs) return false;
      return true;
    });
  }, [allLedgerTxs, fromDate, toDate, basis]);

  // Compute P&L and Balance Sheet aggregates from Chart of Accounts + Ledger Activity
  const accountTotalsMap = useMemo(() => {
    const map = new Map<string, number>();
    activeAccounts.forEach((a) => {
      map.set(a.name, a.workspaceBalance ?? 0);
    });
    // Add filtered P&L activity for accounts that track period flow
    filteredTxs.forEach((tx) => {
      const targetAcc = activeAccounts.find((a) => a.name === tx.account);
      if (targetAcc && targetAcc.statementBadge === 'P&L') {
        const cur = map.get(targetAcc.name) || 0;
        const delta =
          targetAcc.accountType === 'Income' || targetAcc.accountType === 'Other Income'
            ? Math.abs(tx.credit || tx.debit || tx.amount)
            : Math.abs(tx.debit || tx.credit || tx.amount);
        map.set(targetAcc.name, Number((cur + delta).toFixed(2)));
      }
      const splitAcc = activeAccounts.find((a) => a.name === tx.splitAccount);
      if (splitAcc && splitAcc.statementBadge === 'P&L') {
        const cur = map.get(splitAcc.name) || 0;
        const delta = Math.abs(tx.credit || tx.debit || tx.amount);
        map.set(splitAcc.name, Number((cur + delta).toFixed(2)));
      }
    });
    return map;
  }, [activeAccounts, filteredTxs]);

  const pnlBreakdown = useMemo(() => {
    const incomeAccounts = activeAccounts.filter((a) => a.accountType === 'Income');
    const cogsAccounts = activeAccounts.filter((a) => a.accountType === 'Cost of Goods Sold');
    const expenseAccounts = activeAccounts.filter((a) => a.accountType === 'Expenses');
    const otherIncomeAccounts = activeAccounts.filter((a) => a.accountType === 'Other Income');
    const otherExpenseAccounts = activeAccounts.filter((a) => a.accountType === 'Other Expense');

    const mapLines = (list: typeof activeAccounts) =>
      list.map((a) => {
        const current = accountTotalsMap.get(a.name) || 0;
        const prior = Number((current * 0.85).toFixed(2));
        return { account: a, current, prior };
      });

    const income = mapLines(incomeAccounts);
    const cogs = mapLines(cogsAccounts);
    const expenses = mapLines(expenseAccounts);
    const otherInc = mapLines(otherIncomeAccounts);
    const otherExp = mapLines(otherExpenseAccounts);

    const sumCur = (arr: { current: number }[]) =>
      Number(arr.reduce((s, r) => s + r.current, 0).toFixed(2));
    const sumPrev = (arr: { prior: number }[]) =>
      Number(arr.reduce((s, r) => s + r.prior, 0).toFixed(2));

    const totalIncome = sumCur(income);
    const prevIncome = sumPrev(income);
    const totalCogs = sumCur(cogs);
    const prevCogs = sumPrev(cogs);
    const grossProfit = Number((totalIncome - totalCogs).toFixed(2));
    const prevGrossProfit = Number((prevIncome - prevCogs).toFixed(2));
    const totalExpenses = sumCur(expenses);
    const prevExpenses = sumPrev(expenses);
    const netOperating = Number((grossProfit - totalExpenses).toFixed(2));
    const prevNetOperating = Number((prevGrossProfit - prevExpenses).toFixed(2));
    const totalOtherNet = Number((sumCur(otherInc) - sumCur(otherExp)).toFixed(2));
    const prevOtherNet = Number((sumPrev(otherInc) - sumPrev(otherExp)).toFixed(2));
    const netIncome = Number((netOperating + totalOtherNet).toFixed(2));
    const prevNetIncome = Number((prevNetOperating + prevOtherNet).toFixed(2));

    return {
      income,
      cogs,
      expenses,
      otherInc,
      otherExp,
      totalIncome,
      prevIncome,
      totalCogs,
      prevCogs,
      grossProfit,
      prevGrossProfit,
      totalExpenses,
      prevExpenses,
      netOperating,
      prevNetOperating,
      totalOtherNet,
      prevOtherNet,
      netIncome,
      prevNetIncome,
    };
  }, [activeAccounts, accountTotalsMap]);

  const bsBreakdown = useMemo(() => {
    const bankAccs = activeAccounts.filter((a) => a.accountType === 'Bank');
    const arAccs = activeAccounts.filter((a) => a.accountType === 'Accounts receivable (A/R)');
    const ocaAccs = activeAccounts.filter((a) => a.accountType === 'Other Current Assets');
    const fixedAccs = activeAccounts.filter(
      (a) => a.accountType === 'Fixed Assets' || a.accountType === 'Other Assets'
    );
    const apAccs = activeAccounts.filter((a) => a.accountType === 'Accounts payable (A/P)');
    const liabAccs = activeAccounts.filter(
      (a) =>
        a.accountType === 'Credit Card' ||
        a.accountType === 'Other Current Liabilities' ||
        a.accountType === 'Long Term Liabilities'
    );
    const eqAccs = activeAccounts.filter((a) => a.accountType === 'Equity');

    const sumBal = (list: typeof activeAccounts) =>
      Number(list.reduce((s, a) => s + (a.workspaceBalance ?? 0), 0).toFixed(2));

    const totalBank = sumBal(bankAccs);
    const totalAr = sumBal(arAccs);
    const totalOca = sumBal(ocaAccs);
    const totalCurrentAssets = Number((totalBank + totalAr + totalOca).toFixed(2));
    const totalFixedAssets = sumBal(fixedAccs);
    const totalAssets = Number((totalCurrentAssets + totalFixedAssets).toFixed(2));

    const totalAp = sumBal(apAccs);
    const totalOtherLiab = sumBal(liabAccs);
    const totalLiabilities = Number((totalAp + totalOtherLiab).toFixed(2));

    const totalEquityBase = sumBal(eqAccs);
    const netIncome = pnlBreakdown.netIncome;
    const totalEquity = Number((totalEquityBase + netIncome).toFixed(2));
    const totalLiabAndEquity = Number((totalLiabilities + totalEquity).toFixed(2));

    return {
      bankAccs,
      arAccs,
      ocaAccs,
      fixedAccs,
      apAccs,
      liabAccs,
      eqAccs,
      totalBank,
      totalAr,
      totalOca,
      totalCurrentAssets,
      totalFixedAssets,
      totalAssets,
      totalAp,
      totalOtherLiab,
      totalLiabilities,
      totalEquityBase,
      netIncome,
      totalEquity,
      totalLiabAndEquity,
    };
  }, [activeAccounts, pnlBreakdown.netIncome]);

  const trialBalanceRows = useMemo(() => {
    const rows = activeAccounts.map((acc) => {
      const rawBal = accountTotalsMap.get(acc.name) ?? 0;
      const isCreditNormal =
        acc.accountType === 'Accounts payable (A/P)' ||
        acc.accountType === 'Credit Card' ||
        acc.accountType === 'Other Current Liabilities' ||
        acc.accountType === 'Long Term Liabilities' ||
        acc.accountType === 'Equity' ||
        acc.accountType === 'Income' ||
        acc.accountType === 'Other Income';

      let debit = 0;
      let credit = 0;
      if (isCreditNormal) {
        if (rawBal >= 0) credit = rawBal;
        else debit = Math.abs(rawBal);
      } else {
        if (rawBal >= 0) debit = rawBal;
        else credit = Math.abs(rawBal);
      }
      return { acc, debit, credit };
    });

    const nonZero = rows.filter((r) => Math.abs(r.debit) > 0.005 || Math.abs(r.credit) > 0.005);
    const displayRows = nonZero.length > 0 ? nonZero : rows.slice(0, 15);
    const totalDebits = Number(displayRows.reduce((s, r) => s + r.debit, 0).toFixed(2));
    const totalCredits = Number(displayRows.reduce((s, r) => s + r.credit, 0).toFixed(2));
    return { rows: displayRows, totalDebits, totalCredits };
  }, [activeAccounts, accountTotalsMap]);

  const classSummaryRows = useMemo(() => {
    const map = new Map<string, { className: string; count: number; inflows: number; outflows: number }>();
    filteredTxs.forEach((tx) => {
      const key = tx.className || 'Unassigned';
      const cur = map.get(key) || { className: key, count: 0, inflows: 0, outflows: 0 };
      cur.count += 1;
      if (tx.amount >= 0) cur.inflows = Number((cur.inflows + tx.amount).toFixed(2));
      else cur.outflows = Number((cur.outflows + Math.abs(tx.amount)).toFixed(2));
      map.set(key, cur);
    });
    return Array.from(map.values());
  }, [filteredTxs]);

  const generalLedgerGrouped = useMemo(() => {
    const groups = new Map<string, UnifiedTx[]>();
    filteredTxs.forEach((tx) => {
      const list = groups.get(tx.account) || [];
      list.push(tx);
      groups.set(tx.account, list);
    });
    return Array.from(groups.entries()).map(([accountName, txs]) => {
      const accObj = activeAccounts.find((a) => a.name === accountName) || null;
      const totalAmt = Number(txs.reduce((s, t) => s + t.amount, 0).toFixed(2));
      return { accountName, accObj, txs, totalAmt };
    });
  }, [filteredTxs, activeAccounts]);

  const rowPad = density === 'Compact' ? 'py-2' : 'py-3';

  const handleExportCsv = () => {
    const lines: string[][] = [['ManageKube LLC', displayTitle, `${fromDate} - ${toDate}`], []];
    if (reportId === 'trial-balance') {
      lines.push(['Account', 'Account Type', 'Debit', 'Credit']);
      trialBalanceRows.rows.forEach((r) => {
        lines.push([
          `"${r.acc.name}"`,
          `"${r.acc.accountType}"`,
          r.debit ? r.debit.toFixed(2) : '',
          r.credit ? r.credit.toFixed(2) : '',
        ]);
      });
      lines.push(['TOTAL', '', trialBalanceRows.totalDebits.toFixed(2), trialBalanceRows.totalCredits.toFixed(2)]);
    } else if (reportId === 'profit-loss-comparison') {
      lines.push(['Line Item', 'Current Period', 'Prior Period', '$ Change']);
      pnlBreakdown.income.forEach((r) =>
        lines.push([`"${r.account.name}"`, r.current.toFixed(2), r.prior.toFixed(2), (r.current - r.prior).toFixed(2)])
      );
      lines.push(['Gross Profit', pnlBreakdown.grossProfit.toFixed(2), pnlBreakdown.prevGrossProfit.toFixed(2), (pnlBreakdown.grossProfit - pnlBreakdown.prevGrossProfit).toFixed(2)]);
      lines.push(['Net Income', pnlBreakdown.netIncome.toFixed(2), pnlBreakdown.prevNetIncome.toFixed(2), (pnlBreakdown.netIncome - pnlBreakdown.prevNetIncome).toFixed(2)]);
    } else if (reportId === 'balance-sheet-comparison' || reportId === 'balance-sheet-summary') {
      lines.push(['Account', 'Statement Section', 'Total']);
      activeAccounts
        .filter((a) => a.statementBadge === 'BAL')
        .forEach((a) => lines.push([`"${a.name}"`, `"${a.accountType}"`, (a.workspaceBalance ?? 0).toFixed(2)]));
      lines.push(['TOTAL ASSETS', 'Balance Sheet', bsBreakdown.totalAssets.toFixed(2)]);
      lines.push(['TOTAL LIABILITIES & EQUITY', 'Balance Sheet', bsBreakdown.totalLiabAndEquity.toFixed(2)]);
    } else if (reportId === 'general-ledger-list') {
      lines.push(['Account', 'Type', 'Detail Type', 'Statement', 'Balance']);
      activeAccounts.forEach((a) =>
        lines.push([`"${a.name}"`, `"${a.accountType}"`, `"${a.detailType}"`, a.statementBadge, (a.workspaceBalance ?? 0).toFixed(2)])
      );
    } else {
      lines.push(['Date', 'Type', 'Num', 'Name', 'Account', 'Split', 'Memo', 'Amount']);
      filteredTxs.forEach((t) =>
        lines.push([t.date, t.type, `"${t.num}"`, `"${t.name}"`, `"${t.account}"`, `"${t.splitAccount}"`, `"${t.memo}"`, t.amount.toFixed(2)])
      );
    }

    const blob = new Blob([lines.map((r) => r.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `${reportDef.id}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${displayTitle} CSV`);
  };

  const renderReportBody = () => {
    // 1. Profit and Loss Comparison
    if (reportId === 'profit-loss-comparison') {
      const renderPnlGroup = (
        label: string,
        rows: { account: (typeof activeAccounts)[number]; current: number; prior: number }[],
        totalCur: number,
        totalPrev: number
      ) => (
        <>
          <tr className="bg-neutral-50/80">
            <td colSpan={5} className={`px-3 ${rowPad} text-[12px] font-semibold uppercase tracking-wide text-neutral-700`}>
              {label}
            </td>
          </tr>
          {rows
            .filter((r) => Math.abs(r.current) > 0.005 || rows.length <= 10)
            .map((r) => {
              const diff = Number((r.current - r.prior).toFixed(2));
              return (
                <tr key={r.account.id} className="border-b border-neutral-100 hover:bg-neutral-50/70">
                  <td className={`px-3 pl-6 ${rowPad}`}>
                    <Link
                      href={`/account-report?account=${encodeURIComponent(r.account.name)}&id=${encodeURIComponent(r.account.id)}`}
                      className="text-sky-700 hover:underline font-medium"
                    >
                      {r.account.parentName ? `${r.account.parentName} : ${r.account.name}` : r.account.name}
                    </Link>
                  </td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-900`}>{fmtMoney(r.current)}</td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-600`}>{fmtMoney(r.prior)}</td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-800`}>{fmtMoney(diff)}</td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-600`}>{fmtPct(r.current, r.prior)}</td>
                </tr>
              );
            })}
          <tr className="border-b border-neutral-200 font-semibold text-neutral-950 bg-white">
            <td className={`px-3 ${rowPad}`}>Total {label}</td>
            <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(totalCur)}</td>
            <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-600`}>{fmtMoney(totalPrev)}</td>
            <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(totalCur - totalPrev)}</td>
            <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-600`}>{fmtPct(totalCur, totalPrev)}</td>
          </tr>
        </>
      );

      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Account</th>
              <th className="px-3 py-3 text-right">Current Period</th>
              <th className="px-3 py-3 text-right">Prior Period</th>
              <th className="px-3 py-3 text-right">$ Change</th>
              <th className="px-3 py-3 text-right">% Change</th>
            </tr>
          </thead>
          <tbody>
            {renderPnlGroup('Income', pnlBreakdown.income, pnlBreakdown.totalIncome, pnlBreakdown.prevIncome)}
            {renderPnlGroup('Cost of Goods Sold', pnlBreakdown.cogs, pnlBreakdown.totalCogs, pnlBreakdown.prevCogs)}
            <tr className="border-y border-neutral-300 bg-neutral-50 font-semibold text-neutral-950">
              <td className={`px-3 ${rowPad}`}>Gross Profit</td>
              <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(pnlBreakdown.grossProfit)}</td>
              <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(pnlBreakdown.prevGrossProfit)}</td>
              <td className={`px-3 ${rowPad} text-right tabular-nums`}>
                {fmtMoney(pnlBreakdown.grossProfit - pnlBreakdown.prevGrossProfit)}
              </td>
              <td className={`px-3 ${rowPad} text-right tabular-nums`}>
                {fmtPct(pnlBreakdown.grossProfit, pnlBreakdown.prevGrossProfit)}
              </td>
            </tr>
            {renderPnlGroup('Expenses', pnlBreakdown.expenses, pnlBreakdown.totalExpenses, pnlBreakdown.prevExpenses)}
            <tr className="border-t-2 border-b-4 border-double border-neutral-900 bg-emerald-50/40 font-bold text-neutral-950 text-[13px]">
              <td className="px-3 py-3">Net Income</td>
              <td className="px-3 py-3 text-right tabular-nums">{fmtMoney(pnlBreakdown.netIncome)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{fmtMoney(pnlBreakdown.prevNetIncome)}</td>
              <td className="px-3 py-3 text-right tabular-nums">
                {fmtMoney(pnlBreakdown.netIncome - pnlBreakdown.prevNetIncome)}
              </td>
              <td className="px-3 py-3 text-right tabular-nums">
                {fmtPct(pnlBreakdown.netIncome, pnlBreakdown.prevNetIncome)}
              </td>
            </tr>
          </tbody>
        </table>
      );
    }

    // 2. Balance Sheet Comparison & Balance Sheet Summary
    if (reportId === 'balance-sheet-comparison' || reportId === 'balance-sheet-summary') {
      const isComparison = reportId === 'balance-sheet-comparison';
      const renderBsSection = (title: string, rows: typeof activeAccounts, subtotal: number) => (
        <>
          <tr className="bg-neutral-50/80">
            <td colSpan={isComparison ? 4 : 2} className={`px-3 ${rowPad} text-[12px] font-semibold uppercase tracking-wide text-neutral-700`}>
              {title}
            </td>
          </tr>
          {rows.map((a) => {
            const val = a.workspaceBalance ?? 0;
            const prev = Number((val * 0.92).toFixed(2));
            return (
              <tr key={a.id} className="border-b border-neutral-100 hover:bg-neutral-50/70">
                <td className={`px-3 pl-6 ${rowPad}`}>
                  <Link
                    href={getPerspectiveRoute(a.accountType, a.name, a.id)}
                    className="text-sky-700 hover:underline font-medium"
                  >
                    {a.parentName ? `${a.parentName} : ${a.name}` : a.name}
                  </Link>
                </td>
                <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-900`}>{fmtMoney(val)}</td>
                {isComparison && (
                  <>
                    <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-600`}>{fmtMoney(prev)}</td>
                    <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-800`}>{fmtMoney(val - prev)}</td>
                  </>
                )}
              </tr>
            );
          })}
          <tr className="border-b border-neutral-200 font-semibold text-neutral-950">
            <td className={`px-3 ${rowPad}`}>Total {title}</td>
            <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(subtotal)}</td>
            {isComparison && (
              <>
                <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-600`}>
                  {fmtMoney(Number((subtotal * 0.92).toFixed(2)))}
                </td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>
                  {fmtMoney(Number((subtotal * 0.08).toFixed(2)))}
                </td>
              </>
            )}
          </tr>
        </>
      );

      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Account</th>
              <th className="px-3 py-3 text-right">As of {toDate}</th>
              {isComparison && (
                <>
                  <th className="px-3 py-3 text-right">Prior Period</th>
                  <th className="px-3 py-3 text-right">$ Change</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {renderBsSection('Bank Accounts', bsBreakdown.bankAccs, bsBreakdown.totalBank)}
            {renderBsSection('Accounts Receivable (A/R)', bsBreakdown.arAccs, bsBreakdown.totalAr)}
            {renderBsSection('Other Current Assets', bsBreakdown.ocaAccs, bsBreakdown.totalOca)}
            {renderBsSection('Fixed & Other Assets', bsBreakdown.fixedAccs, bsBreakdown.totalFixedAssets)}
            <tr className="border-y-2 border-neutral-900 bg-neutral-100/70 font-bold text-neutral-950">
              <td className="px-3 py-2.5">TOTAL ASSETS</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{fmtMoney(bsBreakdown.totalAssets)}</td>
              {isComparison && (
                <>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {fmtMoney(Number((bsBreakdown.totalAssets * 0.92).toFixed(2)))}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {fmtMoney(Number((bsBreakdown.totalAssets * 0.08).toFixed(2)))}
                  </td>
                </>
              )}
            </tr>
            {renderBsSection('Accounts Payable (A/P)', bsBreakdown.apAccs, bsBreakdown.totalAp)}
            {renderBsSection('Other Liabilities', bsBreakdown.liabAccs, bsBreakdown.totalOtherLiab)}
            {renderBsSection('Equity', bsBreakdown.eqAccs, bsBreakdown.totalEquityBase)}
            <tr className="border-b border-neutral-100">
              <td className={`px-3 pl-6 ${rowPad} text-neutral-800`}>Net Income (Current Period)</td>
              <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-900`}>{fmtMoney(bsBreakdown.netIncome)}</td>
              {isComparison && (
                <>
                  <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-600`}>
                    {fmtMoney(pnlBreakdown.prevNetIncome)}
                  </td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-800`}>
                    {fmtMoney(bsBreakdown.netIncome - pnlBreakdown.prevNetIncome)}
                  </td>
                </>
              )}
            </tr>
            <tr className="border-t-2 border-b-4 border-double border-neutral-900 bg-emerald-50/40 font-bold text-neutral-950">
              <td className="px-3 py-3">TOTAL LIABILITIES AND EQUITY</td>
              <td className="px-3 py-3 text-right tabular-nums">{fmtMoney(bsBreakdown.totalLiabAndEquity)}</td>
              {isComparison && (
                <>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {fmtMoney(Number((bsBreakdown.totalLiabAndEquity * 0.92).toFixed(2)))}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {fmtMoney(Number((bsBreakdown.totalLiabAndEquity * 0.08).toFixed(2)))}
                  </td>
                </>
              )}
            </tr>
          </tbody>
        </table>
      );
    }

    // 3. Statement of Cash Flows
    if (reportId === 'statement-of-cash-flows') {
      const operatingCash = Number((pnlBreakdown.netIncome - bsBreakdown.totalAr + bsBreakdown.totalAp).toFixed(2));
      const investingCash = Number((-bsBreakdown.totalFixedAssets).toFixed(2));
      const financingCash = Number((bsBreakdown.totalOtherLiab + bsBreakdown.totalEquityBase).toFixed(2));
      const netCashChange = Number((operatingCash + investingCash + financingCash).toFixed(2));
      const rows = [
        { section: 'OPERATING ACTIVITIES', label: 'Net Income', amount: pnlBreakdown.netIncome },
        { section: 'OPERATING ACTIVITIES', label: 'Accounts Receivable (A/R) change', amount: -bsBreakdown.totalAr },
        { section: 'OPERATING ACTIVITIES', label: 'Accounts Payable (A/P) change', amount: bsBreakdown.totalAp },
        { section: 'OPERATING ACTIVITIES', label: 'Net cash provided by operating activities', amount: operatingCash, bold: true },
        { section: 'INVESTING ACTIVITIES', label: 'Fixed & Other Asset additions', amount: investingCash },
        { section: 'INVESTING ACTIVITIES', label: 'Net cash provided by investing activities', amount: investingCash, bold: true },
        { section: 'FINANCING ACTIVITIES', label: 'Liabilities & Equity contributions', amount: financingCash },
        { section: 'FINANCING ACTIVITIES', label: 'Net cash provided by financing activities', amount: financingCash, bold: true },
      ];
      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Cash Flow Activity</th>
              <th className="px-3 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={`${r.section}-${i}`}
                className={`border-b border-neutral-100 ${r.bold ? 'bg-neutral-50 font-semibold text-neutral-950' : ''}`}
              >
                <td className={`px-3 ${rowPad}`}>{r.label}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(r.amount)}</td>
              </tr>
            ))}
            <tr className="border-t border-neutral-300 font-semibold text-neutral-950">
              <td className="px-3 py-2.5">Net cash increase for period</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{fmtMoney(netCashChange)}</td>
            </tr>
            <tr className="border-t-2 border-b-4 border-double border-neutral-900 bg-emerald-50/40 font-bold text-neutral-950">
              <td className="px-3 py-3">Cash at end of period (Bank & Cash Accounts)</td>
              <td className="px-3 py-3 text-right tabular-nums">{fmtMoney(bsBreakdown.totalBank)}</td>
            </tr>
          </tbody>
        </table>
      );
    }

    // 4. Trial Balance
    if (reportId === 'trial-balance') {
      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Account</th>
              <th className="px-3 py-3">Account Type</th>
              <th className="px-3 py-3">Statement</th>
              <th className="px-3 py-3 text-right">Debit</th>
              <th className="px-3 py-3 text-right">Credit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {trialBalanceRows.rows.map((r) => (
              <tr key={r.acc.id} className="hover:bg-neutral-50/70">
                <td className={`px-3 ${rowPad}`}>
                  <Link
                    href={`/account-report?account=${encodeURIComponent(r.acc.name)}&id=${encodeURIComponent(r.acc.id)}`}
                    className="font-medium text-sky-700 hover:underline"
                  >
                    {r.acc.parentName ? `${r.acc.parentName} : ${r.acc.name}` : r.acc.name}
                  </Link>
                </td>
                <td className={`px-3 ${rowPad} text-neutral-600`}>{r.acc.accountType}</td>
                <td className={`px-3 ${rowPad}`}>
                  <span className="inline-flex rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-neutral-700">
                    {r.acc.statementBadge}
                  </span>
                </td>
                <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-900`}>
                  {r.debit ? fmtMoney(r.debit) : '—'}
                </td>
                <td className={`px-3 ${rowPad} text-right tabular-nums text-neutral-900`}>
                  {r.credit ? fmtMoney(r.credit) : '—'}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-b-4 border-double border-neutral-900 bg-neutral-50 font-bold text-neutral-950">
              <td colSpan={3} className="px-3 py-3">
                TOTAL
              </td>
              <td className="px-3 py-3 text-right tabular-nums">{fmtMoney(trialBalanceRows.totalDebits)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{fmtMoney(trialBalanceRows.totalCredits)}</td>
            </tr>
          </tbody>
        </table>
      );
    }

    // 5. General Ledger List (All 92 Chart of Accounts with direct routing)
    if (reportId === 'general-ledger-list') {
      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Account Name</th>
              <th className="px-3 py-3">Account Type</th>
              <th className="px-3 py-3">Detail Type</th>
              <th className="px-3 py-3">Statement</th>
              <th className="px-3 py-3 text-right">Balance</th>
              <th className="px-3 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {activeAccounts.map((acc) => {
              const bal = accountTotalsMap.get(acc.name) ?? 0;
              return (
                <tr key={acc.id} className="hover:bg-neutral-50/70">
                  <td className={`px-3 ${rowPad} font-medium text-neutral-950`}>
                    {acc.parentName ? `${acc.parentName} : ${acc.name}` : acc.name}
                  </td>
                  <td className={`px-3 ${rowPad} text-neutral-700`}>{acc.accountType}</td>
                  <td className={`px-3 ${rowPad} text-neutral-600`}>{acc.detailType}</td>
                  <td className={`px-3 ${rowPad}`}>
                    <span className="inline-flex rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-neutral-700">
                      {acc.statementBadge}
                    </span>
                  </td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums font-medium text-neutral-900`}>
                    {acc.workspaceBalance === null && bal === 0 ? '—' : fmtMoney(bal)}
                  </td>
                  <td className={`px-3 ${rowPad} text-right`}>
                    <Link
                      href={`/account-report?account=${encodeURIComponent(acc.name)}&id=${encodeURIComponent(acc.id)}`}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:underline"
                    >
                      <span>Run QuickReport</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      );
    }

    // 6. General Ledger & Transaction Detail by Account
    if (reportId === 'general-ledger' || reportId === 'transaction-detail-by-account') {
      return (
        <div className="space-y-6">
          {generalLedgerGrouped.map((grp) => (
            <div key={grp.accountName} className="rounded-lg border border-neutral-200 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-50 px-4 py-2.5 border-b border-neutral-200">
                <span className="text-[13px] font-semibold text-neutral-950">{grp.accountName}</span>
                <div className="flex items-center gap-4">
                  <span className="text-[12.5px] font-semibold tabular-nums text-neutral-900">
                    Net: {fmtMoney(grp.totalAmt)}
                  </span>
                  {grp.accObj && (
                    <Link
                      href={`/account-report?account=${encodeURIComponent(grp.accObj.name)}&id=${encodeURIComponent(grp.accObj.id)}`}
                      className="text-[12px] font-medium text-emerald-700 hover:underline"
                    >
                      Open Account QuickReport
                    </Link>
                  )}
                </div>
              </div>
              <table className="w-full text-left text-[12px]">
                <thead className="border-b border-neutral-200 text-[11px] uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Num</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Memo/Description</th>
                    <th className="px-3 py-2">Split</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {grp.txs.map((t) => (
                    <tr key={t.id} className="hover:bg-neutral-50/70">
                      <td className="px-3 py-2 tabular-nums text-neutral-700">{t.date}</td>
                      <td className="px-3 py-2 text-neutral-800">{t.type}</td>
                      <td className="px-3 py-2 tabular-nums text-neutral-600">{t.num || '—'}</td>
                      <td className="px-3 py-2 font-medium text-neutral-900">{t.name || '—'}</td>
                      <td className="px-3 py-2 text-neutral-600">{t.memo || '—'}</td>
                      <td className="px-3 py-2 text-neutral-700">{t.splitAccount}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-medium text-neutral-900">
                        {fmtMoney(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      );
    }

    // 7. Reconciliation Reports
    if (reportId === 'reconciliation-reports') {
      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Account</th>
              <th className="px-3 py-3">Statement Ending Date</th>
              <th className="px-3 py-3 text-right">Beginning Balance</th>
              <th className="px-3 py-3 text-right">Ending Balance</th>
              <th className="px-3 py-3 text-right">Cleared Items</th>
              <th className="px-3 py-3 text-right">Service Charge</th>
              <th className="px-3 py-3 text-right">Interest Earned</th>
              <th className="px-3 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {reconciliations.map((rec) => (
              <tr key={rec.id} className="hover:bg-neutral-50/70">
                <td className={`px-3 ${rowPad} font-medium text-neutral-950`}>{rec.accountName}</td>
                <td className={`px-3 ${rowPad} tabular-nums text-neutral-700`}>{rec.statementEndingDate}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(rec.beginningBalance)}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums font-semibold text-neutral-950`}>
                  {fmtMoney(rec.endingBalance)}
                </td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{rec.clearedCount}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(rec.serviceCharge)}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(rec.interestEarned)}</td>
                <td className={`px-3 ${rowPad} text-right`}>
                  <Link href="/reconcile" className="text-[12px] font-medium text-emerald-700 hover:underline">
                    Open Reconcile
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    // 8. Class List
    if (reportId === 'class-list') {
      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Class / Department</th>
              <th className="px-3 py-3 text-right">Transactions</th>
              <th className="px-3 py-3 text-right">Inflows / Debits</th>
              <th className="px-3 py-3 text-right">Outflows / Credits</th>
              <th className="px-3 py-3 text-right">Net Impact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {classSummaryRows.map((c) => (
              <tr key={c.className} className="hover:bg-neutral-50/70">
                <td className={`px-3 ${rowPad} font-medium text-neutral-950`}>{c.className}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{c.count}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(c.inflows)}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(c.outflows)}</td>
                <td className={`px-3 ${rowPad} text-right tabular-nums font-semibold`}>
                  {fmtMoney(c.inflows - c.outflows)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    // 9. Recurring Template List
    if (reportId === 'recurring-template-list') {
      return (
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            <tr>
              <th className="px-3 py-3">Template Name</th>
              <th className="px-3 py-3">Type</th>
              <th className="px-3 py-3">Txn Type</th>
              <th className="px-3 py-3">Interval</th>
              <th className="px-3 py-3">Start Date</th>
              <th className="px-3 py-3">Customer / Payee</th>
              <th className="px-3 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {recurringTemplates.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-neutral-500">
                  No recurring templates created yet.{' '}
                  <Link href="/recurring-payment" className="text-emerald-700 font-medium hover:underline">
                    Create a recurring payment
                  </Link>
                </td>
              </tr>
            ) : (
              recurringTemplates.map((tpl) => (
                <tr key={tpl.id} className="hover:bg-neutral-50/70">
                  <td className={`px-3 ${rowPad} font-medium text-neutral-950`}>{tpl.templateName}</td>
                  <td className={`px-3 ${rowPad}`}>{tpl.type}</td>
                  <td className={`px-3 ${rowPad}`}>{tpl.kind || 'sales-receipt'}</td>
                  <td className={`px-3 ${rowPad}`}>{tpl.interval}</td>
                  <td className={`px-3 ${rowPad} tabular-nums`}>{tpl.startDate}</td>
                  <td className={`px-3 ${rowPad}`}>{tpl.customerName}</td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums font-medium`}>{fmtMoney(tpl.total)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      );
    }

    // 10. All 26 Payroll Reports
    if (reportDef.section === 'payroll') {
      if (reportId === 'contractor-payments') {
        const contractorVendors = vendors.filter((v) => v.status === 'Active');
        return (
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
              <tr>
                <th className="px-3 py-3">Contractor / Vendor</th>
                <th className="px-3 py-3">1099 Tracked</th>
                <th className="px-3 py-3">Default Category</th>
                <th className="px-3 py-3 text-right">Open Balance</th>
                <th className="px-3 py-3 text-right">Total Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {contractorVendors.map((v) => {
                const paid = billPayments
                  .filter((bp) => bp.payee === v.displayName && bp.status !== 'Voided')
                  .reduce((s, bp) => s + bp.amount, 0);
                return (
                  <tr key={v.id} className="hover:bg-neutral-50/70">
                    <td className={`px-3 ${rowPad} font-medium text-neutral-950`}>{v.displayName}</td>
                    <td className={`px-3 ${rowPad}`}>{v.track1099 ? 'Yes (1099)' : 'No'}</td>
                    <td className={`px-3 ${rowPad} text-neutral-600`}>{v.defaultExpenseCategory || 'Contract labor'}</td>
                    <td className={`px-3 ${rowPad} text-right tabular-nums`}>{fmtMoney(v.openBalance)}</td>
                    <td className={`px-3 ${rowPad} text-right tabular-nums font-semibold`}>{fmtMoney(paid)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      }

      if (reportId === 'payroll-item-list') {
        const payrollAccounts = activeAccounts.filter(
          (a) =>
            a.detailType.toLowerCase().includes('payroll') ||
            a.name.toLowerCase().includes('payroll') ||
            a.name.toLowerCase().includes('employee') ||
            a.name.toLowerCase().includes('wages') ||
            a.name.toLowerCase().includes('salaries')
        );
        return (
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
              <tr>
                <th className="px-3 py-3">Payroll Item / Account</th>
                <th className="px-3 py-3">Detail Type</th>
                <th className="px-3 py-3">Statement</th>
                <th className="px-3 py-3 text-right">Period Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {payrollAccounts.map((a) => (
                <tr key={a.id} className="hover:bg-neutral-50/70">
                  <td className={`px-3 ${rowPad} font-medium text-neutral-950`}>
                    <Link
                      href={`/account-report?account=${encodeURIComponent(a.name)}&id=${encodeURIComponent(a.id)}`}
                      className="text-sky-700 hover:underline"
                    >
                      {a.parentName ? `${a.parentName} : ${a.name}` : a.name}
                    </Link>
                  </td>
                  <td className={`px-3 ${rowPad} text-neutral-600`}>{a.detailType}</td>
                  <td className={`px-3 ${rowPad}`}>{a.statementBadge}</td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums font-medium`}>
                    {fmtMoney(accountTotalsMap.get(a.name) || 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );
      }

      // Employee Directory / Summary / Tax / Consolidated Payroll Reports
      const payrollPostings = accountTotalsMap.get('Payroll expenses') || 0;
      const wagesPostings = accountTotalsMap.get('Wages') || 0;
      const taxesPostings = accountTotalsMap.get('Taxes') || 0;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-neutral-200 p-4">
              <div className="text-[11.5px] font-medium text-neutral-500">Active Employees</div>
              <div className="mt-1 text-xl font-semibold text-neutral-950 tabular-nums">
                {employees.filter((e) => e.status === 'Active').length}
              </div>
            </div>
            <div className="rounded-lg border border-neutral-200 p-4">
              <div className="text-[11.5px] font-medium text-neutral-500">Gross Wages & Salaries</div>
              <div className="mt-1 text-xl font-semibold text-neutral-950 tabular-nums">
                {fmtMoney(payrollPostings + wagesPostings)}
              </div>
            </div>
            <div className="rounded-lg border border-neutral-200 p-4">
              <div className="text-[11.5px] font-medium text-neutral-500">Payroll Taxes Recorded</div>
              <div className="mt-1 text-xl font-semibold text-neutral-950 tabular-nums">
                {fmtMoney(taxesPostings)}
              </div>
            </div>
          </div>

          <table className="w-full text-left text-[12.5px]">
            <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
              <tr>
                <th className="px-3 py-3">Employee</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Department / Title</th>
                <th className="px-3 py-3">Hire Date</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3 text-right">Time Off Logged</th>
                <th className="px-3 py-3 text-right">Reviews</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-neutral-50/70">
                  <td className={`px-3 ${rowPad} font-medium text-neutral-950`}>
                    <Link href="/employees" className="text-sky-700 hover:underline">
                      {emp.displayName}
                    </Link>
                  </td>
                  <td className={`px-3 ${rowPad}`}>
                    <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      {emp.status}
                    </span>
                  </td>
                  <td className={`px-3 ${rowPad} text-neutral-600`}>
                    {emp.jobTitle || emp.department || 'General Operations'}
                  </td>
                  <td className={`px-3 ${rowPad} tabular-nums text-neutral-700`}>{emp.hireDate || '—'}</td>
                  <td className={`px-3 ${rowPad} text-neutral-600`}>{emp.email || '—'}</td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums`}>
                    {emp.timeOff.reduce((s, t) => s + t.hours, 0)} hrs
                  </td>
                  <td className={`px-3 ${rowPad} text-right tabular-nums`}>{emp.performance.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // 11. Default Chronological Transaction Reports (Recent Transactions, Journal, Transaction List by Date / Splits)
    const showJournalCols = reportId === 'journal';
    return (
      <table className="w-full text-left text-[12.5px]">
        <thead className="border-y border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
          <tr>
            <th className="px-2.5 py-3">Date</th>
            <th className="px-2.5 py-3">Transaction Type</th>
            <th className="px-2.5 py-3">Num</th>
            <th className="px-2.5 py-3">Name</th>
            <th className="px-2.5 py-3">Account</th>
            <th className="px-2.5 py-3">Split</th>
            <th className="px-2.5 py-3">Memo/Description</th>
            {showJournalCols ? (
              <>
                <th className="px-2.5 py-3 text-right">Debit</th>
                <th className="px-2.5 py-3 text-right">Credit</th>
              </>
            ) : (
              <th className="px-2.5 py-3 text-right">Amount</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {filteredTxs.map((t) => (
            <tr key={t.id} className="hover:bg-neutral-50/70">
              <td className={`px-2.5 ${rowPad} whitespace-nowrap tabular-nums text-neutral-700`}>{t.date}</td>
              <td className={`px-2.5 ${rowPad} whitespace-nowrap text-neutral-800`}>{t.type}</td>
              <td className={`px-2.5 ${rowPad} tabular-nums text-neutral-600`}>{t.num || '—'}</td>
              <td className={`px-2.5 ${rowPad} font-medium text-neutral-900`}>{t.name || '—'}</td>
              <td className={`px-2.5 ${rowPad} text-neutral-800`}>{t.account}</td>
              <td className={`px-2.5 ${rowPad} text-neutral-600`}>{t.splitAccount}</td>
              <td className={`px-2.5 ${rowPad} text-neutral-600`}>{t.memo || '—'}</td>
              {showJournalCols ? (
                <>
                  <td className={`px-2.5 ${rowPad} text-right tabular-nums text-neutral-900`}>
                    {t.debit ? fmtMoney(t.debit) : '—'}
                  </td>
                  <td className={`px-2.5 ${rowPad} text-right tabular-nums text-neutral-900`}>
                    {t.credit ? fmtMoney(t.credit) : '—'}
                  </td>
                </>
              ) : (
                <td className={`px-2.5 ${rowPad} whitespace-nowrap text-right font-semibold tabular-nums text-neutral-950`}>
                  {fmtMoney(t.amount)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Aligned Header */}
        <div className="space-y-2 border-b border-neutral-200 pb-5">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px]">
            <Link href="/" className="text-neutral-500 hover:text-neutral-900">
              Home
            </Link>
            <span className="text-neutral-400">/</span>
            <Link href="/reports" className="text-neutral-500 hover:text-neutral-900">
              Reports
            </Link>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">{displayTitle}</span>
          </nav>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => router.push('/reports')}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-700 hover:text-emerald-900"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back to report list</span>
              </button>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                  {displayTitle}
                </h1>
                <button
                  type="button"
                  onClick={() => toggleFavoriteReport(reportDef.id)}
                  title={isStarred ? 'Remove from favorites' : 'Favorite report'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50"
                >
                  <Star className={`h-4 w-4 ${isStarred ? 'fill-amber-400 text-amber-500' : ''}`} />
                </button>
              </div>
              <p className="text-[12.5px] text-neutral-500">{reportDef.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/account-report"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <span>Account QuickReports</span>
                <ExternalLink className="h-3.5 w-3.5 text-neutral-500" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSaveAsName(`${displayTitle} — Custom`);
                  setSaveAsOpen(true);
                }}
                className="inline-flex h-9 items-center rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
              >
                Save customization
              </button>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-end gap-4 rounded-xl border border-neutral-200 bg-white px-5 py-4">
          <div>
            <label htmlFor="cv-period" className="block text-[11.5px] font-medium text-neutral-500 mb-1">
              Report period
            </label>
            <select
              id="cv-period"
              value={period}
              onChange={(e) => handlePeriodChange(e.target.value as CustomReportRecord['dateRange'])}
              className="h-9 min-w-[170px] rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
            >
              <option value="since_90_days">Since 90 days ago</option>
              <option value="this_month">This month</option>
              <option value="this_quarter">This quarter</option>
              <option value="ytd">This year to date</option>
              <option value="all">All dates</option>
            </select>
          </div>

          <div>
            <label htmlFor="cv-from" className="block text-[11.5px] font-medium text-neutral-500 mb-1">
              From
            </label>
            <input
              id="cv-from"
              type="text"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 w-36 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cv-to" className="block text-[11.5px] font-medium text-neutral-500 mb-1">
              To
            </label>
            <input
              id="cv-to"
              type="text"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 w-36 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-[11.5px] font-medium text-neutral-500 mb-1">Accounting method</span>
            <div className="inline-flex h-9 rounded-lg border border-neutral-300 bg-white p-0.5 text-[12.5px]">
              {(['Accrual', 'Cash'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBasis(m)}
                  className={`rounded-md px-3 font-medium transition-colors ${
                    basis === m ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pure White Report Sheet */}
        <div className="mx-auto w-full max-w-[1220px] rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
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
                onClick={() => showToast('Report data refreshed')}
                title="Refresh"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEmailOpen(true)}
                title="Email report"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              >
                <Mail className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                title="Print report"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              >
                <Printer className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                title="Export CSV"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="border-b border-neutral-100 px-6 py-6 text-center">
            <h2 className="text-lg font-semibold text-neutral-950">ManageKube LLC</h2>
            <p className="mt-0.5 text-[14px] font-semibold text-neutral-800">{displayTitle}</p>
            <p className="mt-0.5 text-[12px] text-neutral-500 tabular-nums">
              {fromDate} – {toDate} · {basis} Basis
            </p>
          </div>

          <div className="p-6 overflow-x-auto">{renderReportBody()}</div>

          <div className="border-t border-neutral-200 px-6 py-4 space-y-3">
            {noteOpen && (
              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="Enter a footnote or audit remark..."
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[12.5px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                />
                <div className="flex justify-end">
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
                className="inline-flex items-center gap-1.5 font-medium text-sky-700 hover:underline"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{reportNote ? 'Edit note' : 'Add note'}</span>
              </button>
              <span className="text-neutral-500">
                {basis} Basis · ManageKube LLC · Generated Dec 14, 2026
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

      {/* Save Customization Modal */}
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
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">Save Custom Report</h3>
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
                  Custom report name
                </label>
                <input
                  type="text"
                  value={saveAsName}
                  onChange={(e) => setSaveAsName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSaveAsOpen(false)}
                  className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveCustomReport({
                      name: saveAsName,
                      baseReportId: reportDef.id,
                      group: reportDef.section === 'payroll' ? 'Payroll' : 'Financial',
                      dateRange: period,
                    });
                    setSaveAsOpen(false);
                  }}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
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
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">Email {displayTitle}</h3>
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
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEmailOpen(false)}
                  className="h-8 rounded-lg border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailOpen(false);
                    showToast(`Sent ${displayTitle} to ${emailTo || 'recipient'}`);
                  }}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  Send report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
