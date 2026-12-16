'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function SalesChannelsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'accounting',
          tabId: 'accounting',
          title: 'Sales Channels',
          subtitle: 'Connected storefronts, marketplaces, and channel sync',
          defaultViewId: 'overview',
          views: [{ id: 'overview', label: 'Sales Channels' }],
          quickLinks: [
            { label: 'Sales transactions', route: '/sales' },
            { label: 'Channel settings', route: '/settings?section=products-services' },
          ],
        }}
      />
    </Suspense>
  );
}
