'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AppShell from '@/components/AppShell';
import BillsPayBillsWorkflow, {
  type BillsTabId,
  type BillsViewMode,
} from '@/components/BillsPayBillsWorkflow';
import {
  CreateActionsPanel,
  DetailInspectorDrawer,
  QuickActionModal,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import { useWorkspace } from '@/components/WorkspaceContext';
import { getRouteForActionId, type RailSectionId } from '@/lib/dashboard-data';

function BillsRouteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    favoriteActionIds,
    entries,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
  } = useWorkspace();

  const viewParam = searchParams.get('view');
  const tabParam = searchParams.get('tab');

  const initialView: BillsViewMode =
    viewParam === 'create' ||
    viewParam === 'recurring' ||
    viewParam === 'pay' ||
    viewParam === 'payment-detail'
      ? viewParam
      : 'landing';

  const initialTab: BillsTabId =
    tabParam === 'tab-unpaid' || tabParam === 'tab-paid' ? tabParam : 'tab-review';

  const [activeSection, setActiveSection] = useState<RailSectionId>('dashboard');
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
    if (actionId === 'business-overview' || actionId === 'sales-funnel' || actionId === 'customize-nav') {
      router.push('/');
      return;
    }
    if (actionId === 'create-actions-nav') {
      setActionsPanelOpen(true);
      return;
    }
    if (actionId === 'bank-registers' || actionId === 'bank-accounts-nav') {
      setDetailType('registers');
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
      activeTabId="dashboard"
      onSelectTab={(tabId) => {
        if (tabId === 'crm') {
          router.push('/customers');
        } else {
          router.push('/');
        }
      }}
      activeSection={activeSection}
      onSelectSection={(sec) => {
        setActiveSection(sec);
        if (sec === 'contacts') {
          router.push('/customers');
        }
      }}
      onSidebarAction={handleSidebarAction}
      onOpenQuickCreate={() => setActionsPanelOpen(true)}
      onOpenFavorites={() => setActionsPanelOpen(true)}
      onOpenAnalyticsModal={() => setDetailType('profit-loss')}
      onExportSummary={exportSummaryCsv}
      onTriggerSearchAction={(label, id) =>
        handleActionDispatch(label, id || 'search-action')
      }
    >
      <BillsPayBillsWorkflow
        key={`${initialView}-${initialTab}`}
        initialView={initialView}
        initialTab={initialTab}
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

export default function BillsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <BillsRouteContent />
    </Suspense>
  );
}
