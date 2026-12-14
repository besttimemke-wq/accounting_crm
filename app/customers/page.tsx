'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AppShell from '@/components/AppShell';
import CustomersHub from '@/components/CustomersHub';
import {
  CreateActionsPanel,
  DetailInspectorDrawer,
  QuickActionModal,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import { useWorkspace } from '@/components/WorkspaceContext';
import { getRouteForActionId, type RailSectionId } from '@/lib/dashboard-data';

function CustomersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openNewFromQuery = searchParams.get('new') === '1';

  const {
    favoriteActionIds,
    entries,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
  } = useWorkspace();

  const [activeSection, setActiveSection] = useState<RailSectionId>('contacts');
  const [actionsPanelOpen, setActionsPanelOpen] = useState(false);
  const [forceNewCount, setForceNewCount] = useState(0);
  const [activeQuickAction, setActiveQuickAction] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [detailType, setDetailType] = useState<DetailInspectorType>(null);

  const handleActionDispatch = (label: string, id: string) => {
    if (id === 'customers-hub') {
      setForceNewCount(0);
      router.push('/customers');
      return;
    }
    if (id === 'add-customer') {
      setForceNewCount((c) => c + 1);
      router.push('/customers?new=1');
      return;
    }
    const route = getRouteForActionId(id);
    if (route) {
      router.push(route);
      return;
    }
    setActiveQuickAction({ id, label });
  };

  return (
    <AppShell
      activeTabId="crm"
      onSelectTab={(tabId) => {
        if (tabId === 'crm') {
          setForceNewCount(0);
          router.push('/customers');
        } else {
          router.push('/');
        }
      }}
      activeSection={activeSection}
      onSelectSection={(sec) => {
        setActiveSection(sec);
        if (sec === 'dashboard') {
          router.push('/');
        }
      }}
      onSidebarAction={(actionId) => {
        if (actionId === 'business-overview' || actionId === 'sales-funnel') {
          router.push('/');
        } else if (
          actionId === 'contacts-root' ||
          actionId === 'all-customers' ||
          actionId === 'open-leads' ||
          actionId === 'segments'
        ) {
          setForceNewCount(0);
          router.push('/customers');
        } else if (actionId === 'add-customer') {
          setForceNewCount((c) => c + 1);
          router.push('/customers?new=1');
        } else if (actionId === 'create-actions-nav') {
          setActionsPanelOpen(true);
        } else if (actionId === 'bank-registers' || actionId === 'bank-accounts-nav') {
          setDetailType('registers');
        } else if (actionId === 'profit-loss') {
          setDetailType('profit-loss');
        } else if (actionId === 'cash-flow') {
          setDetailType('cash-flow');
        } else {
          const route = getRouteForActionId(actionId);
          if (route) router.push(route);
        }
      }}
      onOpenQuickCreate={() => setActionsPanelOpen(true)}
      onOpenFavorites={() => setActionsPanelOpen(true)}
      onOpenAnalyticsModal={() => setDetailType('profit-loss')}
      onExportSummary={exportSummaryCsv}
      onTriggerSearchAction={(label, id) =>
        handleActionDispatch(label, id || 'search-action')
      }
    >
      <CustomersHub
        key={`${openNewFromQuery ? 'new' : 'list'}-${forceNewCount}`}
        initialOpenNew={openNewFromQuery || forceNewCount > 0}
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

export default function CustomersPage() {
  return (
    <Suspense fallback={null}>
      <CustomersPageContent />
    </Suspense>
  );
}
