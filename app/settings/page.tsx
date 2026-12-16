'use client';

import React, { Suspense, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import SettingsWorkflow from '@/components/SettingsWorkflow';
import {
  CreateActionsPanel,
  DetailInspectorDrawer,
  QuickActionModal,
  type DetailInspectorType,
} from '@/components/DashboardDrawers';
import { useWorkspace } from '@/components/WorkspaceContext';
import { getRouteForActionId, type RailSectionId } from '@/lib/dashboard-data';

function SettingsRouteContent() {
  const router = useRouter();
  const {
    favoriteActionIds,
    entries,
    saveFavorites,
    submitQuickEntry,
    exportSummaryCsv,
  } = useWorkspace();

  const [activeSection, setActiveSection] = useState<RailSectionId>('settings');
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
      activeTabId="settings"
      onSelectTab={(tabId) => {
        if (tabId === 'dashboard') router.push('/');
        else if (tabId === 'crm') router.push('/customers');
        else if (tabId === 'reports') router.push('/reports');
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
      <SettingsWorkflow />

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

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SettingsRouteContent />
    </Suspense>
  );
}
