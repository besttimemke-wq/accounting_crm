'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function FulfillmentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'fulfillment',
          tabId: 'fulfillment',
          title: 'Fulfillment',
          subtitle: '3PL, warehouses, inventory stock, physical orders, and shipments',
          defaultViewId: '3pl',
          views: [
            { id: '3pl', label: '3PL' },
            { id: 'on-hand', label: 'On-Hand Stock' },
            { id: 'batches', label: 'Batches' },
            { id: 'issues', label: 'Order issues' },
            { id: 'returns', label: 'Returns & Claims' },
            { id: 'providers', label: 'Providers' },
            { id: 'stock', label: 'Stock' },
            { id: 'stock-levels', label: 'Stock levels' },
            { id: 'warehouses', label: 'Warehouses' },
            { id: 'physical-orders', label: 'Physical Orders' },
            { id: 'shipments', label: 'Shipments' },
            { id: 'purchase-orders', label: 'Purchase orders' },
          ],
          quickLinks: [
            { label: 'Fulfillment Settings', route: '/settings?section=fulfillment' },
            { label: 'Products & Stock', route: '/products-services' },
          ],
        }}
      />
    </Suspense>
  );
}
