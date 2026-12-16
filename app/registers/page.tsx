'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Search } from 'lucide-react';
import AppShell from '@/components/AppShell';
import {
  CreateActionsPanel,
  DetailInspectorDrawer,
  QuickActionModal,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import {
  useWorkspace,
  type ChartAccountRecord,
} from '@/components/WorkspaceContext';
import { getRouteForActionId, type RailSectionId } from '@/lib/dashboard-data';

function getRegisterHref(acc: ChartAccountRecord): string {
  const encoded = encodeURIComponent(acc.name);
  switch (acc.accountType) {
    case 'Bank':
      return `/bank-register?account=${encoded}`;
    case 'Accounts receivable (A/R)':
      return `/ar-register?account=${encoded}`;
    case 'Other Current Assets':
    case 'Fixed Assets':
    case 'Other Assets':
      return `/asset-register?account=${encoded}`;
    case 'Accounts payable (A/P)':
      return `/ap-register?account=${encoded}`;
    case 'Other Current Liabilities':
    case 'Long Term Liabilities':
      return `/liability-register?account=${encoded}`;
    case 'Equity':
      return `/equity-register?account=${encoded}`;
    default:
      return `/account-report?account=${encoded}&id=${encodeURIComponent(acc.id)}`;
  }
}

const REGISTER_CARDS = [
  {
    title: 'Bank Register',
    accountType: 'Bank',
    href: '/bank-register',
  },
  {
    title: 'Accounts Receivable Register',
    accountType: 'Accounts receivable (A/R)',
    href: '/ar-register',
  },
  {
    title: 'Asset Register',
    accountType: 'Current, Fixed & Other Assets',
    href: '/asset-register',
  },
  {
    title: 'Accounts Payable Register',
    accountType: 'Accounts payable (A/P)',
    href: '/ap-register',
  },
  {
    title: 'Liability Register',
    accountType: 'Current & Long Term Liabilities',
    href: '/liability-register',
  },
  {
    title: 'Equity Register',
    accountType: 'Equity',
    href: '/equity-register',
  },
];

function RegistersLandingContent() {
  const router = useRouter();
  const {
    chartAccounts,
    favoriteActionIds,
    entries,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
  } = useWorkspace();

  const [activeSection, setActiveSection] = useState<RailSectionId>('accounting');
  const [search, setSearch] = useState('');
  const [actionsPanelOpen, setActionsPanelOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [detailType, setDetailType] = useState<DetailInspectorType>(null);

  const registerAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chartAccounts.filter((acc) => {
      if (acc.statementBadge !== 'BAL' || acc.status !== 'Active') return false;
      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.accountType.toLowerCase().includes(q) ||
        acc.detailType.toLowerCase().includes(q)
      );
    });
  }, [chartAccounts, search]);

  const handleActionDispatch = (label: string, id: string) => {
    const route = getRouteForActionId(id);
    if (route) {
      router.push(route);
      return;
    }
    setActiveQuickAction({ id, label });
  };

  const handleSidebarAction = (actionId: string) => {
    if (actionId === 'create-actions-nav') {
      setActionsPanelOpen(true);
      return;
    }
    if (actionId === 'profit-loss') {
      setDetailType('profit-loss');
      return;
    }
    if (actionId === 'cash-flow') {
      setDetailType('cash-flow');
      return;
    }
    const route = getRouteForActionId(actionId);
    if (route) router.push(route);
  };

  return (
    <AppShell
      activeTabId="accounting"
      onSelectTab={(tabId) => {
        if (tabId === 'dashboard') router.push('/');
        else if (tabId === 'crm') router.push('/customers');
        else if (tabId === 'reports') router.push('/reports');
        else if (tabId === 'settings') router.push('/settings');
      }}
      activeSection={activeSection}
      onSelectSection={(sec) => setActiveSection(sec)}
      onSidebarAction={handleSidebarAction}
      onOpenQuickCreate={() => setActionsPanelOpen(true)}
      onOpenFavorites={() => setActionsPanelOpen(true)}
      onOpenAnalyticsModal={() => router.push('/reports')}
      onExportSummary={exportSummaryCsv}
      onTriggerSearchAction={(label, id) =>
        handleActionDispatch(label, id || 'search-action')
      }
    >
      <div className="min-h-full w-full bg-white text-neutral-900">
        <div className="w-full px-6 py-6 sm:px-8 space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
            <div>
              <h1 className="text-2xl font-normal tracking-tight text-neutral-950">
                Registers
              </h1>
              <p className="mt-0.5 text-[13px] text-neutral-600">
                Balance sheet account registers across banking, receivables, assets, payables, liabilities, and equity
              </p>
            </div>
            <Link
              href="/chart-of-accounts"
              className="inline-flex h-9 items-center gap-1.5 rounded-none border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50"
            >
              <span>Chart of accounts</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
            </Link>
          </div>

          {/* 6 Register Directory Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {REGISTER_CARDS.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group rounded-none border border-slate-200 bg-white p-4 hover:border-blue-300 transition-colors flex items-center justify-between"
              >
                <div>
                  <h2 className="text-[14px] font-semibold text-slate-900">{card.title}</h2>
                  <p className="mt-0.5 text-[12px] text-slate-500">{card.accountType}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-700" />
              </Link>
            ))}
          </div>

          {/* Searchable BAL Account Register Table */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-slate-900">
                All Balance Sheet Registers ({registerAccounts.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter register accounts..."
                  className="h-8 w-full rounded-none border border-slate-300 bg-white pl-8 pr-3 text-[12.5px] text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-none border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Account Name</th>
                    <th className="px-4 py-2.5">Account Type</th>
                    <th className="px-4 py-2.5">Detail Type</th>
                    <th className="px-4 py-2.5 text-right">Balance</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registerAccounts.map((acc) => {
                    const href = getRegisterHref(acc);
                    return (
                      <tr key={acc.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          <Link href={href} className="text-blue-700 hover:underline">
                            {acc.parentName ? `${acc.parentName} : ${acc.name}` : acc.name}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{acc.accountType}</td>
                        <td className="px-4 py-2.5 text-slate-500">{acc.detailType}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-900">
                          {acc.workspaceBalance === null
                            ? '$0.00'
                            : `${acc.workspaceBalance < 0 ? '-' : ''}$${Math.abs(
                                acc.workspaceBalance
                              ).toFixed(2)}`}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Link
                            href={href}
                            className="text-[12.5px] font-medium text-blue-700 hover:underline"
                          >
                            View register
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <CreateActionsPanel
        open={actionsPanelOpen}
        favoriteActionIds={favoriteActionIds}
        onClose={() => setActionsPanelOpen(false)}
        onSaveFavorites={saveFavorites}
        onSelectAction={handleActionDispatch}
      />

      <QuickActionModal
        action={activeQuickAction}
        onClose={() => setActiveQuickAction(null)}
        onSubmitEntry={submitQuickEntry}
      />

      <DetailInspectorDrawer
        detailType={detailType}
        entries={entries}
        onClose={() => setDetailType(null)}
        onTriggerAction={handleActionDispatch}
      />
    </AppShell>
  );
}

export default function RegistersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <RegistersLandingContent />
    </Suspense>
  );
}
