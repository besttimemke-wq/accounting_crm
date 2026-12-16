'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function ExpensesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'accounting',
          tabId: 'accounting',
          title: 'Expenses Overview',
          subtitle: 'Expense transactions, vendors, bills, and bill payments',
          defaultViewId: 'overview',
          views: [
            { id: 'overview', label: 'Overview', route: '/expenses' },
            { id: 'expense-tx', label: 'Expense transactions', route: '/record-expense' },
            { id: 'vendors', label: 'Vendors', route: '/vendors' },
            { id: 'bills', label: 'Bills', route: '/bills' },
            { id: 'bill-payments', label: 'Bill payments', route: '/pay-bills' },
          ],
          quickLinks: [
            { label: 'Record expense', route: '/record-expense' },
            { label: 'Create bill', route: '/create-bill' },
            { label: 'Upload multiple bills', route: '/upload-bills' },
          ],
        }}
      />
    </Suspense>
  );
}
