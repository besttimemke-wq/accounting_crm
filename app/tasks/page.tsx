'use client';

import React, { Suspense } from 'react';
import ModulePlaceholderView from '@/components/ModulePlaceholderView';

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ModulePlaceholderView
        config={{
          section: 'tasks',
          tabId: 'tasks',
          title: 'Tasks & Projects',
          subtitle: 'Projects, task lists, and kanban boards',
          defaultViewId: 'all-tasks',
          views: [
            { id: 'projects', label: 'Projects' },
            { id: 'all-tasks', label: 'All tasks' },
            { id: 'kanban', label: 'Kanban' },
          ],
        }}
      />
    </Suspense>
  );
}
