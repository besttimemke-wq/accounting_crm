'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function SalesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'accounting',
          tabId: 'accounting',
          title: 'Sales',
          subtitle: 'Sales transactions, invoices, payment links, and orders',
          defaultViewId: 'transactions',
          views: [
            { id: 'transactions', label: 'Sales transactions' },
            { id: 'payment-links', label: 'Payment links' },
            { id: 'invoices', label: 'Invoices', route: '/create-invoice' },
            { id: 'channels', label: 'Sales channels', route: '/sales-channels' },
            { id: 'products', label: 'Products & services', route: '/products-services' },
            { id: 'orders', label: 'Orders', route: '/products-services?view=orders' },
          ],
          quickLinks: [
            { label: 'Create invoice', route: '/create-invoice' },
            { label: 'Create sales receipt', route: '/create-sales-receipt' },
            { label: 'Add product or service', route: '/products-services?new=1' },
          ],
        }}
      />
    </Suspense>
  );
}
