'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AppShell from '@/components/AppShell';
import RecurringPaymentForm from '@/components/RecurringPaymentForm';
import {
  CreateActionsPanel,
  DetailInspectorDrawer,
  QuickActionModal,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import { useWorkspace } from '@/components/WorkspaceContext';
import { getRouteForActionId, type RailSectionId } from '@/lib/dashboard-data';

function RecurringPaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCustomerId = searchParams.get('customerId') || '';

  const {
    favoriteActionIds,
    entries,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
  } = useWorkspace();

  const [activeSection, setActiveSection] = useState<RailSectionId>('dashboard');
  const [actionsPanelOpen, setActionsPanelOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [detailType, setDetailType] = useState<DetailInspectorType>(null);

  const handleActionDispatch = (label: string, id: string) => {
    if (id === 'create-recurring-payment' || id === 'recurring-payment') {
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
      onSidebarAction={(actionId) => {
        if (actionId === 'business-overview' || actionId === 'sales-funnel') {
          router.push('/');
          return;
        }
        const route = getRouteForActionId(actionId);
        if (route) {
          if (route !== '/recurring-payment') router.push(route);
          return;
        }
        if (actionId === 'create-actions-nav') {
          setActionsPanelOpen(true);
        } else if (actionId === 'customize-nav') {
          router.push('/');
        } else if (actionId === 'bank-registers' || actionId === 'bank-accounts-nav') {
          setDetailType('registers');
        } else if (actionId === 'profit-loss') {
          setDetailType('profit-loss');
        } else if (actionId === 'cash-flow') {
          setDetailType('cash-flow');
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
      <RecurringPaymentForm initialCustomerId={initialCustomerId} />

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

export default function RecurringPaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <RecurringPaymentContent />
    </Suspense>
  );
}
