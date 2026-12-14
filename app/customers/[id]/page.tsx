'use client';

import React, { Suspense, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import AppShell from '@/components/AppShell';
import CustomerProfileView from '@/components/CustomerProfileView';
import {
  CreateActionsPanel,
  DetailInspectorDrawer,
  QuickActionModal,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import { useWorkspace } from '@/components/WorkspaceContext';
import { getRouteForActionId, type RailSectionId } from '@/lib/dashboard-data';

function CustomerProfileContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab');

  const {
    favoriteActionIds,
    entries,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
  } = useWorkspace();

  const [activeSection, setActiveSection] = useState<RailSectionId>('contacts');
  const [actionsPanelOpen, setActionsPanelOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [detailType, setDetailType] = useState<DetailInspectorType>(null);

  const handleActionDispatch = (label: string, id: string) => {
    if (id === 'record-payment') {
      router.push(`/record-payment?customerId=${params.id}`);
      return;
    }
    if (id === 'create-recurring-payment' || id === 'recurring-payment') {
      router.push(`/recurring-payment?customerId=${params.id}`);
      return;
    }
    if (id === 'create-statement') {
      router.push(`/create-statement?customerId=${params.id}`);
      return;
    }
    const route = getRouteForActionId(id);
    if (route) {
      router.push(route);
      return;
    }
    setActiveQuickAction({ id, label });
  };

  const resolvedInitialTab =
    initialTabParam === 'tasks'
      ? 'tasks'
      : initialTabParam === 'statements'
        ? 'statements'
        : initialTabParam === 'recurring'
          ? 'recurring'
          : 'txn-list';

  return (
    <AppShell
      activeTabId="crm"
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
        if (sec === 'dashboard') {
          router.push('/');
        }
      }}
      onSidebarAction={(actionId) => {
        if (actionId === 'business-overview' || actionId === 'sales-funnel') {
          router.push('/');
        } else if (actionId === 'open-tasks') {
          router.push(`/customers/${params.id}?tab=tasks`);
        } else if (actionId === 'record-payment') {
          router.push(`/record-payment?customerId=${params.id}`);
        } else if (actionId === 'create-recurring-payment' || actionId === 'recurring-payment') {
          router.push(`/recurring-payment?customerId=${params.id}`);
        } else if (actionId === 'create-statement') {
          router.push(`/create-statement?customerId=${params.id}`);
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
      <CustomerProfileView
        key={`${params.id}-${resolvedInitialTab}`}
        customerId={params.id}
        initialTab={resolvedInitialTab}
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

export default function CustomerProfilePage() {
  return (
    <Suspense fallback={null}>
      <CustomerProfileContent />
    </Suspense>
  );
}
