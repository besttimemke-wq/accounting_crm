'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  Download,
  Filter,
  Landmark,
  Paperclip,
  Plus,
  Printer,
  Search,
  Star,
  X,
} from 'lucide-react';
import {
  useWorkspace,
  type VendorRecord,
} from '@/components/WorkspaceContext';
import VendorDrawer, { type VendorDrawerTab } from '@/components/VendorDrawer';

function formatMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function VendorProfileView({ vendorId }: { vendorId: string }) {
  const router = useRouter();
  const {
    vendors,
    bills,
    billPayments,
    recordedExpenses,
    checks,
    vendorCredits,
    vendorNotes,
    saveVendor,
    addVendorNote,
    showToast,
  } = useWorkspace();

  const attachmentInputRef = useRef<HTMLInputElement>(null);

  const vendor: VendorRecord | undefined = useMemo(
    () => vendors.find((v) => v.id === vendorId) || vendors[0],
    [vendors, vendorId]
  );

  // Left sidebar state
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [sidebarSortAsc, setSidebarSortAsc] = useState(true);

  // Profile Tabs & Filters
  const [activeTab, setActiveTab] = useState<'transactions' | 'details' | 'notes'>(
    'transactions'
  );
  const [newTxMenuOpen, setNewTxMenuOpen] = useState(false);
  const [txTypeFilter, setTxTypeFilter] = useState('All');
  const [txSearch, setTxSearch] = useState('');
  const [txDateChip, setTxDateChip] = useState(true);

  // Notes composer
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [notesSortDesc, setNotesSortDesc] = useState(true);

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<VendorDrawerTab>('contact');

  const sidebarVendors = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    const list = vendors.filter((v) => {
      if (v.status !== 'Active') return false;
      if (q && !v.displayName.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const cmp = a.displayName.localeCompare(b.displayName);
      return sidebarSortAsc ? cmp : -cmp;
    });
  }, [vendors, sidebarSearch, sidebarSortAsc]);

  // Unified transaction feed for this vendor
  const vendorTransactions = useMemo(() => {
    if (!vendor) return [];
    const vName = (vendor.displayName || vendor.companyName).toLowerCase();

    const rows: {
      id: string;
      date: string;
      type: 'Bill' | 'Bill Payment' | 'Expense' | 'Check' | 'Vendor Credit';
      no: string;
      memo: string;
      amount: number;
      status: string;
      href: string;
    }[] = [];

    bills
      .filter((b) => b.vendor.toLowerCase() === vName)
      .forEach((b) => {
        rows.push({
          id: b.id,
          date: b.billDate,
          type: 'Bill',
          no: b.billNo,
          memo: b.memo || b.category,
          amount: b.amount,
          status:
            b.status === 'paid'
              ? 'Paid'
              : b.status === 'for-review'
                ? 'For review'
                : 'Open',
          href: '/bills',
        });
      });

    billPayments
      .filter((p) => p.payee.toLowerCase() === vName)
      .forEach((p) => {
        rows.push({
          id: p.id,
          date: p.paymentDate,
          type: 'Bill Payment',
          no: p.refNo,
          memo: p.memo || p.paymentAccount,
          amount: p.amount,
          status: p.status,
          href: '/pay-bills',
        });
      });

    recordedExpenses
      .filter((e) => e.payee.toLowerCase() === vName)
      .forEach((e) => {
        rows.push({
          id: e.id,
          date: e.paymentDate,
          type: 'Expense',
          no: e.refNo || 'EXP',
          memo: e.memo || e.primaryCategory,
          amount: e.total,
          status: 'Paid',
          href: '/record-expense',
        });
      });

    checks
      .filter((c) => c.payee.toLowerCase() === vName)
      .forEach((c) => {
        rows.push({
          id: c.id,
          date: c.paymentDate,
          type: 'Check',
          no: c.checkNo,
          memo: c.memo || c.bankAccount,
          amount: c.amount,
          status: c.status,
          href: '/create-check',
        });
      });

    vendorCredits
      .filter((vc) => vc.vendor.toLowerCase() === vName)
      .forEach((vc) => {
        rows.push({
          id: vc.id,
          date: vc.paymentDate,
          type: 'Vendor Credit',
          no: vc.refNo || 'VC',
          memo: vc.memo || 'Vendor Credit',
          amount: -vc.amount,
          status: 'Applied',
          href: '/vendor-credit',
        });
      });

    return rows.filter((r) => {
      if (txTypeFilter !== 'All' && r.type !== txTypeFilter) return false;
      if (txSearch.trim()) {
        const hay = `${r.type} ${r.no} ${r.memo} ${r.status}`.toLowerCase();
        if (!hay.includes(txSearch.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [
    vendor,
    bills,
    billPayments,
    recordedExpenses,
    checks,
    vendorCredits,
    txTypeFilter,
    txSearch,
  ]);

  const openBalance = useMemo(() => {
    if (!vendor) return 0;
    const vName = (vendor.displayName || vendor.companyName).toLowerCase();
    const unpaidSum = bills
      .filter((b) => b.vendor.toLowerCase() === vName && b.status === 'unpaid')
      .reduce((s, b) => s + b.openBalance, 0);
    const creditSum = vendorCredits
      .filter((c) => c.vendor.toLowerCase() === vName)
      .reduce((s, c) => s + c.amount, 0);
    return Math.max(0, vendor.openingBalance + unpaidSum - creditSum);
  }, [vendor, bills, vendorCredits]);

  const notesForVendor = useMemo(() => {
    if (!vendor) return [];
    const list = vendorNotes.filter((n) => n.vendorId === vendor.id);
    return [...list].sort((a, b) =>
      notesSortDesc
        ? b.createdAt.localeCompare(a.createdAt)
        : a.createdAt.localeCompare(b.createdAt)
    );
  }, [vendor, vendorNotes, notesSortDesc]);

  if (!vendor) {
    return (
      <div className="bg-white p-8 text-center text-[14px] text-neutral-600">
        Vendor not found.{' '}
        <button
          type="button"
          onClick={() => router.push('/vendors')}
          className="font-medium text-[#0056b3] hover:underline"
        >
          Back to Vendors
        </button>
      </div>
    );
  }

  const fullAddress = [
    vendor.street1,
    vendor.street2,
    [vendor.city, vendor.state, vendor.zip].filter(Boolean).join(', '),
    vendor.country,
  ]
    .filter(Boolean)
    .join('\n');

  const handleUploadAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const added = Array.from(fileList).map((f, idx) => ({
      id: `vpatt-${Date.now()}-${idx}`,
      name: f.name,
      sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    saveVendor({
      ...vendor,
      attachments: [...vendor.attachments, ...added],
    });
    e.target.value = '';
  };

  const handleExportTransactionsCsv = () => {
    const headers = ['Date', 'Type', 'No.', 'Memo', 'Amount', 'Status'];
    const rows = vendorTransactions.map((t) =>
      [
        t.date,
        t.type,
        t.no,
        `"${t.memo.replace(/"/g, '""')}"`,
        t.amount.toFixed(2),
        t.status,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${vendor.displayName.toLowerCase().replace(/\s+/g, '-')}-transactions.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported vendor transactions CSV');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    addVendorNote({
      vendorId: vendor.id,
      title: noteTitle.trim() || 'Vendor note',
      body: noteBody.trim(),
      pinned: false,
    });
    setNoteTitle('');
    setNoteBody('');
    setNoteComposerOpen(false);
  };

  const hasAch = Boolean(vendor.bankAccountNo && vendor.routingNo);

  return (
    <div className="flex min-h-full bg-white text-neutral-900">
      {/* Left Vendor Switcher Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-neutral-200 bg-white lg:flex">
        <div className="flex items-center gap-2 border-b border-neutral-200 p-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Search"
              className="h-8 w-full rounded border border-neutral-300 bg-white pl-8 pr-2 text-[12.5px] focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setDrawerTab('contact');
              setDrawerOpen(true);
            }}
            title="New vendor"
            aria-label="New vendor"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSidebarSortAsc((s) => !s)}
          className="flex items-center justify-between border-b border-neutral-200 px-3.5 py-2 text-[11.5px] font-semibold uppercase tracking-wide text-neutral-500 hover:bg-neutral-50"
        >
          <span>Vendors</span>
          <span>{sidebarSortAsc ? 'A–Z' : 'Z–A'}</span>
        </button>

        <div className="flex-1 overflow-y-auto divide-y divide-neutral-100">
          {sidebarVendors.map((sv) => {
            const active = sv.id === vendor.id;
            return (
              <button
                key={sv.id}
                type="button"
                onClick={() => router.push(`/vendors/${sv.id}`)}
                className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[13px] transition-colors ${
                  active
                    ? 'border-l-2 border-emerald-700 bg-emerald-50/40 font-semibold text-neutral-950'
                    : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span className="truncate">{sv.displayName}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Profile Canvas */}
      <div className="flex-1 space-y-5 bg-white px-4 py-6 sm:px-8">
        {/* Top Breadcrumb & Action Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[12px] text-neutral-500">
              <button
                type="button"
                onClick={() => router.push('/vendors')}
                className="text-[#0056b3] hover:underline"
              >
                Vendors
              </button>
              <span>/</span>
              <span className="font-medium text-neutral-800">{vendor.displayName}</span>
            </div>
            <h1 className="text-[24px] font-semibold tracking-tight text-neutral-950">
              {vendor.displayName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setDrawerTab('contact');
                setDrawerOpen(true);
              }}
              className="h-9 rounded border border-neutral-300 bg-white px-4 text-[13px] font-semibold text-neutral-900 hover:bg-neutral-50"
            >
              Edit
            </button>

            <div className="relative inline-flex rounded bg-emerald-700 text-white">
              <button
                type="button"
                onClick={() => router.push('/create-bill')}
                className="h-9 rounded-l px-4 text-[13px] font-semibold hover:bg-emerald-800"
              >
                New transaction
              </button>
              <button
                type="button"
                onClick={() => setNewTxMenuOpen((o) => !o)}
                aria-label="Choose transaction type"
                className="flex h-9 items-center justify-center rounded-r border-l border-emerald-600 px-2.5 hover:bg-emerald-800"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {newTxMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setNewTxMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-1.5 text-neutral-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxMenuOpen(false);
                        router.push('/create-bill');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Bill
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxMenuOpen(false);
                        router.push('/record-expense');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Expense
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxMenuOpen(false);
                        router.push('/create-check');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Check
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxMenuOpen(false);
                        router.push('/vendor-credit');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Vendor credit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewTxMenuOpen(false);
                        router.push('/pay-bills');
                      }}
                      className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                    >
                      Pay bills
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Summary Split Card */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-neutral-200 bg-white p-5 sm:grid-cols-2 lg:col-span-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Company
              </div>
              <div className="mt-1 text-[13.5px] font-medium text-neutral-900">
                {vendor.companyName || vendor.displayName}
              </div>
              {vendor.email && (
                <div className="mt-1 text-[12.5px] text-neutral-600">{vendor.email}</div>
              )}
              {vendor.phone && (
                <div className="text-[12.5px] text-neutral-600">{vendor.phone}</div>
              )}
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Billing address
              </div>
              <pre className="mt-1 whitespace-pre-wrap font-sans text-[13px] text-neutral-800">
                {fullAddress || '—'}
              </pre>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Bill Pay ACH info
              </div>
              {hasAch ? (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab('ach');
                    setDrawerOpen(true);
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-emerald-700 hover:underline"
                >
                  <Landmark className="h-3.5 w-3.5" />
                  <span>ACH ••{vendor.bankAccountNo.slice(-4)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab('ach');
                    setDrawerOpen(true);
                  }}
                  className="mt-1 text-[13px] font-medium text-[#0056b3] hover:underline"
                >
                  + Add ACH info
                </button>
              )}
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Notes
              </div>
              {vendor.notes ? (
                <div className="mt-1 text-[13px] text-neutral-800">{vendor.notes}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('notes');
                    setNoteComposerOpen(true);
                  }}
                  className="mt-1 text-[13px] font-medium text-[#0056b3] hover:underline"
                >
                  + Add notes
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-neutral-200 bg-white p-5">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Open balance
              </div>
              <div className="mt-1 border-l-4 border-sky-600 pl-3 text-[24px] font-semibold text-neutral-950 tabular-nums">
                {formatMoney(openBalance)}
              </div>
            </div>
            <div className="mt-4 border-t border-neutral-100 pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Overdue payment
              </div>
              <div className="mt-1 border-l-4 border-amber-500 pl-3 text-[18px] font-semibold text-neutral-900 tabular-nums">
                {formatMoney(vendor.overdueBalance)}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Sub-Tabs */}
        <div className="border-b border-neutral-200 bg-white">
          <div className="flex gap-6">
            {(
              [
                { id: 'transactions', label: 'Transaction List' },
                { id: 'details', label: 'Vendor Details' },
                { id: 'notes', label: `Notes (${notesForVendor.length})` },
              ] as { id: typeof activeTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`border-b-2 pb-3 text-[13.5px] font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'border-emerald-700 font-semibold text-emerald-800'
                    : 'border-transparent text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: TRANSACTION LIST */}
        {activeTab === 'transactions' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={txTypeFilter}
                  onChange={(e) => setTxTypeFilter(e.target.value)}
                  className="h-8 rounded border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-800 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="All">All transactions</option>
                  <option value="Bill">Bill</option>
                  <option value="Bill Payment">Bill Payment</option>
                  <option value="Expense">Expense</option>
                  <option value="Check">Check</option>
                  <option value="Vendor Credit">Vendor Credit</option>
                </select>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    placeholder="Filter transactions..."
                    className="h-8 rounded border border-neutral-300 bg-white pl-8 pr-2.5 text-[12.5px] focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                {txDateChip && (
                  <span className="inline-flex items-center gap-1.5 rounded border border-neutral-300 bg-white px-2.5 py-1 text-[12px] text-neutral-700">
                    <Filter className="h-3 w-3 text-neutral-500" />
                    <span>Last 12 months</span>
                    <button
                      type="button"
                      onClick={() => setTxDateChip(false)}
                      className="text-neutral-400 hover:text-neutral-800"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportTransactionsCsv}
                  title="Export CSV"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                >
                  <Printer className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-white text-[12px] font-semibold text-neutral-700">
                  <tr>
                    <th className="px-4 py-3">DATE</th>
                    <th className="px-4 py-3">TYPE</th>
                    <th className="px-4 py-3">NO.</th>
                    <th className="px-4 py-3">MEMO</th>
                    <th className="px-4 py-3 text-right">AMOUNT</th>
                    <th className="px-4 py-3">STATUS</th>
                    <th className="px-4 py-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {vendorTransactions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-[13.5px] text-neutral-500"
                      >
                        No transactions recorded for {vendor.displayName} yet.
                      </td>
                    </tr>
                  ) : (
                    vendorTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3 tabular-nums text-neutral-800">{tx.date}</td>
                        <td className="px-4 py-3 font-medium text-neutral-900">{tx.type}</td>
                        <td className="px-4 py-3 tabular-nums text-neutral-700">{tx.no}</td>
                        <td className="px-4 py-3 text-neutral-600">{tx.memo || '—'}</td>
                        <td className="px-4 py-3 text-right font-medium text-neutral-900 tabular-nums">
                          {formatMoney(tx.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[12.5px] font-medium text-neutral-800">
                            {tx.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => router.push(tx.href)}
                            className="text-[12.5px] font-medium text-[#0056b3] hover:underline"
                          >
                            View / Edit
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

        {/* TAB 2: VENDOR DETAILS */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">Contact Info</h3>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab('contact');
                    setDrawerOpen(true);
                  }}
                  className="text-[12.5px] font-medium text-[#0056b3] hover:underline"
                >
                  Edit
                </button>
              </div>
              <dl className="grid grid-cols-2 gap-y-3 text-[13px]">
                <dt className="text-neutral-500">Vendor</dt>
                <dd className="font-medium text-neutral-900">{vendor.displayName}</dd>
                <dt className="text-neutral-500">Company</dt>
                <dd className="text-neutral-800">{vendor.companyName || '—'}</dd>
                <dt className="text-neutral-500">Email</dt>
                <dd className="text-neutral-800">{vendor.email || '—'}</dd>
                <dt className="text-neutral-500">Phone</dt>
                <dd className="text-neutral-800">{vendor.phone || '—'}</dd>
                <dt className="text-neutral-500">Website</dt>
                <dd className="text-neutral-800">{vendor.website || '—'}</dd>
                <dt className="text-neutral-500">Print on check as</dt>
                <dd className="text-neutral-800">{vendor.printOnCheckName || vendor.displayName}</dd>
              </dl>
            </div>

            <div className="space-y-6">
              <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                  <h3 className="text-[15px] font-semibold text-neutral-950">Additional Info</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('additional');
                      setDrawerOpen(true);
                    }}
                    className="text-[12.5px] font-medium text-[#0056b3] hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-y-3 text-[13px]">
                  <dt className="text-neutral-500">Terms</dt>
                  <dd className="text-neutral-900">{vendor.terms || '—'}</dd>
                  <dt className="text-neutral-500">Default expense category</dt>
                  <dd className="text-neutral-900">
                    {vendor.defaultExpenseCategory || '—'}
                  </dd>
                  <dt className="text-neutral-500">Track 1099</dt>
                  <dd className="text-neutral-900">{vendor.track1099 ? 'Yes' : 'No'}</dd>
                  <dt className="text-neutral-500">Account no.</dt>
                  <dd className="text-neutral-900">{vendor.accountNo || '—'}</dd>
                </dl>
              </div>

              <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3">
                <h3 className="text-[15px] font-semibold text-neutral-950">Attachments</h3>
                <input
                  ref={attachmentInputRef}
                  type="file"
                  multiple
                  onChange={handleUploadAttachment}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => attachmentInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-5 text-[13px] font-medium text-neutral-700 hover:border-emerald-700"
                >
                  <Paperclip className="h-4 w-4 text-neutral-500" />
                  <span>Add attachment</span>
                </button>
                {vendor.attachments.length > 0 && (
                  <ul className="divide-y divide-neutral-100 text-[12.5px]">
                    {vendor.attachments.map((att) => (
                      <li key={att.id} className="flex items-center justify-between py-2">
                        <span className="font-medium text-neutral-800">{att.name}</span>
                        <span className="text-neutral-500">{att.sizeLabel}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: NOTES */}
        {activeTab === 'notes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNotesSortDesc((d) => !d)}
                  className="h-8 rounded border border-neutral-300 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Sort: {notesSortDesc ? 'Newest' : 'Oldest'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setNoteComposerOpen((o) => !o)}
                className="h-8 rounded bg-emerald-700 px-3.5 text-[12.5px] font-semibold text-white hover:bg-emerald-800"
              >
                + Add note
              </button>
            </div>

            {noteComposerOpen && (
              <form
                onSubmit={handleAddNote}
                className="rounded-lg border border-neutral-200 bg-white p-4 space-y-3"
              >
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title (optional)"
                  className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                />
                <textarea
                  required
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Write a note about this vendor..."
                  className="min-h-[90px] w-full rounded border border-neutral-300 bg-white p-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setNoteComposerOpen(false)}
                    className="rounded border border-neutral-300 bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-neutral-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-emerald-700 px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-emerald-800"
                  >
                    Save note
                  </button>
                </div>
              </form>
            )}

            {notesForVendor.length === 0 ? (
              <div className="rounded-lg border border-neutral-200 bg-white p-8 text-center text-[13.5px] text-neutral-500">
                No notes yet for {vendor.displayName}.
              </div>
            ) : (
              <div className="space-y-3">
                {notesForVendor.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-neutral-200 bg-white p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-neutral-900">
                        <Star className="h-3.5 w-3.5 text-amber-500" />
                        <span>{n.title}</span>
                      </div>
                      <span className="text-[11.5px] text-neutral-400">
                        {n.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-[13px] text-neutral-700">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Vendor Slide-Over Drawer */}
      <VendorDrawer
        key={`${vendor.id}-${drawerTab}-${drawerOpen ? 'open' : 'closed'}`}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        vendor={vendor}
        initialTab={drawerTab}
      />
    </div>
  );
}
