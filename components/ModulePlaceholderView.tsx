'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import AppShell from '@/components/AppShell';
import {
  CreateActionsPanel,
  DetailInspectorDrawer,
  QuickActionModal,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import { useWorkspace } from '@/components/WorkspaceContext';
import {
  getRouteForActionId,
  type CanonicalSectionId,
} from '@/lib/dashboard-data';

export interface PlaceholderViewOption {
  id: string;
  label: string;
  route?: string;
  note?: string;
}

export interface ModulePlaceholderConfig {
  section: CanonicalSectionId;
  tabId: string;
  title: string;
  subtitle?: string;
  defaultViewId: string;
  viewParamKey?: string;
  views: PlaceholderViewOption[];
  quickLinks?: { label: string; route: string }[];
  notice?: string;
}

export default function ModulePlaceholderView({
  config,
}: {
  config: ModulePlaceholderConfig;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    favoriteActionIds,
    entries,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
  } = useWorkspace();

  const paramKey = config.viewParamKey || 'view';
  const currentViewId = searchParams.get(paramKey) || config.defaultViewId;
  const activeView =
    config.views.find((v) => v.id === currentViewId) || config.views[0];

  const [actionsPanelOpen, setActionsPanelOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [detailType, setDetailType] = useState<DetailInspectorType>(null);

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
    if (route) {
      router.push(route);
    }
  };

  return (
    <AppShell
      activeTabId={config.tabId}
      onSelectTab={(tabId) => {
        if (tabId === 'dashboard') router.push('/');
        else if (tabId === 'crm') router.push('/customers');
        else if (tabId === 'reports') router.push('/reports');
        else if (tabId === 'settings') router.push('/settings');
      }}
      activeSection={config.section}
      onSelectSection={() => {}}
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
                {config.title}
              </h1>
              {config.subtitle && (
                <p className="mt-0.5 text-[13px] text-neutral-600">{config.subtitle}</p>
              )}
            </div>

            {config.quickLinks && config.quickLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {config.quickLinks.map((ql) => (
                  <Link
                    key={ql.route}
                    href={ql.route}
                    className="inline-flex h-8 items-center gap-1 rounded-none border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-slate-800 hover:bg-slate-50"
                  >
                    <span>{ql.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Sub-route Navigation */}
          {config.views.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {config.views.map((v) => {
                const isActive = v.id === activeView?.id;
                const targetHref =
                  v.route ||
                  `?${paramKey}=${encodeURIComponent(v.id)}`;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => router.push(targetHref)}
                    className={`h-8 rounded-none px-3 text-[12.5px] font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Optional Note Banner */}
          {(config.notice || activeView?.note) && (
            <div className="rounded-none border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-700">
              {activeView?.note || config.notice}
            </div>
          )}

          {/* Clean Light Placeholder Surface */}
          <div className="rounded-none border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
            <h2 className="text-[16px] font-medium text-slate-900">
              {activeView ? `${config.title} — ${activeView.label}` : config.title}
            </h2>
            <p className="text-[13px] text-slate-500">
              Route aligned and ready for HTML template integration.
            </p>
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
