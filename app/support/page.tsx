'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'support',
          tabId: 'support',
          title: 'Support',
          subtitle: 'Customer tickets and omnichannel messaging',
          defaultViewId: 'tickets',
          views: [
            { id: 'tickets', label: 'Inbox & Tickets' },
            { id: 'omnichannel', label: 'Omnichannel Inbox' },
          ],
          quickLinks: [
            { label: 'Support Settings', route: '/settings?section=support' },
            { label: 'Support Reports', route: '/reports?report=recent-transactions' },
          ],
        }}
      />
    </Suspense>
  );
}
