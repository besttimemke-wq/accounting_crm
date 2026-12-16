'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function MarketingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'marketing',
          tabId: 'marketing',
          title: 'Marketing',
          subtitle: 'Social publishing and website merchandising',
          defaultViewId: 'social-create',
          views: [
            { id: 'social-create', label: 'Social Publishing — Create' },
            {
              id: 'social-publish',
              label: 'Social Publishing — Publish',
              note: 'Social channels are configured to integrate with Buffer for scheduled publishing and channel groups.',
            },
            { id: 'banners', label: 'Website — Banners' },
            { id: 'popups', label: 'Website — Popups' },
            { id: 'promotions', label: 'Website — Promotions' },
          ],
          quickLinks: [
            { label: 'Social Settings', route: '/settings?section=marketing' },
          ],
        }}
      />
    </Suspense>
  );
}
