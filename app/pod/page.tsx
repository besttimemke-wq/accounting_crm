'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function PodPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'pod',
          tabId: 'pod',
          title: 'POD Studio',
          subtitle: 'Designs, collections, templates, and print-on-demand catalog',
          defaultViewId: 'designs',
          views: [
            { id: 'designs', label: 'My Designs' },
            { id: 'my-collections', label: 'My Collections' },
            { id: 'templates', label: 'My Templates' },
            { id: 'catalog', label: 'Catalog (Accessories, Home goods, Men, Women, Children)' },
            { id: 'collections', label: 'Collections' },
          ],
          quickLinks: [
            { label: 'Design Studio Settings', route: '/settings?section=design-studio' },
            { label: 'Shop Settings', route: '/settings?section=shop' },
          ],
        }}
      />
    </Suspense>
  );
}
