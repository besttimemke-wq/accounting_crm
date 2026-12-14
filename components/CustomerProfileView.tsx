'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Plus,
  Search,
  Clock,
  ArrowUpDown,
  MessageSquare,
  Pencil,
  FileText,
  ChevronDown,
  DollarSign,
  CheckCircle2,
  ClipboardList,
  Star,
  RotateCw,
  Bold,
  Italic,
  Underline,
  List,
  Trash2,
  X,
  Paperclip,
  FolderOpen,
  UserCheck,
  Filter,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace, type CustomerRecord } from '@/components/WorkspaceContext';
import CustomerDrawer, { type CustomerDrawerSection } from '@/components/CustomerDrawer';

type ProfileTabId =
  | 'txn-list'
  | 'activity-feed'
  | 'statements'
  | 'recurring'
  | 'details'
  | 'late-fees'
  | 'notes'
  | 'tasks';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function CustomerProfileView({
  customerId,
  initialTab = 'txn-list',
}: {
  customerId: string;
  initialTab?: ProfileTabId;
}) {
  const router = useRouter();
  const {
    customers,
    invoices,
    salesReceipts,
    estimates,
    payments,
    recurringTemplates,
    statements,
    customerNotes,
    customerTasks,
    saveCustomer,
    toggleCustomerStatus,
    addCustomerNote,
    addCustomerTask,
    toggleCustomerTask,
    deleteCustomerTask,
    submitQuickEntry,
    showToast,
  } = useWorkspace();

  const customer: CustomerRecord =
    customers.find((c) => c.id === customerId) || customers[0];

  const [sidebarSearch, setSidebarSearch] = useState('');
  const [sidebarSort, setSidebarSort] = useState<'recent' | 'name'>('recent');
  const [activeTab, setActiveTab] = useState<ProfileTabId>(initialTab);

  // Header Dropdowns & Modals
  const [editMenuOpen, setEditMenuOpen] = useState(false);
  const [newTxnMenuOpen, setNewTxnMenuOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [receivePaymentOpen, setReceivePaymentOpen] = useState(false);
  const [paymentAmt, setPaymentAmt] = useState('5.00');

  // Edit Customer Drawer
  const [customerDrawerOpen, setCustomerDrawerOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<CustomerRecord | null>(null);
  const [drawerSection, setDrawerSection] = useState<CustomerDrawerSection>('contact');

  // Txn List Filters
  const [txnTypeFilter, setTxnTypeFilter] = useState('All plus deposits');
  const [txnStatusFilter, setTxnStatusFilter] = useState('All');

  // Recurring local state
  const [recurringSearch, setRecurringSearch] = useState('');
  const [recurringList, setRecurringList] = useState<
    { id: string; name: string; type: string; interval: string; nextDate: string; amount: number }[]
  >([]);
  const [newTemplateOpen, setNewTemplateOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplAmount, setTplAmount] = useState('45.00');
  const [tplInterval, setTplInterval] = useState('Monthly');

  // Customer Details toggles
  const [showExistingAtt, setShowExistingAtt] = useState(false);
  const [showAllAddresses, setShowAllAddresses] = useState(false);

  // Notes state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [notePinned, setNotePinned] = useState(false);

  // Add Task Drawer
  const taskFileInputRef = useRef<HTMLInputElement>(null);
  const [taskDrawerOpen, setTaskDrawerOpen] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssign, setTaskAssign] = useState('Workspace Admin');
  const [taskDate, setTaskDate] = useState('2026-11-22');
  const [taskPriority, setTaskPriority] = useState<'-' | 'High' | 'Medium' | 'Low'>('-');
  const [taskAttachments, setTaskAttachments] = useState<
    { id: string; name: string; sizeLabel: string }[]
  >([]);
  const [taskPriorityFilter, setTaskPriorityFilter] = useState<string>('All');

  // Filtered Sidebar Customers
  const sidebarCustomers = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
    if (sidebarSort === 'name') {
      return [...list].sort((a, b) => a.displayName.localeCompare(b.displayName));
    }
    return list;
  }, [customers, sidebarSearch, sidebarSort]);

  // Customer-specific transactions
  const customerTransactions = useMemo(() => {
    const lowerName = customer.displayName.toLowerCase();
    const rows: {
      id: string;
      date: string;
      type: string;
      no: string;
      customer: string;
      memo: string;
      amount: number;
      status: string;
      route: string;
    }[] = [];

    if (customer.id === 'sample-customer') {
      rows.push({
        id: 'sample-inv-1001',
        date: '11/1/26',
        type: 'Invoice',
        no: '1001',
        customer: customer.displayName,
        memo: '',
        amount: 5.0,
        status: 'Due in 9 days',
        route: '/create-invoice',
      });
    }

    invoices
      .filter((inv) => inv.customerName.toLowerCase() === lowerName)
      .forEach((inv) => {
        rows.push({
          id: inv.id,
          date: inv.invoiceDate,
          type: 'Invoice',
          no: inv.invoiceNo,
          customer: inv.customerName,
          memo: inv.terms,
          amount: inv.total,
          status: inv.status === 'sent' ? 'Sent' : 'Draft',
          route: '/create-invoice',
        });
      });

    salesReceipts
      .filter((sr) => sr.customerName.toLowerCase() === lowerName)
      .forEach((sr) => {
        rows.push({
          id: sr.id,
          date: sr.date,
          type: 'Sales Receipt',
          no: sr.receiptNo,
          customer: sr.customerName,
          memo: sr.paymentMethod,
          amount: sr.total,
          status: 'Deposited',
          route: '/create-sales-receipt',
        });
      });

    estimates
      .filter((est) => est.customerName.toLowerCase() === lowerName)
      .forEach((est) => {
        rows.push({
          id: est.id,
          date: est.estimateDate,
          type: 'Estimate',
          no: est.estimateNo,
          customer: est.customerName,
          memo: est.acceptedBy ? `Accepted by ${est.acceptedBy}` : '',
          amount: est.total,
          status: est.status === 'accepted' ? 'Accepted' : est.status === 'sent' ? 'Sent' : 'Pending',
          route: '/create-estimate',
        });
      });

    payments
      .filter(
        (p) =>
          p.customerId === customer.id || p.customerName.toLowerCase() === lowerName
      )
      .forEach((p) => {
        rows.push({
          id: p.id,
          date: p.paymentDate,
          type: 'Payment',
          no: p.referenceNo || p.invoiceNo || p.id.slice(-4),
          customer: p.customerName,
          memo: p.memo || p.paymentMethod,
          amount: p.amount,
          status: 'Deposited',
          route: `/record-payment?customerId=${customer.id}`,
        });
      });

    return rows.filter((r) => {
      if (txnTypeFilter === 'Invoices' && r.type !== 'Invoice') return false;
      if (txnTypeFilter === 'Estimates' && r.type !== 'Estimate') return false;
      if (txnTypeFilter === 'Sales Receipts' && r.type !== 'Sales Receipt') return false;
      if (txnStatusFilter !== 'All' && r.status !== txnStatusFilter) return false;
      return true;
    });
  }, [
    customer.id,
    customer.displayName,
    invoices,
    salesReceipts,
    estimates,
    payments,
    txnTypeFilter,
    txnStatusFilter,
  ]);

  const txnsTotal = useMemo(
    () => customerTransactions.reduce((sum, r) => sum + r.amount, 0),
    [customerTransactions]
  );

  const notesForCustomer = useMemo(
    () => customerNotes.filter((n) => n.customerId === customer.id),
    [customerNotes, customer.id]
  );

  const tasksForCustomer = useMemo(
    () =>
      customerTasks.filter((t) => {
        if (t.customerId !== customer.id) return false;
        if (taskPriorityFilter !== 'All' && t.priority !== taskPriorityFilter) return false;
        return true;
      }),
    [customerTasks, customer.id, taskPriorityFilter]
  );

  const openEditDrawer = (
    sec: CustomerDrawerSection = 'contact',
    target: CustomerRecord | null = customer
  ) => {
    setEditingTarget(target);
    setDrawerSection(sec);
    setCustomerDrawerOpen(true);
  };

  const openTaskDrawer = () => {
    setTaskName('');
    setTaskDesc('');
    setTaskPriority('-');
    setTaskDate('2026-11-22');
    setTaskAttachments([]);
    setTaskDrawerOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    addCustomerTask({
      customerId: customer.id,
      name: taskName.trim() || 'Follow up with customer',
      description: taskDesc.trim(),
      assignedTo: taskAssign,
      dueDate: taskDate,
      priority: taskPriority,
      completed: false,
      attachments: taskAttachments,
    });
    setTaskDrawerOpen(false);
    setActiveTab('tasks');
  };

  const handlePostNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    addCustomerNote({
      customerId: customer.id,
      title: noteTitle.trim() || 'Customer Note',
      body: noteBody.trim(),
      pinned: notePinned,
    });
    setNoteTitle('');
    setNoteBody('');
    setNotePinned(false);
  };

  const handleTaskFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added = Array.from(files).map((f) => ({
      id: `task-att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: f.name,
      sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setTaskAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const billingFormatted = [
    customer.billingStreet1,
    customer.billingStreet2,
    [customer.billingCity, customer.billingState, customer.billingZip].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ');

  const shippingFormatted = customer.shippingSameAsBilling
    ? billingFormatted
    : [
        customer.shippingStreet1,
        [customer.shippingCity, customer.shippingState, customer.shippingZip]
          .filter(Boolean)
          .join(', '),
      ]
        .filter(Boolean)
        .join(', ');

  const TABS: { id: ProfileTabId; label: string; isNew?: boolean }[] = [
    { id: 'txn-list', label: 'Transaction List' },
    { id: 'activity-feed', label: 'Activity Feed' },
    { id: 'statements', label: 'Statements' },
    { id: 'recurring', label: 'Recurring Transactions' },
    { id: 'details', label: 'Customer Details' },
    { id: 'late-fees', label: 'Late Fees' },
    { id: 'notes', label: 'Notes' },
    { id: 'tasks', label: 'Tasks', isNew: true },
  ];

  return (
    <div className="flex min-h-full flex-col lg:flex-row bg-white">
      {/* Left Recently Viewed Customers Sidebar */}
      <aside className="w-full shrink-0 border-b border-neutral-200 bg-neutral-50/50 lg:w-72 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5">
          <button
            type="button"
            onClick={() => router.push('/customers')}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:underline"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Customers</span>
          </button>

          <button
            type="button"
            onClick={() => openEditDrawer('contact', null)}
            title="New customer"
            aria-label="New customer"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="border-b border-neutral-200 p-3">
          <div className="mb-1.5 text-[11px] font-medium text-neutral-500">
            Search by name or details
          </div>
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-400" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Search"
              className="h-8 w-full rounded-lg border border-neutral-200 bg-white pl-8 pr-3 text-[12.5px] focus:border-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 border-b border-neutral-200 px-4 py-2 text-[12px]">
          <button
            type="button"
            onClick={() => setSidebarSort('recent')}
            className={`inline-flex items-center gap-1 ${
              sidebarSort === 'recent'
                ? 'font-semibold text-neutral-950'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <Clock className="h-3 w-3" />
            <span>Recent</span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarSort('name')}
            className={`inline-flex items-center gap-1 ${
              sidebarSort === 'name'
                ? 'font-semibold text-neutral-950'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <ArrowUpDown className="h-3 w-3" />
            <span>Name</span>
          </button>
        </div>

        <div className="max-h-56 overflow-y-auto p-2 lg:max-h-[calc(100vh-240px)]">
          <div className="px-2 py-1.5 text-center text-[11px] text-neutral-500">
            Recently viewed customers
          </div>
          <div className="space-y-1">
            {sidebarCustomers.map((c) => {
              const isSelected = c.id === customer.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => router.push(`/customers/${c.id}`)}
                  className={`flex w-full flex-col rounded-lg px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-l-2 border-l-neutral-950 bg-neutral-200/75 font-medium'
                      : 'bg-neutral-100/70 hover:bg-neutral-200/60'
                  }`}
                >
                  <span className="truncate text-[13px] font-medium text-neutral-950">
                    {c.displayName}
                  </span>
                  <span className="text-[11.5px] text-neutral-600 tabular-nums">
                    {formatMoney(c.openBalance)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Profile Content */}
      <div className="min-w-0 flex-1 space-y-5 p-4 sm:p-6">
        {/* Top Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px]">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="text-neutral-500 hover:text-neutral-900 hover:underline"
            >
              Home
            </button>
            <span className="text-neutral-400">/</span>
            <button
              type="button"
              onClick={() => router.push('/customers')}
              className="text-neutral-500 hover:text-neutral-900 hover:underline"
            >
              Customers
            </button>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">{customer.displayName}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
              <span>Give feedback</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNewTxnMenuOpen(false);
                  setEditMenuOpen((o) => !o);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <span>Edit</span>
                <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
              </button>
              {editMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setEditMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setEditMenuOpen(false);
                        openEditDrawer('contact');
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      Edit customer details
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditMenuOpen(false);
                        toggleCustomerStatus(customer.id);
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      {customer.status === 'Active' ? 'Make inactive' : 'Make active'}
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setEditMenuOpen(false);
                  setNewTxnMenuOpen((o) => !o);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
              >
                <span>New transaction</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {newTxnMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setNewTxnMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-9 z-30 w-52 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxnMenuOpen(false);
                        router.push('/create-invoice');
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxnMenuOpen(false);
                        router.push(`/record-payment?customerId=${customer.id}`);
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxnMenuOpen(false);
                        router.push('/create-estimate');
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      Estimate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxnMenuOpen(false);
                        router.push('/create-sales-receipt');
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      Sales Receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxnMenuOpen(false);
                        router.push(`/create-statement?customerId=${customer.id}`);
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      Statement
                    </button>
                    <div className="my-1 border-t border-neutral-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxnMenuOpen(false);
                        openTaskDrawer();
                      }}
                      className="flex w-full rounded-lg px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                    >
                      Create task
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Profile Summary Card */}
        <section className="flex flex-col gap-6 rounded-xl border border-neutral-200 bg-white p-5 lg:flex-row lg:items-start">
          {/* Avatar + Name */}
          <div className="flex items-start gap-4 lg:w-64 shrink-0">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xl font-semibold text-neutral-600">
              {getInitials(customer.displayName)}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-xl font-semibold text-neutral-950">
                  {customer.displayName}
                </h1>
                {customer.status === 'Inactive' && (
                  <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-medium text-neutral-700">
                    Inactive
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => openEditDrawer('contact')}
                className="block text-[12px] text-blue-700 hover:underline"
              >
                {customer.companyName || 'Add company name'}
              </button>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => openEditDrawer('contact')}
                  title="Edit customer"
                  aria-label="Edit customer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-neutral-950"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => router.push(`/create-statement?customerId=${customer.id}`)}
                  title="Create statement"
                  aria-label="Create statement"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-neutral-950"
                >
                  <FileText className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Contact Details Grid */}
          <div className="grid flex-1 grid-cols-1 gap-x-6 gap-y-3 border-t border-neutral-200 pt-4 sm:grid-cols-2 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div>
              <div className="text-[11px] font-medium text-neutral-500">Email</div>
              {customer.email ? (
                <div className="text-[13px] text-neutral-900">{customer.email}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => openEditDrawer('contact')}
                  className="text-[12.5px] text-blue-700 hover:underline"
                >
                  Add email
                </button>
              )}
            </div>
            <div>
              <div className="text-[11px] font-medium text-neutral-500">Phone</div>
              {customer.phone ? (
                <div className="text-[13px] text-neutral-900 tabular-nums">{customer.phone}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => openEditDrawer('contact')}
                  className="text-[12.5px] text-blue-700 hover:underline"
                >
                  Add phone number
                </button>
              )}
            </div>
            <div>
              <div className="text-[11px] font-medium text-neutral-500">Billing address</div>
              {billingFormatted ? (
                <div className="text-[13px] text-neutral-900">{billingFormatted}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => openEditDrawer('addresses')}
                  className="text-[12.5px] text-blue-700 hover:underline"
                >
                  Add billing address
                </button>
              )}
            </div>
            <div>
              <div className="text-[11px] font-medium text-neutral-500">Shipping address</div>
              {shippingFormatted ? (
                <div className="text-[13px] text-neutral-900">{shippingFormatted}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => openEditDrawer('addresses')}
                  className="text-[12.5px] text-blue-700 hover:underline"
                >
                  Add shipping address
                </button>
              )}
            </div>
            <div>
              <div className="text-[11px] font-medium text-neutral-500">Notes</div>
              {customer.notes ? (
                <div className="truncate text-[13px] text-neutral-900">{customer.notes}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => openEditDrawer('notes')}
                  className="text-[12.5px] text-blue-700 hover:underline"
                >
                  Add notes
                </button>
              )}
            </div>
            <div>
              <div className="text-[11px] font-medium text-neutral-500">Custom Fields</div>
              <button
                type="button"
                onClick={() => openEditDrawer('additional')}
                aria-label="Edit custom fields"
                className="inline-flex items-center gap-1 text-[12.5px] text-blue-700 hover:underline"
              >
                <Pencil className="h-3 w-3" />
                <span>{customer.taxExemption || 'Edit'}</span>
              </button>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="w-full shrink-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:w-52">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-blue-800">
              <DollarSign className="h-3.5 w-3.5" />
              <span>Financial summary</span>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[12px] text-neutral-600">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span>Open Balance</span>
              </div>
              <div className="mt-0.5 text-lg font-semibold text-neutral-950 tabular-nums">
                {formatMoney(customer.openBalance)}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[12px] text-neutral-600">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                <span>Overdue payment</span>
              </div>
              <div className="mt-0.5 text-lg font-semibold text-neutral-950 tabular-nums">
                {formatMoney(customer.overdueBalance)}
              </div>
            </div>
          </div>
        </section>

        {/* 8-Tab Navigation Strip */}
        <div className="flex items-center gap-5 overflow-x-auto border-b border-neutral-200">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 py-3 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-neutral-950 text-neutral-950'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <span>{tab.label}</span>
                {tab.isNew && (
                  <span className="rounded bg-pink-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                    New
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: Transaction List */}
        {activeTab === 'txn-list' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={txnTypeFilter}
                onChange={(e) => setTxnTypeFilter(e.target.value)}
                className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-[13px]"
              >
                <option value="All plus deposits">All plus deposits</option>
                <option value="Invoices">Invoices</option>
                <option value="Estimates">Estimates</option>
                <option value="Sales Receipts">Sales Receipts</option>
              </select>
              <select
                value={txnStatusFilter}
                onChange={(e) => setTxnStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-[13px]"
              >
                <option value="All">All statuses</option>
                <option value="Due in 9 days">Due in 9 days</option>
                <option value="Sent">Sent</option>
                <option value="Deposited">Deposited</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-200">
              <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11.5px] font-medium text-neutral-500">
                    <th className="w-10 px-3 py-3">
                      <input type="checkbox" className="h-4 w-4 rounded accent-neutral-900" />
                    </th>
                    <th className="px-3 py-3">Date ▼</th>
                    <th className="px-3 py-3">Type</th>
                    <th className="px-3 py-3">No.</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3">Memo</th>
                    <th className="px-3 py-3 text-right">Amount</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {customerTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-neutral-500">
                        No transactions recorded for {customer.displayName} yet.
                      </td>
                    </tr>
                  ) : (
                    customerTransactions.map((row) => (
                      <tr key={row.id} className="hover:bg-neutral-50/70">
                        <td className="px-3 py-3">
                          <input type="checkbox" className="h-4 w-4 rounded accent-neutral-900" />
                        </td>
                        <td className="px-3 py-3 tabular-nums">{row.date}</td>
                        <td className="px-3 py-3">{row.type}</td>
                        <td className="px-3 py-3 tabular-nums">{row.no}</td>
                        <td className="px-3 py-3">{row.customer}</td>
                        <td className="px-3 py-3 text-neutral-500">{row.memo}</td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums">
                          {formatMoney(row.amount)}
                        </td>
                        <td className="px-3 py-3 text-neutral-700">{row.status}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => router.push(row.route)}
                            className="text-[12.5px] font-medium text-blue-700 hover:underline"
                          >
                            View/Edit
                          </button>
                          <span className="mx-1.5 text-neutral-300">|</span>
                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/record-payment?customerId=${customer.id}`)
                            }
                            className="text-[12.5px] font-medium text-blue-700 hover:underline"
                          >
                            Receive payment
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t border-neutral-200 bg-neutral-50 font-semibold">
                    <td colSpan={6} className="px-3 py-2.5 text-right">
                      Total
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatMoney(txnsTotal)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Activity Feed */}
        {activeTab === 'activity-feed' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-6 rounded-xl border border-neutral-200 bg-neutral-50/70 p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <h2 className="text-2xl font-normal text-neutral-950">
                  Keep track of every interaction
                </h2>
                <p className="mt-2 max-w-md text-[13px] text-neutral-600">
                  Strengthen your connection with {customer.displayName}. Add a note, task,
                  feedback survey, or contract — new activities will appear here from now on.
                </p>
              </div>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-neutral-200 bg-white text-neutral-500">
                <UserCheck className="h-8 w-8" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
                <div>
                  <FileText className="mb-2 h-5 w-5 text-neutral-700" />
                  <h3 className="text-[14px] font-semibold text-neutral-950">Create a note</h3>
                  <p className="mt-1 text-[12.5px] text-neutral-500">
                    Capture important details. Add your first note to keep customer info handy.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('notes')}
                  className="inline-flex h-9 w-fit items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Add note
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
                <div>
                  <ClipboardList className="mb-2 h-5 w-5 text-neutral-700" />
                  <h3 className="text-[14px] font-semibold text-neutral-950">Assign a task</h3>
                  <p className="mt-1 text-[12.5px] text-neutral-500">
                    Stay organized. Create a task to track your work and never miss a step.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openTaskDrawer}
                  className="inline-flex h-9 w-fit items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Add task
                </button>
              </div>
            </div>

            {(notesForCustomer.length > 0 || tasksForCustomer.length > 0) && (
              <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
                <h3 className="text-[13px] font-semibold text-neutral-950">Recent Activity</h3>
                <div className="space-y-2 text-[12.5px]">
                  {tasksForCustomer.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2"
                    >
                      <span>
                        <strong>Task:</strong> {t.name}
                      </span>
                      <span className="text-neutral-500 tabular-nums">Due {t.dueDate}</span>
                    </div>
                  ))}
                  {notesForCustomer.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center justify-between rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2"
                    >
                      <span>
                        <strong>Note:</strong> {n.title}
                      </span>
                      <span className="text-neutral-500 tabular-nums">
                        {n.createdAt.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Statements */}
        {activeTab === 'statements' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <select className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-[13px]">
                <option>Last 12 months</option>
                <option>This year</option>
              </select>
              <button
                type="button"
                onClick={() => router.push(`/create-statement?customerId=${customer.id}`)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create statement</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-200">
              <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-medium text-neutral-500 uppercase">
                    <th className="w-10 px-3 py-3">
                      <input type="checkbox" className="h-4 w-4 rounded accent-neutral-900" />
                    </th>
                    <th className="px-3 py-3">Date ▼</th>
                    <th className="px-3 py-3">No.</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3">Start Date</th>
                    <th className="px-3 py-3">End Date</th>
                    <th className="px-3 py-3">Statement Type</th>
                    <th className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {(() => {
                    const customerStatements = statements.filter(
                      (s) =>
                        s.customerId === customer.id ||
                        s.customerName.toLowerCase() === customer.displayName.toLowerCase()
                    );
                    if (customerStatements.length === 0) {
                      return (
                        <tr>
                          <td colSpan={8} className="px-4 py-10 text-center text-neutral-500">
                            You have not created any statements yet.
                          </td>
                        </tr>
                      );
                    }
                    return customerStatements.map((st, idx) => (
                      <tr key={st.id}>
                        <td className="px-3 py-3">
                          <input type="checkbox" className="h-4 w-4 rounded accent-neutral-900" />
                        </td>
                        <td className="px-3 py-3 tabular-nums">{st.statementDate}</td>
                        <td className="px-3 py-3 tabular-nums">ST-{101 + idx}</td>
                        <td className="px-3 py-3">{st.customerName}</td>
                        <td className="px-3 py-3 tabular-nums">{st.startDate}</td>
                        <td className="px-3 py-3 tabular-nums">{st.endDate}</td>
                        <td className="px-3 py-3">{st.statementType}</td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="text-[12.5px] font-medium text-blue-700 hover:underline"
                          >
                            Print
                          </button>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: Recurring Transactions */}
        {activeTab === 'recurring' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={recurringSearch}
                  onChange={(e) => setRecurringSearch(e.target.value)}
                  placeholder="Search by template name"
                  className="h-9 w-full rounded-lg border border-neutral-200 pl-8 pr-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setNewTemplateOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New template</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-200">
              <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-medium text-neutral-500 uppercase">
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Type</th>
                    <th className="px-3 py-3">Interval</th>
                    <th className="px-3 py-3">Next Date</th>
                    <th className="px-3 py-3 text-right">Amount</th>
                    <th className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {(() => {
                    const savedForCustomer = recurringTemplates
                      .filter(
                        (t) =>
                          t.customerId === customer.id ||
                          t.customerName.toLowerCase() === customer.displayName.toLowerCase()
                      )
                      .map((t) => ({
                        id: t.id,
                        name: t.templateName,
                        type:
                          t.kind === 'payment'
                            ? `Payment (${t.type})`
                            : `Sales Receipt (${t.type})`,
                        interval: t.interval,
                        nextDate: t.startDate || '2026-12-13',
                        amount: t.total,
                        route:
                          t.kind === 'payment'
                            ? `/recurring-payment?customerId=${customer.id}`
                            : '/recurring-sales-receipt',
                      }));
                    const combinedRecurring = [
                      ...savedForCustomer,
                      ...recurringList.map((r) => ({ ...r, route: '/create-invoice' })),
                    ].filter((r) =>
                      r.name.toLowerCase().includes(recurringSearch.toLowerCase())
                    );

                    if (combinedRecurring.length === 0) {
                      return (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                            No matching recurring transactions found.
                          </td>
                        </tr>
                      );
                    }
                    return combinedRecurring.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-3 font-medium">{r.name}</td>
                        <td className="px-3 py-3">{r.type}</td>
                        <td className="px-3 py-3">{r.interval}</td>
                        <td className="px-3 py-3 tabular-nums">{r.nextDate}</td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatMoney(r.amount)}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => router.push(r.route)}
                            className="text-[12.5px] font-medium text-blue-700 hover:underline"
                          >
                            Use
                          </button>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: Customer Details */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-neutral-950">Contact info</h3>
                <button
                  type="button"
                  onClick={() => openEditDrawer('contact')}
                  className="text-[12px] font-medium text-blue-700 hover:underline"
                >
                  Edit
                </button>
              </div>
              <div className="divide-y divide-neutral-100 text-[13px]">
                {[
                  ['Customer', customer.displayName],
                  ['Email', customer.email || '-'],
                  ['Cc', customer.cc || '-'],
                  ['Bcc', customer.bcc || '-'],
                  ['Phone', customer.phone || '-'],
                  ['Mobile', customer.mobile || '-'],
                  ['Fax', customer.fax || '-'],
                  ['Other', customer.other || '-'],
                  ['Website', customer.website || '-'],
                  ['Notes', customer.notes || '-'],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between py-2">
                    <span className="text-neutral-500">{label}</span>
                    <span className="font-medium text-neutral-900">{val}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4">
                <h4 className="mb-2 text-[14px] font-semibold text-neutral-950">Attachments</h4>
                <div className="flex items-center justify-between border-b border-neutral-100 py-2 text-[13px]">
                  <span className="text-neutral-500">
                    {customer.attachments.length === 0
                      ? 'None'
                      : `${customer.attachments.length} file(s)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowExistingAtt((s) => !s)}
                    className="text-[12.5px] font-medium text-blue-700 hover:underline"
                  >
                    {showExistingAtt ? 'Hide attachments' : 'Show existing attachments'}
                  </button>
                </div>
                {showExistingAtt && (
                  <div className="mt-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
                    {customer.attachments.length === 0
                      ? 'No attachments uploaded yet. Use Edit -> Notes & attachments to upload.'
                      : customer.attachments.map((a) => <div key={a.id}>{a.name}</div>)}
                  </div>
                )}
              </div>

              <div className="pt-3">
                <h4 className="mb-2 text-[14px] font-semibold text-neutral-950">
                  Marketing permissions
                </h4>
                <div className="flex justify-between border-b border-neutral-100 py-2 text-[13px]">
                  <span className="text-neutral-500">Email marketing</span>
                  <span className="font-medium text-neutral-900">
                    {customer.marketingOptIn ? 'Opted in' : 'Not opted in'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-neutral-950">Additional info</h3>
                <button
                  type="button"
                  onClick={() => openEditDrawer('additional')}
                  className="text-[12px] font-medium text-blue-700 hover:underline"
                >
                  Edit
                </button>
              </div>
              <div className="divide-y divide-neutral-100 text-[13px]">
                <div className="flex justify-between py-2">
                  <span className="text-neutral-500">Billing address</span>
                  <span className="text-right font-medium text-neutral-900">
                    {billingFormatted || '-'}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-neutral-500">Shipping address</span>
                  <button
                    type="button"
                    onClick={() => setShowAllAddresses((s) => !s)}
                    className="text-[12.5px] font-medium text-blue-700 hover:underline"
                  >
                    {showAllAddresses ? 'Hide addresses' : 'See all addresses'}
                  </button>
                </div>
                {showAllAddresses && (
                  <div className="py-2 text-xs text-neutral-600">
                    Default shipping: {shippingFormatted || 'Same as billing address'}
                  </div>
                )}
                <div className="flex justify-between py-2">
                  <span className="text-neutral-500">Terms</span>
                  <span className="font-medium text-neutral-900">{customer.terms || '-'}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-neutral-500">Payment method</span>
                  <span className="font-medium text-neutral-900">
                    {customer.paymentMethod || '-'}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-neutral-500">Preferred delivery method</span>
                  <span className="font-medium text-neutral-900">
                    {customer.deliveryMethod || 'None'}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-neutral-500">Customer language</span>
                  <span className="font-medium text-neutral-900">
                    {customer.language || 'English'}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-neutral-500">Tax exemption details</span>
                  <span className="font-medium text-neutral-900">
                    {customer.taxExemption || '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: Late Fees */}
        {activeTab === 'late-fees' && (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-10 text-center">
            <p className="text-[13px] text-neutral-600">No late fees to display.</p>
          </div>
        )}

        {/* TAB 7: Notes */}
        {activeTab === 'notes' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNotePinned((p) => !p)}
                  aria-label="Pin note"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-neutral-100 ${
                    notePinned ? 'text-amber-500' : 'text-neutral-500'
                  }`}
                >
                  <Star className={`h-4 w-4 ${notePinned ? 'fill-amber-400' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNoteTitle('');
                    setNoteBody('');
                  }}
                  aria-label="Clear note draft"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              </div>
              <span className="text-[12px] text-neutral-500">
                {notesForCustomer.length} saved note(s)
              </span>
            </div>

            <form
              onSubmit={handlePostNote}
              className="overflow-hidden rounded-xl border border-neutral-200 bg-white"
            >
              <div className="flex items-center gap-3 border-b border-neutral-200 bg-neutral-50/70 px-3 py-2 text-neutral-600">
                <button
                  type="button"
                  onClick={() => setNoteBody((b) => `${b}**bold** `)}
                  aria-label="Bold"
                  className="rounded p-1 hover:bg-neutral-200/70"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setNoteBody((b) => `${b}_italic_ `)}
                  aria-label="Italic"
                  className="rounded p-1 hover:bg-neutral-200/70"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setNoteBody((b) => `${b}<u>underline</u> `)}
                  aria-label="Underline"
                  className="rounded p-1 hover:bg-neutral-200/70"
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setNoteBody((b) => `${b}\n- `)}
                  aria-label="Bullet list"
                  className="rounded p-1 hover:bg-neutral-200/70"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Add title..."
                className="w-full border-b border-neutral-200 px-4 py-3 text-[15px] font-medium text-neutral-950 focus:outline-none"
              />
              <textarea
                rows={5}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Add note..."
                className="w-full resize-y p-4 text-[13px] text-neutral-900 focus:outline-none"
              />
              <div className="flex justify-end border-t border-neutral-100 bg-neutral-50/50 px-4 py-2.5">
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-neutral-800"
                >
                  Post
                </button>
              </div>
            </form>

            {notesForCustomer.length > 0 && (
              <div className="space-y-2.5">
                {notesForCustomer.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-neutral-200 bg-white p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13.5px] font-semibold text-neutral-950">{n.title}</h4>
                      <span className="text-[11px] text-neutral-500 tabular-nums">
                        {n.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-[13px] text-neutral-700">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 8: Tasks */}
        {activeTab === 'tasks' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[12.5px] text-neutral-700">
                  <Filter className="h-3.5 w-3.5 text-neutral-500" />
                  <select
                    value={taskPriorityFilter}
                    onChange={(e) => setTaskPriorityFilter(e.target.value)}
                    className="bg-transparent text-[12.5px] focus:outline-none"
                  >
                    <option value="All">All priorities</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={openTaskDrawer}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add task</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-200">
              <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[12px] font-medium text-neutral-500">
                    <th className="px-3 py-3">Task ⇅</th>
                    <th className="px-3 py-3">Priority ⇅</th>
                    <th className="px-3 py-3">Assigned To</th>
                    <th className="px-3 py-3">Due Date ↑</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {tasksForCustomer.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center">
                        <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-600" />
                        <div className="text-[14px] font-semibold text-neutral-900">
                          You&apos;re caught up!
                        </div>
                        <p className="mt-1 text-[12.5px] text-neutral-500">
                          You don&apos;t have any tasks to do. Check back soon to stay on top of
                          things.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    tasksForCustomer.map((t) => (
                      <tr key={t.id} className="hover:bg-neutral-50/60">
                        <td className="px-3 py-3">
                          <label className="flex cursor-pointer items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={t.completed}
                              onChange={() => toggleCustomerTask(t.id)}
                              className="h-4 w-4 rounded accent-emerald-800"
                            />
                            <span
                              className={
                                t.completed ? 'line-through text-neutral-400' : 'font-medium'
                              }
                            >
                              {t.name}
                            </span>
                          </label>
                        </td>
                        <td className="px-3 py-3 text-neutral-700">
                          {t.priority !== '-' ? t.priority : ''}
                        </td>
                        <td className="px-3 py-3 text-neutral-600">{t.assignedTo}</td>
                        <td className="px-3 py-3 tabular-nums text-neutral-700">{t.dueDate}</td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteCustomerTask(t.id)}
                            aria-label={`Delete ${t.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Task Slide-Over Drawer */}
      <AnimatePresence>
        {taskDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTaskDrawerOpen(false)}
              className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Add task drawer"
              className="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <h2 className="text-[16px] font-semibold text-neutral-950">Add task</h2>
                <button
                  type="button"
                  onClick={() => setTaskDrawerOpen(false)}
                  className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveTask} className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-[13px]">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-700">
                      Task name
                    </label>
                    <input
                      type="text"
                      required
                      value={taskName}
                      onChange={(e) => setTaskName(e.target.value)}
                      placeholder="e.g. Send Q4 renewal proposal"
                      className="h-9 w-full rounded-lg border border-neutral-200 px-3 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-700">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                      className="w-full rounded-lg border border-neutral-200 p-2.5 focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-700">
                      Assign to
                    </label>
                    <select
                      value={taskAssign}
                      onChange={(e) => setTaskAssign(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 focus:border-neutral-900 focus:outline-none"
                    >
                      <option value="Workspace Admin">Workspace Admin</option>
                      <option value="Accounts Receivable">Accounts Receivable</option>
                      <option value="Account Executive">Account Executive</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-neutral-700">
                        Due date
                      </label>
                      <input
                        type="date"
                        value={taskDate}
                        onChange={(e) => setTaskDate(e.target.value)}
                        className="h-9 w-full rounded-lg border border-neutral-200 px-3 tabular-nums focus:border-neutral-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-neutral-700">
                        Priority
                      </label>
                      <select
                        value={taskPriority}
                        onChange={(e) =>
                          setTaskPriority(
                            e.target.value as '-' | 'High' | 'Medium' | 'Low'
                          )
                        }
                        className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 focus:border-neutral-900 focus:outline-none"
                      >
                        <option value="-">-</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                  </div>

                  <hr className="border-neutral-200" />

                  <div>
                    <div className="mb-1 font-semibold text-neutral-900">Linked records (1)</div>
                    <div className="text-xs text-blue-700">Customer</div>
                    <div className="text-xs text-neutral-500">
                      Customer: {customer.displayName}
                    </div>
                  </div>

                  <hr className="border-neutral-200" />

                  <div className="space-y-2.5">
                    <div className="font-semibold text-neutral-900">
                      Attachments ({taskAttachments.length})
                    </div>
                    <input
                      ref={taskFileInputRef}
                      type="file"
                      multiple
                      onChange={handleTaskFileUpload}
                      className="hidden"
                    />
                    <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center">
                      <FolderOpen className="mx-auto mb-2 h-6 w-6 text-neutral-400" />
                      <div className="font-medium text-neutral-800">
                        {taskAttachments.length === 0
                          ? 'Nothing to see here yet'
                          : `${taskAttachments.length} document(s) attached`}
                      </div>
                      <div className="text-xs text-neutral-500">
                        Upload a document to get started
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => taskFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      <span>Add a document</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-neutral-200 px-6 py-4">
                  <button
                    type="button"
                    onClick={() => setTaskDrawerOpen(false)}
                    className="rounded-lg border border-neutral-200 px-4 py-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-800 px-5 py-2 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save
                  </button>
                </div>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Edit / New Customer Drawer */}
      <CustomerDrawer
        open={customerDrawerOpen}
        initialCustomer={editingTarget}
        initialSection={drawerSection}
        onClose={() => setCustomerDrawerOpen(false)}
        onSave={(payload) => {
          const saved = saveCustomer(payload);
          if (!editingTarget) {
            router.push(`/customers/${saved.id}`);
          }
          return saved;
        }}
      />

      {/* Receive Payment Modal */}
      <AnimatePresence>
        {receivePaymentOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReceivePaymentOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Receive payment — {customer.displayName}
                </h3>
                <button
                  type="button"
                  onClick={() => setReceivePaymentOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Math.max(0, parseFloat(paymentAmt) || 0);
                  submitQuickEntry({
                    actionId: 'record-payment',
                    title: `Payment from ${customer.displayName}`,
                    amount: amt,
                    category: 'Bank deposit',
                  });
                  saveCustomer({
                    ...customer,
                    openBalance: Math.max(0, customer.openBalance - amt),
                  });
                  setReceivePaymentOpen(false);
                }}
                className="space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    Payment amount (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={paymentAmt}
                    onChange={(e) => setPaymentAmt(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] tabular-nums"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReceivePaymentOpen(false)}
                    className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-[12.5px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-800 px-4 py-1.5 text-[12.5px] font-medium text-white"
                  >
                    Record payment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Recurring Template Modal */}
      <AnimatePresence>
        {newTemplateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNewTemplateOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  New recurring template
                </h3>
                <button
                  type="button"
                  onClick={() => setNewTemplateOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setRecurringList((prev) => [
                    {
                      id: `tpl-${Date.now()}`,
                      name: tplName.trim() || `${customer.displayName} Retainer`,
                      type: 'Scheduled Invoice',
                      interval: tplInterval,
                      nextDate: '2027-01-01',
                      amount: parseFloat(tplAmount) || 0,
                    },
                    ...prev,
                  ]);
                  setTplName('');
                  setNewTemplateOpen(false);
                  showToast('Recurring template created');
                }}
                className="space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    Template name
                  </label>
                  <input
                    type="text"
                    required
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="Monthly Retainer"
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-700">
                      Interval
                    </label>
                    <select
                      value={tplInterval}
                      onChange={(e) => setTplInterval(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px]"
                    >
                      <option value="Monthly">Monthly</option>
                      <option value="Quarterly">Quarterly</option>
                      <option value="Annually">Annually</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-700">
                      Amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={tplAmount}
                      onChange={(e) => setTplAmount(e.target.value)}
                      className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setNewTemplateOpen(false)}
                    className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-[12.5px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-800 px-4 py-1.5 text-[12.5px] font-medium text-white"
                  >
                    Save template
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Feedback Modal */}
      <AnimatePresence>
        {feedbackOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFeedbackOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">Give feedback</h3>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedbackText('');
                  setFeedbackOpen(false);
                  showToast('Feedback submitted');
                }}
                className="space-y-3"
              >
                <textarea
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share suggestions for the Customer Profile..."
                  className="h-24 w-full resize-none rounded-lg border border-neutral-200 p-3 text-[13px]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackOpen(false)}
                    className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-[12.5px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                  >
                    Submit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
