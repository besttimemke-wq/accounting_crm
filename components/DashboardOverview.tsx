'use client';

import React, { useState, useMemo } from 'react';
import {
  RefreshCw,
  SlidersHorizontal,
  Plus,
  ChevronDown,
  Zap,
  Landmark,
  TrendingDown,
  TrendingUp,
  ArrowUpRight,
  Info,
  Sparkles,
  Check,
} from 'lucide-react';
import {
  ACTION_CATALOG,
  APP_CAROUSEL_ITEMS,
  CASH_FLOW_SERIES,
  WIDGET_CATALOG,
  type RegisterEntry,
} from '@/lib/dashboard-data';
import { type DetailInspectorType } from '@/components/DashboardDrawers';

interface DashboardMetrics {
  notPaid: number;
  paid: number;
  deposited: number;
  bankBalance: number;
  cashAccountBalance: number;
  income: number;
  expenses: number;
}

interface DashboardOverviewProps {
  enabledWidgets: Record<string, boolean>;
  favoriteActionIds: string[];
  metrics: DashboardMetrics;
  entries: RegisterEntry[];
  onOpenCustomize: () => void;
  onOpenActionsPanel: () => void;
  onTriggerAction: (label: string, id: string) => void;
  onOpenDetail: (type: DetailInspectorType) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  lastUpdatedLabel: string;
}

function formatCurrency(val: number, decimals = 2): string {
  const abs = Math.abs(val).toFixed(decimals);
  return val < 0 ? `-$${abs}` : `$${abs}`;
}

interface WidgetDropdownProps {
  value: string;
  options: string[];
  onChange: (next: string) => void;
}

function WidgetDropdown({ value, options, onChange }: WidgetDropdownProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 whitespace-nowrap shrink-0"
      >
        <span>{value}</span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-7 z-30 w-40 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12px] text-neutral-700 hover:bg-neutral-100"
              >
                <span>{opt}</span>
                {opt === value && <Check className="h-3.5 w-3.5 text-neutral-900" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const OPTIONAL_WIDGET_DATA: Record<
  string,
  { metric: string; sub: string; detailAction?: DetailInspectorType }
> = {
  accountsPayable: { metric: '$0.00', sub: '0 open vendor bills due', detailAction: 'registers' },
  accountsReceivable: { metric: '$5.00', sub: '1 open customer request', detailAction: 'registers' },
  billsFunnel: { metric: '$0.00', sub: 'No unpaid bills scheduled', detailAction: 'spending' },
  customersFunnel: { metric: '66 active', sub: '14 open leads in pipeline', detailAction: 'payments' },
  deposits: { metric: '$0.00', sub: 'Ready for next bank batch', detailAction: 'registers' },
  invoices: { metric: '1 open', sub: '$5.00 awaiting settlement', detailAction: 'registers' },
  mileage: { metric: '0 mi', sub: 'Logged this month', detailAction: 'spending' },
  myIntegrations: { metric: '2 active', sub: 'Bank Feeds · Payment Links', detailAction: 'payments' },
  openEstimates: { metric: '$0.00', sub: 'No pending estimates', detailAction: 'registers' },
  overdueInvoices: { metric: '$0.00', sub: 'All invoices on schedule', detailAction: 'registers' },
  reviewsTestimonials: { metric: '4.9 / 5', sub: 'From recent client checkouts', detailAction: 'payments' },
  sales: { metric: '$5.00', sub: 'Gross sales last 30 days', detailAction: 'profit-loss' },
  spendOverTime: { metric: '$10.00', sub: 'Steady monthly operating spend', detailAction: 'spending' },
  taxableProfit: { metric: '-$10.00', sub: 'Estimated period net taxable', detailAction: 'profit-loss' },
};

export default function DashboardOverview({
  enabledWidgets,
  favoriteActionIds,
  metrics,
  entries,
  onOpenCustomize,
  onOpenActionsPanel,
  onTriggerAction,
  onOpenDetail,
  onRefresh,
  isRefreshing,
  lastUpdatedLabel,
}: DashboardOverviewProps) {
  const [funnelPeriod, setFunnelPeriod] = useState('Last 30 days');
  const [bankPeriod, setBankPeriod] = useState('As of today');
  const [plPeriod, setPlPeriod] = useState('Last month');
  const [expensePeriod, setExpensePeriod] = useState('Last 30 days');
  const [cashFlowPeriod, setCashFlowPeriod] = useState("6 Jul-20 Dec '26");
  const [hoveredCashIdx, setHoveredCashIdx] = useState<number | null>(null);
  const [hoveredDonut, setHoveredDonut] = useState(false);

  const favoriteActions = useMemo(() => {
    return ACTION_CATALOG.filter((a) => favoriteActionIds.includes(a.id));
  }, [favoriteActionIds]);

  const periodFactor = useMemo(() => {
    if (funnelPeriod === 'Last 90 days') return 2.4;
    if (funnelPeriod === 'Year to date') return 4.0;
    return 1;
  }, [funnelPeriod]);

  const plMultiplier = useMemo(() => {
    if (plPeriod === 'This month') return 0.5;
    if (plPeriod === 'Last quarter') return 3;
    return 1;
  }, [plPeriod]);

  const expenseMultiplier = useMemo(() => {
    if (expensePeriod === 'Last 90 days') return 2.2;
    if (expensePeriod === 'Year to date') return 4.5;
    return 1;
  }, [expensePeriod]);

  const cashFlowPoints = useMemo(() => {
    const base = CASH_FLOW_SERIES[cashFlowPeriod] || CASH_FLOW_SERIES["6 Jul-20 Dec '26"];
    return base.map((pt, idx) =>
      idx === base.length - 1 ? { ...pt, balance: metrics.cashAccountBalance } : pt
    );
  }, [cashFlowPeriod, metrics.cashAccountBalance]);

  const cashFlowSvg = useMemo(() => {
    const width = 420;
    const height = 112;
    const padX = 12;
    const padY = 14;
    const minVal = Math.min(-15, ...cashFlowPoints.map((p) => p.balance));
    const maxVal = Math.max(25, ...cashFlowPoints.map((p) => p.balance));
    const range = maxVal - minVal || 1;

    const coords = cashFlowPoints.map((pt, i) => {
      const x =
        padX + (i / Math.max(1, cashFlowPoints.length - 1)) * (width - padX * 2);
      const y =
        height - padY - ((pt.balance - minVal) / range) * (height - padY * 2);
      return { x, y, ...pt };
    });

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`;
    const zeroY = height - padY - ((0 - minVal) / range) * (height - padY * 2);

    return { width, height, padY, coords, linePath, areaPath, zeroY };
  }, [cashFlowPoints]);

  const optionalWidgetsEnabled = useMemo(() => {
    return WIDGET_CATALOG.filter(
      (w) =>
        w.category === 'widget' &&
        !['salesFunnel', 'bankAccounts', 'profitLoss', 'expenses', 'cashFlow'].includes(w.id) &&
        enabledWidgets[w.id]
    );
  }, [enabledWidgets]);

  const netProfit = (metrics.income - metrics.expenses) * plMultiplier;
  const displayIncome = metrics.income * plMultiplier;
  const displayExpenses = metrics.expenses * plMultiplier;
  const maxBar = Math.max(displayIncome, displayExpenses, 1);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 space-y-5">
      {/* Breadcrumb + Top Page Header (matching screenshot pattern) */}
      <div className="space-y-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px]">
          <span className="text-neutral-500">Home</span>
          <span className="text-neutral-400">/</span>
          <span className="font-medium text-neutral-900">Dashboard</span>
        </nav>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
              Dashboard Overview
            </h1>
            <p className="mt-0.5 text-[13px] text-neutral-500">
              Business at a glance, cash flow, and quick actions — synced {lastUpdatedLabel}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-neutral-600 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onOpenActionsPanel}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-neutral-600" />
              <span>Create actions</span>
            </button>

            <button
              type="button"
              onClick={onOpenCustomize}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-900 bg-neutral-900 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Customize</span>
            </button>
          </div>
        </div>
      </div>

      {/* Operational: App Carousel (toggleable in Customize) */}
      {enabledWidgets.appCarousel && (
        <section aria-label="Workspace apps" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {APP_CAROUSEL_ITEMS.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                if (app.id === 'invoicing') onTriggerAction('Create invoice', 'create-invoice');
                if (app.id === 'expenses') onOpenDetail('spending');
                if (app.id === 'banking') onOpenDetail('registers');
                if (app.id === 'crm') onTriggerAction('Customers', 'customers-hub');
              }}
              className="group flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 text-left transition-colors hover:border-neutral-300 hover:bg-neutral-50/60"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-neutral-900">{app.name}</div>
                <div className="truncate text-[11.5px] text-neutral-500">{app.subtitle}</div>
              </div>
              <div className="ml-3 flex items-center gap-1.5 shrink-0">
                <span className="text-[12px] font-medium text-neutral-700 tabular-nums">
                  {app.metric}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>
          ))}
        </section>
      )}

      {/* Operational: Create Actions Rail (toggleable in Customize) */}
      {enabledWidgets.createActions && (
        <section
          aria-label="Create actions quick bar"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[12.5px] font-semibold text-neutral-900 whitespace-nowrap">
              Create actions
            </span>
            {favoriteActions.length === 0 ? (
              <span className="text-xs text-neutral-500">
                No favorites pinned yet.
              </span>
            ) : (
              favoriteActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onTriggerAction(act.label, act.id)}
                  className="inline-flex h-8 items-center rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-800 transition-colors hover:border-neutral-300 hover:bg-neutral-50 whitespace-nowrap shrink-0"
                >
                  {act.label}
                </button>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={onOpenActionsPanel}
            className="text-[12.5px] font-medium text-neutral-900 underline-offset-4 hover:underline whitespace-nowrap shrink-0"
          >
            Show all
          </button>
        </section>
      )}

      {/* Main Section Header */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-[13.5px] font-semibold text-neutral-900">Business at a glance</h2>
        <span className="text-[12px] text-neutral-500 tabular-nums">
          {entries.length} ledger entries
        </span>
      </div>

      {/* TOP GRID: Sales & Get Paid Funnel (2fr) + Bank Accounts (1fr) */}
      {(enabledWidgets.salesFunnel || enabledWidgets.bankAccounts) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {enabledWidgets.salesFunnel && (
            <section
              aria-label="Sales and Get Paid Funnel"
              className={`rounded-xl border border-neutral-200 bg-white p-5 ${
                enabledWidgets.bankAccounts ? 'lg:col-span-2' : 'lg:col-span-3'
              }`}
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  Sales &amp; Get Paid Funnel
                </h3>
                <WidgetDropdown
                  value={funnelPeriod}
                  options={['Last 30 days', 'Last 90 days', 'Year to date']}
                  onChange={setFunnelPeriod}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {/* Payment Request Callout Box */}
                <div className="flex flex-col justify-between rounded-lg border border-neutral-200 bg-neutral-50/60 p-4">
                  <div>
                    <div className="text-[12.5px] font-semibold text-neutral-900">
                      Create a new payment request
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-neutral-500">
                      Start getting paid faster
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenDetail('payments')}
                      className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>Activate payments</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTriggerAction('Get paid online', 'get-paid-online')}
                    className="mt-4 inline-flex h-8 w-full items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap"
                  >
                    <span>Request payment</span>
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                  </button>
                </div>

                {/* Not Paid */}
                <div className="flex flex-col justify-between rounded-lg border border-neutral-200 border-t-2 border-t-emerald-600 bg-white p-4">
                  <div className="text-[11.5px] font-medium text-neutral-500">Not Paid</div>
                  <div className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {formatCurrency(metrics.notPaid * periodFactor)}
                  </div>
                  <div className="mt-2 text-[11px] text-neutral-500">
                    Open customer receivables
                  </div>
                </div>

                {/* Paid */}
                <div className="flex flex-col justify-between rounded-lg border border-neutral-200 border-t-2 border-t-emerald-600 bg-white p-4">
                  <div className="text-[11.5px] font-medium text-neutral-500">Paid</div>
                  <div className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {formatCurrency(metrics.paid * periodFactor)}
                  </div>
                  <div className="mt-2 text-[11px] text-neutral-500">
                    Settled in {funnelPeriod.toLowerCase()}
                  </div>
                </div>

                {/* Deposited */}
                <div className="flex flex-col justify-between rounded-lg border border-neutral-200 border-t-2 border-t-emerald-600 bg-white p-4">
                  <div className="text-[11.5px] font-medium text-neutral-500">Deposited</div>
                  <div className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {formatCurrency(metrics.deposited * periodFactor)}
                  </div>
                  <div className="mt-2 text-[11px] text-neutral-500">
                    Cleared to bank register
                  </div>
                </div>
              </div>
            </section>
          )}

          {enabledWidgets.bankAccounts && (
            <section
              aria-label="Bank Accounts"
              className={`flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 ${
                enabledWidgets.salesFunnel ? '' : 'lg:col-span-3'
              }`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Bank Accounts
                  </h3>
                  <WidgetDropdown
                    value={bankPeriod}
                    options={['As of today', 'Last month end']}
                    onChange={setBankPeriod}
                  />
                </div>

                <div className="text-[11.5px] text-neutral-500">Total bank balance</div>
                <div className="mt-0.5 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                  {formatCurrency(
                    bankPeriod === 'Last month end'
                      ? metrics.bankBalance + 10
                      : metrics.bankBalance
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-b border-neutral-100 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
                      <Landmark className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[13px] font-medium text-neutral-900">Cash</div>
                      <div className="text-[11px] text-neutral-500">Bank Account</div>
                    </div>
                  </div>
                  <div className="text-[13.5px] font-semibold text-neutral-900 tabular-nums">
                    {formatCurrency(metrics.cashAccountBalance)}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onTriggerAction('Add bank deposit', 'add-bank-deposit')}
                  className="text-[12px] font-medium text-neutral-600 hover:text-neutral-950"
                >
                  + Add deposit
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDetail('registers')}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-900 underline-offset-4 hover:underline"
                >
                  <span>Go to registers</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* BOTTOM ROW: Profit & Loss, Expenses, Cash Flow */}
      {(enabledWidgets.profitLoss || enabledWidgets.expenses || enabledWidgets.cashFlow) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* Profit & Loss */}
          {enabledWidgets.profitLoss && (
            <section
              aria-label="Profit and Loss"
              className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Profit &amp; Loss
                  </h3>
                  <WidgetDropdown
                    value={plPeriod}
                    options={['Last month', 'This month', 'Last quarter']}
                    onChange={setPlPeriod}
                  />
                </div>

                <div className="text-[12px] text-neutral-500">
                  Net profit for {plPeriod === 'Last month' ? 'October' : plPeriod}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {formatCurrency(netProfit, 0)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-neutral-500 tabular-nums">
                    <Info className="h-3 w-3" />
                    100%
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-amber-700">
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>Down 100% from prior period</span>
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-neutral-900 tabular-nums">
                        {formatCurrency(displayIncome, 0)}
                      </span>
                      <span className="text-neutral-500">Income</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${(displayIncome / maxBar) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-neutral-900 tabular-nums">
                        {formatCurrency(displayExpenses, 0)}
                      </span>
                      <span className="text-neutral-500">Expenses</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-teal-700 transition-all duration-300"
                        style={{ width: `${(displayExpenses / maxBar) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-neutral-100 pt-3">
                <button
                  type="button"
                  onClick={() => onOpenDetail('profit-loss')}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-neutral-900 underline-offset-4 hover:underline"
                >
                  <Sparkles className="h-3.5 w-3.5 text-neutral-600" />
                  <span>Analyze my profit &amp; loss</span>
                </button>
              </div>
            </section>
          )}

          {/* Expenses */}
          {enabledWidgets.expenses && (
            <section
              aria-label="Expenses"
              className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Expenses
                  </h3>
                  <WidgetDropdown
                    value={expensePeriod}
                    options={['Last 30 days', 'Last 90 days', 'Year to date']}
                    onChange={setExpensePeriod}
                  />
                </div>

                <div className="text-[12px] text-neutral-500">
                  Spending for {expensePeriod.toLowerCase()}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {formatCurrency(metrics.expenses * expenseMultiplier, 0)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-neutral-500 tabular-nums">
                    <Info className="h-3 w-3" />
                    100%
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-amber-700">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Up 100% from prior period</span>
                </div>

                {/* SVG Donut Chart */}
                <div className="mt-5 flex items-center gap-4">
                  <div
                    className="relative flex h-20 w-20 shrink-0 items-center justify-center"
                    onMouseEnter={() => setHoveredDonut(true)}
                    onMouseLeave={() => setHoveredDonut(false)}
                  >
                    <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="28"
                        fill="none"
                        stroke="#f3f4f6"
                        strokeWidth="14"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="28"
                        fill="none"
                        stroke={hoveredDonut ? '#1d4ed8' : '#2563eb'}
                        strokeWidth="14"
                        strokeDasharray="175.93"
                        strokeDashoffset="0"
                        className="transition-colors duration-150 cursor-pointer"
                      />
                    </svg>
                    <span className="absolute text-[11px] font-semibold text-neutral-900 tabular-nums">
                      100%
                    </span>
                  </div>

                  <div className="space-y-1 text-[12px]">
                    <div className="flex items-center gap-2 font-medium text-neutral-900">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs bg-blue-600" />
                      <span>Cost of goods sold</span>
                    </div>
                    <div className="pl-4.5 text-neutral-600 tabular-nums">
                      {formatCurrency(metrics.expenses * expenseMultiplier)} · Up 100%
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-neutral-100 pt-3">
                <button
                  type="button"
                  onClick={() => onOpenDetail('spending')}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-900 underline-offset-4 hover:underline"
                >
                  <span>View all spending</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          )}

          {/* Cash Flow */}
          {enabledWidgets.cashFlow && (
            <section
              aria-label="Cash Flow"
              className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 md:col-span-2 xl:col-span-1"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Cash Flow
                  </h3>
                  <WidgetDropdown
                    value={cashFlowPeriod}
                    options={["6 Jul-20 Dec '26", 'Last 90 days', 'Year to date']}
                    onChange={setCashFlowPeriod}
                  />
                </div>

                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[12px] text-neutral-500">Today&apos;s cash balance</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
                        {formatCurrency(metrics.cashAccountBalance, 0)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11.5px] text-neutral-500">
                        <Info className="h-3 w-3" />
                      </span>
                    </div>
                  </div>

                  {hoveredCashIdx !== null && cashFlowPoints[hoveredCashIdx] && (
                    <div className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-right text-[11px] tabular-nums">
                      <div className="font-medium text-neutral-900">
                        {formatCurrency(cashFlowPoints[hoveredCashIdx].balance)}
                      </div>
                      <div className="text-neutral-500">
                        {cashFlowPoints[hoveredCashIdx].label}
                      </div>
                    </div>
                  )}
                </div>

                {/* SVG Cash Flow Area Chart */}
                <div className="mt-4">
                  <svg
                    viewBox={`0 0 ${cashFlowSvg.width} ${cashFlowSvg.height}`}
                    className="h-28 w-full overflow-visible"
                    role="img"
                    aria-label="Cash flow balance chart"
                  >
                    <defs>
                      <linearGradient id="cashFlowFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#16a34a" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#16a34a" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Gridlines */}
                    <line
                      x1="0"
                      x2={cashFlowSvg.width}
                      y1={cashFlowSvg.height * 0.28}
                      y2={cashFlowSvg.height * 0.28}
                      stroke="#e5e7eb"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="0"
                      x2={cashFlowSvg.width}
                      y1={cashFlowSvg.zeroY}
                      y2={cashFlowSvg.zeroY}
                      stroke="#d1d5db"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="0"
                      x2={cashFlowSvg.width}
                      y1={cashFlowSvg.height - cashFlowSvg.padY}
                      y2={cashFlowSvg.height - cashFlowSvg.padY}
                      stroke="#e5e7eb"
                    />

                    {/* Area & Line */}
                    <path d={cashFlowSvg.areaPath} fill="url(#cashFlowFill)" />
                    <path
                      d={cashFlowSvg.linePath}
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Interactive Points */}
                    {cashFlowSvg.coords.map((pt, i) => (
                      <g key={pt.label}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={hoveredCashIdx === i ? 5 : 3}
                          fill={hoveredCashIdx === i ? '#111827' : '#16a34a'}
                          stroke="#ffffff"
                          strokeWidth="1.5"
                          className="cursor-pointer transition-all"
                          onMouseEnter={() => setHoveredCashIdx(i)}
                          onMouseLeave={() => setHoveredCashIdx(null)}
                        />
                      </g>
                    ))}
                  </svg>

                  <div className="mt-1 flex items-center justify-between text-[10px] text-neutral-400 tabular-nums">
                    <span>{cashFlowPoints[0]?.label}</span>
                    <span className="hidden sm:inline">
                      {cashFlowPoints[Math.floor(cashFlowPoints.length / 2)]?.label}
                    </span>
                    <span>{cashFlowPoints[cashFlowPoints.length - 1]?.label}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-neutral-100 pt-3">
                <button
                  type="button"
                  onClick={() => onOpenDetail('cash-flow')}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-900 underline-offset-4 hover:underline"
                >
                  <span>What&apos;s driving this?</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Additional Customizable Widgets Grid */}
      {optionalWidgetsEnabled.length > 0 && (
        <section aria-label="Additional dashboard widgets" className="space-y-3 pt-1">
          <h2 className="text-[13.5px] font-semibold text-neutral-900">Additional widgets</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {optionalWidgetsEnabled.map((w) => {
              const info = OPTIONAL_WIDGET_DATA[w.id] || {
                metric: '$0.00',
                sub: 'No activity recorded',
                detailAction: 'registers' as DetailInspectorType,
              };
              return (
                <div
                  key={w.id}
                  className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4"
                >
                  <div>
                    <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      {w.label}
                    </div>
                    <div className="mt-2 text-xl font-semibold text-neutral-950 tabular-nums">
                      {info.metric}
                    </div>
                    <div className="mt-1 text-[11.5px] text-neutral-500">{info.sub}</div>
                  </div>
                  <div className="mt-4 border-t border-neutral-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(info.detailAction || 'registers')}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-900 underline-offset-4 hover:underline"
                    >
                      <span>View details</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
