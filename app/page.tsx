'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DashboardOverview from '@/components/DashboardOverview';
import {
  CustomizePanel,
  CreateActionsPanel,
  QuickActionModal,
  DetailInspectorDrawer,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import { useWorkspace } from '@/components/WorkspaceContext';
import { TOP_TABS, getRouteForActionId, type RailSectionId } from '@/lib/dashboard-data';
import { ArrowLeft } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const {
    enabledWidgets,
    favoriteActionIds,
    metrics,
    entries,
    saveWidgets,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
    showToast,
  } = useWorkspace();

  const [activeTabId, setActiveTabId] = useState<string>('dashboard');
  const [activeSection, setActiveSection] = useState<RailSectionId>('dashboard');

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [actionsPanelOpen, setActionsPanelOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [detailType, setDetailType] = useState<DetailInspectorType>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState('just now');

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setLastUpdatedLabel('just now');
      showToast('Dashboard figures refreshed');
    }, 450);
  };

  const handleActionDispatch = (label: string, id: string) => {
    const route = getRouteForActionId(id);
    if (route) {
      router.push(route);
      return;
    }
    setActiveQuickAction({ id, label });
  };

  const handleSidebarAction = (actionId: string) => {
    if (actionId === 'customize-nav') {
      setCustomizeOpen(true);
    } else if (actionId === 'create-actions-nav') {
      setActionsPanelOpen(true);
    } else if (actionId === 'bank-registers' || actionId === 'bank-accounts-nav') {
      setDetailType('registers');
    } else if (actionId === 'profit-loss') {
      setDetailType('profit-loss');
    } else if (actionId === 'cash-flow') {
      setDetailType('cash-flow');
    } else if (actionId === 'sales-funnel') {
      setActiveTabId('dashboard');
      setActiveSection('dashboard');
    } else {
      const route = getRouteForActionId(actionId);
      if (route) {
        router.push(route);
      }
    }
  };

  const currentTabMeta = TOP_TABS.find((t) => t.id === activeTabId) || TOP_TABS[0];

  return (
    <AppShell
      activeTabId={activeTabId}
      onSelectTab={setActiveTabId}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onSidebarAction={handleSidebarAction}
      onOpenQuickCreate={() => setActionsPanelOpen(true)}
      onOpenFavorites={() => setActionsPanelOpen(true)}
      onOpenAnalyticsModal={() => setDetailType('profit-loss')}
      onExportSummary={exportSummaryCsv}
      onTriggerSearchAction={(label, id) =>
        handleActionDispatch(label, id || 'search-action')
      }
    >
      {activeTabId === 'dashboard' ? (
        <DashboardOverview
          enabledWidgets={enabledWidgets}
          favoriteActionIds={favoriteActionIds}
          metrics={metrics}
          entries={entries}
          onOpenCustomize={() => setCustomizeOpen(true)}
          onOpenActionsPanel={() => setActionsPanelOpen(true)}
          onTriggerAction={handleActionDispatch}
          onOpenDetail={(type) => setDetailType(type)}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
          lastUpdatedLabel={lastUpdatedLabel}
        />
      ) : (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px]">
            <span className="text-neutral-500">
              {currentTabMeta.breadcrumb.split('/')[0]?.trim()}
            </span>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">
              {currentTabMeta.breadcrumb.split('/')[1]?.trim()}
            </span>
          </nav>

          <div className="rounded-xl border border-neutral-200 bg-white p-8">
            <h1 className="text-xl font-semibold text-neutral-950">{currentTabMeta.label}</h1>
            <p className="mt-1.5 max-w-xl text-[13px] text-neutral-500">
              This workspace view shares the unified navigation shell, typography, and surface
              system. Pass your next HTML screen whenever you are ready to populate this route, or
              return to the Dashboard Overview.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTabId('dashboard');
                  setActiveSection('dashboard');
                }}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-neutral-900 px-4 text-[13px] font-medium text-white hover:bg-neutral-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Dashboard</span>
              </button>
              <button
                type="button"
                onClick={() => router.push('/customers')}
                className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Open Customers Hub
              </button>
              <button
                type="button"
                onClick={() => router.push('/create-sales-receipt')}
                className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Create sales receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawers & Modals */}
      <CustomizePanel
        open={customizeOpen}
        enabledWidgets={enabledWidgets}
        onClose={() => setCustomizeOpen(false)}
        onSave={saveWidgets}
      />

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
