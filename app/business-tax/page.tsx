'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function BusinessTaxPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'accounting',
          tabId: 'accounting',
          title: 'Business Tax',
          subtitle: 'Tax returns, tax summaries, and yearend filings',
          defaultViewId: 'return',
          views: [
            { id: 'return', label: 'Create tax return' },
            { id: 'summary', label: 'Tax Summary' },
            { id: 'yearend', label: 'Yearend Tax filing' },
          ],
          quickLinks: [
            { label: 'Profit & Loss', route: '/reports?report=profit-loss-comparison' },
            { label: 'Sales Tax Account', route: '/liability-register?account=Sales%20tax%20payable' },
          ],
        }}
      />
    </Suspense>
  );
}
