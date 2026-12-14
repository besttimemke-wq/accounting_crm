'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BarChart2,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Layers,
  MoreVertical,
  Plus,
  Search,
  Star,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  useWorkspace,
  type ChartAccountRecord,
  type CustomReportRecord,
} from '@/components/WorkspaceContext';
import CompleteReportViewer from '@/components/CompleteReportViewer';
import {
  ALL_STANDARD_REPORTS,
  COA_REPORT_GROUP_ORDER,
  CORE_STANDARD_REPORTS,
  MANAGEMENT_REPORT_PACKAGES,
  PAYROLL_STANDARD_REPORTS,
  getCoaReportGroup,
  type StandardReportDef,
} from '@/lib/reports-data';

type MainTab = 'standard' | 'custom' | 'management';
type SidebarCategory =
  | 'standard'
  | 'custom'
  | 'management'
  | 'coa'
  | 'kpis'
  | 'dashboards'
  | 'spreadsheet-sync'
  | 'performance-center'
  | 'cash-flow-overview'
  | 'cash-flow-planner'
  | 'budgets'
  | 'forecasts';

function fmtMoney(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function ReportsWorkflow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reportParam = searchParams.get('report') || '';
  const customParam = searchParams.get('custom') || '';

  const {
    chartAccounts,
    metrics,
    invoices,
    bills,
    recordedExpenses,
    bankRegisterTxs,
    favoriteReportIds,
    customReports,
    toggleFavoriteReport,
    saveCustomReport,
    deleteCustomReport,
    showToast,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<MainTab>('standard');
  const [sidebarCategory, setSidebarCategory] = useState<SidebarCategory>('standard');
  const [planningExpanded, setPlanningExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Collapsible sections
  const [payrollExpanded, setPayrollExpanded] = useState(true);
  const [coaExpanded, setCoaExpanded] = useState(true);
  const [coaStatementFilter, setCoaStatementFilter] = useState<'ALL' | 'BAL' | 'P&L'>('ALL');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Create new report modal
  const [createDropdownOpen, setCreateDropdownOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newReportName, setNewReportName] = useState('');
  const [newBaseReportId, setNewBaseReportId] = useState('profit-loss-comparison');
  const [newReportRange, setNewReportRange] = useState<CustomReportRecord['dateRange']>('ytd');

  const activeChartAccounts = useMemo(
    () => chartAccounts.filter((a) => a.status === 'Active'),
    [chartAccounts]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCoreReports = useMemo(() => {
    if (!normalizedQuery) return CORE_STANDARD_REPORTS;
    return CORE_STANDARD_REPORTS.filter(
      (r) =>
        r.title.toLowerCase().includes(normalizedQuery) ||
        r.description.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredPayrollReports = useMemo(() => {
    if (!normalizedQuery) return PAYROLL_STANDARD_REPORTS;
    return PAYROLL_STANDARD_REPORTS.filter(
      (r) =>
        r.title.toLowerCase().includes(normalizedQuery) ||
        r.description.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredCoaAccounts = useMemo(() => {
    return activeChartAccounts.filter((acc) => {
      if (coaStatementFilter !== 'ALL' && acc.statementBadge !== coaStatementFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      const fullName = acc.parentName ? `${acc.parentName} : ${acc.name}` : acc.name;
      return (
        fullName.toLowerCase().includes(normalizedQuery) ||
        acc.accountType.toLowerCase().includes(normalizedQuery) ||
        acc.detailType.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [activeChartAccounts, coaStatementFilter, normalizedQuery]);

  const groupedCoaAccounts = useMemo(() => {
    const groups = new Map<string, ChartAccountRecord[]>();
    COA_REPORT_GROUP_ORDER.forEach((g) => groups.set(g, []));
    filteredCoaAccounts.forEach((acc) => {
      const grp = getCoaReportGroup(acc.accountType);
      const list = groups.get(grp) || [];
      list.push(acc);
      groups.set(grp, list);
    });
    return Array.from(groups.entries()).filter(([, items]) => items.length > 0);
  }, [filteredCoaAccounts]);

  const favoriteReportsList = useMemo(() => {
    const std = ALL_STANDARD_REPORTS.filter((r) => favoriteReportIds.includes(r.id));
    const coa = activeChartAccounts.filter((a) => favoriteReportIds.includes(a.id));
    return { std, coa };
  }, [favoriteReportIds, activeChartAccounts]);

  // Financial planning / KPI / Dashboards summary metrics
  const openReceivables = useMemo(
    () => invoices.reduce((s, inv) => s + inv.balanceDue, 0),
    [invoices]
  );
  const openPayables = useMemo(
    () => bills.filter((b) => b.status === 'unpaid').reduce((s, b) => s + b.openBalance, 0),
    [bills]
  );
  const totalBankBalances = useMemo(
    () =>
      activeChartAccounts
        .filter((a) => a.accountType === 'Bank')
        .reduce((s, a) => s + (a.workspaceBalance || 0), 0),
    [activeChartAccounts]
  );
  const totalRecordedSpend = useMemo(
    () => recordedExpenses.reduce((s, ex) => s + ex.total, 0) + metrics.expenses,
    [recordedExpenses, metrics.expenses]
  );

  if (reportParam) {
    const customMatch = customParam
      ? customReports.find((c) => c.id === customParam)
      : undefined;
    return (
      <CompleteReportViewer
        reportId={reportParam}
        customReportName={customMatch?.name}
        initialPeriod={customMatch?.dateRange || 'ytd'}
      />
    );
  }

  const handleOpenStandardReport = (reportId: string) => {
    router.push(`/reports?report=${encodeURIComponent(reportId)}`);
  };

  const handleOpenCoaReport = (acc: ChartAccountRecord) => {
    router.push(
      `/account-report?account=${encodeURIComponent(acc.name)}&id=${encodeURIComponent(acc.id)}`
    );
  };

  const handleSelectSidebar = (cat: SidebarCategory) => {
    setSidebarCategory(cat);
    if (cat === 'standard' || cat === 'coa') setActiveTab('standard');
    else if (cat === 'custom') setActiveTab('custom');
    else if (cat === 'management') setActiveTab('management');
  };

  const handleCreateCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBaseReportId.startsWith('coa:')) {
      const accId = newBaseReportId.replace('coa:', '');
      const acc = activeChartAccounts.find((a) => a.id === accId);
      setCreateModalOpen(false);
      if (acc) {
        handleOpenCoaReport(acc);
      }
      return;
    }
    const created = saveCustomReport({
      name: newReportName || 'Custom Financial Report',
      baseReportId: newBaseReportId,
      dateRange: newReportRange,
    });
    setCreateModalOpen(false);
    setNewReportName('');
    router.push(
      `/reports?report=${encodeURIComponent(created.baseReportId)}&custom=${encodeURIComponent(created.id)}`
    );
  };

  const renderStandardReportRow = (report: StandardReportDef) => {
    const isStarred = favoriteReportIds.includes(report.id);
    const menuOpen = openMenuId === report.id;

    return (
      <div
        key={report.id}
        onClick={() => handleOpenStandardReport(report.id)}
        className={`group relative flex items-center justify-between border-b border-neutral-100 py-2.5 px-2.5 text-[13px] transition-colors cursor-pointer ${
          report.highlighted
            ? 'rounded-lg border-b-0 bg-sky-50/70 hover:bg-sky-50 my-1'
            : 'hover:bg-neutral-50/90'
        }`}
      >
        <div className="min-w-0 pr-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-neutral-900 group-hover:text-emerald-800">
              {report.title}
            </span>
            {report.hasDocIcon && (
              <FileText className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
            )}
            {report.highlighted && (
              <BarChart2 className="h-3.5 w-3.5 shrink-0 text-sky-700" />
            )}
            {report.isNew && (
              <span className="rounded bg-pink-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                New
              </span>
            )}
          </div>
          {report.subText && (
            <div className="mt-0.5 text-[11.5px] text-neutral-600">{report.subText}</div>
          )}
        </div>

        <div
          className="flex shrink-0 items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => toggleFavoriteReport(report.id)}
            title={isStarred ? 'Remove favorite' : 'Add to favorites'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-amber-500"
          >
            <Star
              className={`h-3.5 w-3.5 ${
                isStarred ? 'fill-amber-400 text-amber-500' : ''
              }`}
            />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenuId(menuOpen ? null : report.id)}
              title="More options"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setOpenMenuId(null)}
                />
                <div className="absolute right-0 top-8 z-30 w-48 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      handleOpenStandardReport(report.id);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-neutral-800 hover:bg-neutral-50"
                  >
                    Open complete report
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      saveCustomReport({
                        name: `${report.title} — Saved`,
                        baseReportId: report.id,
                        group: report.section === 'payroll' ? 'Payroll' : 'Financial',
                      });
                    }}
                    className="block w-full px-3 py-1.5 text-left text-neutral-800 hover:bg-neutral-50"
                  >
                    Save to Custom reports
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      toggleFavoriteReport(report.id);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-neutral-800 hover:bg-neutral-50"
                  >
                    {isStarred ? 'Remove favorite' : 'Favorite report'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderCoaReportRow = (acc: ChartAccountRecord) => {
    const isStarred = favoriteReportIds.includes(acc.id);
    const displayLabel = acc.parentName ? `${acc.parentName} : ${acc.name}` : acc.name;
    const menuOpen = openMenuId === acc.id;

    return (
      <div
        key={acc.id}
        onClick={() => handleOpenCoaReport(acc)}
        className="group relative flex items-center justify-between border-b border-neutral-100 py-2.5 px-2.5 text-[13px] transition-colors cursor-pointer hover:bg-neutral-50/90"
      >
        <div className="min-w-0 pr-3">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium text-neutral-900 group-hover:text-emerald-800">
              {displayLabel}
            </span>
            <span className="shrink-0 rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600">
              {acc.statementBadge}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-neutral-500">
            <span className="truncate">{acc.accountType}</span>
            {acc.workspaceBalance !== null && (
              <span className="tabular-nums font-medium text-neutral-700">
                · {fmtMoney(acc.workspaceBalance)}
              </span>
            )}
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => toggleFavoriteReport(acc.id)}
            title={isStarred ? 'Remove favorite' : 'Add to favorites'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-amber-500"
          >
            <Star
              className={`h-3.5 w-3.5 ${
                isStarred ? 'fill-amber-400 text-amber-500' : ''
              }`}
            />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenuId(menuOpen ? null : acc.id)}
              title="More options"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setOpenMenuId(null)}
                />
                <div className="absolute right-0 top-8 z-30 w-52 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      handleOpenCoaReport(acc);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-neutral-800 hover:bg-neutral-50"
                  >
                    Open Account QuickReport
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      router.push('/chart-of-accounts');
                    }}
                    className="block w-full px-3 py-1.5 text-left text-neutral-800 hover:bg-neutral-50"
                  >
                    View in Chart of Accounts
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderMainRightContent = () => {
    // 1. Custom Reports Tab
    if (activeTab === 'custom' || sidebarCategory === 'custom') {
      const visibleCustom = customReports.filter(
        (c) =>
          !normalizedQuery || c.name.toLowerCase().includes(normalizedQuery)
      );
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-4">
            <div>
              <h2 className="text-[16px] font-semibold text-neutral-950">Custom reports</h2>
              <p className="text-[12.5px] text-neutral-500">
                Saved report views and date-window presets tailored for ManageKube LLC.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewReportName('');
                setCreateModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[13px] font-medium text-white hover:bg-emerald-900"
            >
              <Plus className="h-4 w-4" />
              <span>New custom report</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[11.5px] font-semibold uppercase tracking-wide text-neutral-600">
                <tr>
                  <th className="px-4 py-3">Report Name</th>
                  <th className="px-4 py-3">Base Template</th>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Date Range</th>
                  <th className="px-4 py-3">Created By</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {visibleCustom.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                      No custom reports match your search.
                    </td>
                  </tr>
                ) : (
                  visibleCustom.map((cr) => {
                    const base = ALL_STANDARD_REPORTS.find((r) => r.id === cr.baseReportId);
                    return (
                      <tr key={cr.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3 font-medium text-neutral-950">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/reports?report=${encodeURIComponent(cr.baseReportId)}&custom=${encodeURIComponent(cr.id)}`
                              )
                            }
                            className="text-left text-emerald-800 hover:underline"
                          >
                            {cr.name}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-neutral-700">
                          {base?.title || cr.baseReportId}
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{cr.group}</td>
                        <td className="px-4 py-3 text-neutral-600">{cr.dateRange}</td>
                        <td className="px-4 py-3 text-neutral-600">{cr.createdBy}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/reports?report=${encodeURIComponent(cr.baseReportId)}&custom=${encodeURIComponent(cr.id)}`
                                )
                              }
                              className="rounded-md border border-neutral-200 px-2.5 py-1 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                            >
                              Run
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCustomReport(cr.id)}
                              title="Delete custom report"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // 2. Management Reports Tab
    if (activeTab === 'management' || sidebarCategory === 'management') {
      return (
        <div className="space-y-4">
          <div className="rounded-xl border border-neutral-200 bg-white px-5 py-4">
            <h2 className="text-[16px] font-semibold text-neutral-950">Management reports</h2>
            <p className="text-[12.5px] text-neutral-500">
              Presentation-ready financial report packages for leadership, lenders, and stakeholders.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {MANAGEMENT_REPORT_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">
                      {pkg.audience}
                    </span>
                    <span className="text-[11.5px] text-neutral-500">{pkg.lastModified}</span>
                  </div>
                  <h3 className="text-[15px] font-semibold text-neutral-950">{pkg.title}</h3>
                  <p className="text-[12.5px] text-neutral-600">{pkg.description}</p>
                  <div className="pt-2 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                      Included Reports
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pkg.includedReportIds.map((rid) => {
                        const def = ALL_STANDARD_REPORTS.find((r) => r.id === rid);
                        return (
                          <button
                            key={rid}
                            type="button"
                            onClick={() => handleOpenStandardReport(rid)}
                            className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11.5px] font-medium text-sky-700 hover:bg-neutral-50"
                          >
                            {def?.title || rid}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleOpenStandardReport(pkg.includedReportIds[0])}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-800 hover:underline"
                  >
                    <span>Open package lead report</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast(`Prepared "${pkg.title}" export pack`)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 px-2.5 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 3. KPIs / Dashboards / Spreadsheet Sync / Performance Center / Financial Planning
    if (
      sidebarCategory === 'kpis' ||
      sidebarCategory === 'dashboards' ||
      sidebarCategory === 'spreadsheet-sync' ||
      sidebarCategory === 'performance-center' ||
      sidebarCategory === 'cash-flow-overview' ||
      sidebarCategory === 'cash-flow-planner' ||
      sidebarCategory === 'budgets' ||
      sidebarCategory === 'forecasts'
    ) {
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-4">
            <div>
              <h2 className="text-[16px] font-semibold text-neutral-950 capitalize">
                {sidebarCategory.replace(/-/g, ' ')}
              </h2>
              <p className="text-[12.5px] text-neutral-500">
                Live financial metrics and planning projections synchronized with your ManageKube ledger.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpenStandardReport('profit-loss-comparison')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-[13px] font-medium text-white hover:bg-emerald-900"
            >
              <span>Open P&amp;L Comparison</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-neutral-200 bg-white p-5">
              <div className="text-[12px] font-medium text-neutral-500">Bank &amp; Cash Position</div>
              <div className="mt-1.5 text-2xl font-semibold text-neutral-950 tabular-nums">
                {fmtMoney(totalBankBalances)}
              </div>
              <Link
                href="/bank-register"
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:underline"
              >
                <span>Open bank register</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-5">
              <div className="text-[12px] font-medium text-neutral-500">Open Accounts Receivable</div>
              <div className="mt-1.5 text-2xl font-semibold text-neutral-950 tabular-nums">
                {fmtMoney(openReceivables + metrics.notPaid)}
              </div>
              <Link
                href="/ar-register"
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:underline"
              >
                <span>View A/R register</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-5">
              <div className="text-[12px] font-medium text-neutral-500">Open Accounts Payable</div>
              <div className="mt-1.5 text-2xl font-semibold text-neutral-950 tabular-nums">
                {fmtMoney(openPayables)}
              </div>
              <Link
                href="/ap-register"
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:underline"
              >
                <span>View A/P register</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-5">
              <div className="text-[12px] font-medium text-neutral-500">Period Operating Spend</div>
              <div className="mt-1.5 text-2xl font-semibold text-neutral-950 tabular-nums">
                {fmtMoney(totalRecordedSpend)}
              </div>
              <button
                type="button"
                onClick={() => handleOpenStandardReport('statement-of-cash-flows')}
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:underline"
              >
                <span>Statement of Cash Flows</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-neutral-950">
                Quick-Launch Analytic &amp; Planning Reports
              </h3>
              <span className="text-[12px] text-neutral-500">
                {bankRegisterTxs.length} register postings · {activeChartAccounts.length} accounts
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { id: 'statement-of-cash-flows', label: 'Statement of Cash Flows' },
                { id: 'balance-sheet-comparison', label: 'Balance Sheet Comparison' },
                { id: 'trial-balance', label: 'Trial Balance' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenStandardReport(item.id)}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-4 py-3 text-left text-[13px] font-medium text-neutral-900 hover:border-emerald-700 hover:bg-neutral-50"
                >
                  <span>{item.label}</span>
                  <TrendingUp className="h-4 w-4 text-emerald-700" />
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 4. Standard Reports + Payroll + ALL 92 Chart of Accounts Reports
    const onlyCoa = sidebarCategory === 'coa';

    return (
      <div className="space-y-6">
        {/* Favorites Section (when not in Chart-of-Accounts-only view and no search) */}
        {!onlyCoa &&
          !normalizedQuery &&
          (favoriteReportsList.std.length > 0 || favoriteReportsList.coa.length > 0) && (
            <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50/70 px-5 py-3.5">
                <div className="flex items-center gap-2 text-[14.5px] font-semibold text-neutral-950">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  <span>Favorites</span>
                </div>
                <span className="text-[12px] text-neutral-500">
                  {favoriteReportsList.std.length + favoriteReportsList.coa.length} pinned
                </span>
              </div>
              <div className="grid grid-cols-1 gap-x-8 px-5 py-2 md:grid-cols-2">
                {favoriteReportsList.std.map(renderStandardReportRow)}
                {favoriteReportsList.coa.map(renderCoaReportRow)}
              </div>
            </section>
          )}

        {/* Core Standard Reports (15 reports from reports.html) */}
        {!onlyCoa && (filteredCoreReports.length > 0 || !normalizedQuery) && (
          <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50/70 px-5 py-3.5">
              <span className="text-[14.5px] font-semibold text-neutral-950">
                Business overview &amp; For my accountant
              </span>
              <span className="text-[12px] text-neutral-500">
                {filteredCoreReports.length} reports
              </span>
            </div>
            {filteredCoreReports.length === 0 ? (
              <div className="px-5 py-6 text-[13px] text-neutral-500">
                No matching core reports.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-8 px-5 py-2 md:grid-cols-2">
                {filteredCoreReports.map(renderStandardReportRow)}
              </div>
            )}
          </section>
        )}

        {/* Payroll Section (all 26 payroll reports from reports.html) */}
        {!onlyCoa && (filteredPayrollReports.length > 0 || !normalizedQuery) && (
          <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <button
              type="button"
              onClick={() => setPayrollExpanded((v) => !v)}
              className="flex w-full items-center justify-between border-b border-neutral-200 bg-neutral-50/70 px-5 py-3.5 text-left"
            >
              <div className="flex items-center gap-2 text-[14.5px] font-semibold text-neutral-950">
                {payrollExpanded ? (
                  <ChevronDown className="h-4 w-4 text-neutral-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-neutral-500" />
                )}
                <span>Payroll</span>
              </div>
              <span className="text-[12px] text-neutral-500">
                {filteredPayrollReports.length} reports
              </span>
            </button>
            {payrollExpanded && (
              <div className="grid grid-cols-1 gap-x-8 px-5 py-2 md:grid-cols-2">
                {filteredPayrollReports.map(renderStandardReportRow)}
              </div>
            )}
          </section>
        )}

        {/* Chart of Accounts Reports (ALL 92 active accounts -> QuickReport / Complete View) */}
        <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50/70 px-5 py-3.5">
            <button
              type="button"
              onClick={() => setCoaExpanded((v) => !v)}
              className="flex items-center gap-2 text-left text-[14.5px] font-semibold text-neutral-950"
            >
              {coaExpanded ? (
                <ChevronDown className="h-4 w-4 text-neutral-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-neutral-500" />
              )}
              <Layers className="h-4 w-4 text-emerald-700" />
              <span>Chart of Accounts QuickReports</span>
              <span className="rounded-full bg-neutral-200/80 px-2 py-0.5 text-[11px] font-semibold text-neutral-700 tabular-nums">
                {filteredCoaAccounts.length} / {activeChartAccounts.length}
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: `All (${activeChartAccounts.length})` },
                  {
                    id: 'BAL',
                    label: `Balance Sheet (${activeChartAccounts.filter((a) => a.statementBadge === 'BAL').length})`,
                  },
                  {
                    id: 'P&L',
                    label: `Profit & Loss (${activeChartAccounts.filter((a) => a.statementBadge === 'P&L').length})`,
                  },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setCoaStatementFilter(pill.id)}
                  className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    coaStatementFilter === pill.id
                      ? 'bg-neutral-900 text-white'
                      : 'border border-neutral-200 bg-white text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
              <Link
                href="/chart-of-accounts"
                className="ml-2 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:underline"
              >
                <span>Manage Chart of Accounts</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {coaExpanded && (
            <div className="divide-y divide-neutral-200">
              {groupedCoaAccounts.length === 0 ? (
                <div className="px-5 py-6 text-[13px] text-neutral-500">
                  No Chart of Accounts reports match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                groupedCoaAccounts.map(([groupName, items]) => (
                  <div key={groupName} className="px-5 py-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[12px] font-semibold uppercase tracking-wide text-neutral-500">
                        {groupName}
                      </h3>
                      <span className="text-[11.5px] text-neutral-400 tabular-nums">
                        {items.length} accounts
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                      {items.map(renderCoaReportRow)}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Aligned Page Header */}
        <div className="space-y-3 border-b border-neutral-200 pb-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px]">
            <Link href="/" className="text-neutral-500 hover:text-neutral-900">
              Home
            </Link>
            <span className="text-neutral-400">/</span>
            <span className="font-medium text-neutral-900">Reports</span>
          </nav>

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Reports
              </h1>
              <p className="mt-0.5 text-[12.5px] text-neutral-500">
                Financial statements, payroll summaries, and complete Account QuickReports for all{' '}
                {activeChartAccounts.length} Chart of Accounts rows.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find report by name"
                  className="h-9 w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-8 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCreateDropdownOpen((v) => !v)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  <span>Create new report</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {createDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setCreateDropdownOpen(false)}
                    />
                    <div className="absolute right-0 top-10 z-30 w-56 rounded-xl border border-neutral-200 bg-white py-1.5 shadow-lg text-[13px]">
                      <button
                        type="button"
                        onClick={() => {
                          setCreateDropdownOpen(false);
                          setCreateModalOpen(true);
                        }}
                        className="block w-full px-3.5 py-2 text-left text-neutral-800 hover:bg-neutral-50"
                      >
                        New custom financial report
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateDropdownOpen(false);
                          router.push('/account-report');
                        }}
                        className="block w-full px-3.5 py-2 text-left text-neutral-800 hover:bg-neutral-50"
                      >
                        Run Account QuickReport
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateDropdownOpen(false);
                          handleOpenStandardReport('consolidated-payroll-reports');
                        }}
                        className="block w-full px-3.5 py-2 text-left text-neutral-800 hover:bg-neutral-50"
                      >
                        Consolidated Payroll Report
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Primary Tabs */}
          <div className="flex items-center gap-6 pt-2 -mb-4">
            {(
              [
                { id: 'standard', label: 'Standard' },
                { id: 'custom', label: `Custom reports (${customReports.length})` },
                { id: 'management', label: 'Management reports' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSidebarCategory(tab.id);
                  }}
                  className={`border-b-2 pb-3 text-[13.5px] font-medium transition-colors ${
                    active
                      ? 'border-emerald-700 text-neutral-950'
                      : 'border-transparent text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body Grid: Left Categories Sidebar + Main Reports Content */}
        <div className="flex flex-col gap-6 lg:flex-row">
          <aside className="w-full shrink-0 space-y-1 lg:w-60">
            <div className="flex items-center justify-between px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              <span>Reports &amp; Analytics</span>
              <FileSpreadsheet className="h-3.5 w-3.5 text-neutral-400" />
            </div>

            {(
              [
                { id: 'standard', label: 'Standard reports' },
                { id: 'custom', label: 'Custom reports' },
                { id: 'management', label: 'Management reports' },
                {
                  id: 'coa',
                  label: `Chart of Accounts (${activeChartAccounts.length})`,
                },
                { id: 'kpis', label: 'KPIs', hasChevron: true },
                { id: 'dashboards', label: 'Dashboards' },
                { id: 'spreadsheet-sync', label: 'Spreadsheet sync' },
                { id: 'performance-center', label: 'Performance center' },
              ] as { id: SidebarCategory; label: string; hasChevron?: boolean }[]
            ).map((item) => {
              const active = sidebarCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSidebar(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.hasChevron && <ChevronRight className="h-3.5 w-3.5 opacity-70" />}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setPlanningExpanded((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950"
            >
              <span>Financial planning</span>
              {planningExpanded ? (
                <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
              )}
            </button>

            {planningExpanded && (
              <div className="space-y-0.5 pl-3">
                {(
                  [
                    { id: 'cash-flow-overview', label: 'Cash flow overview' },
                    { id: 'cash-flow-planner', label: 'Cash flow planner' },
                    { id: 'budgets', label: 'Budgets' },
                    { id: 'forecasts', label: 'Forecasts' },
                  ] as const
                ).map((sub) => {
                  const active = sidebarCategory === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectSidebar(sub.id)}
                      className={`flex w-full items-center rounded-lg px-3 py-1.5 text-left text-[12.5px] font-medium transition-colors ${
                        active
                          ? 'bg-neutral-900 text-white'
                          : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                      }`}
                    >
                      {sub.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-3">
              <div className="rounded-xl border border-neutral-200 bg-white p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-neutral-900">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-700" />
                  <span>All Account Reports</span>
                </div>
                <p className="text-[11.5px] text-neutral-500">
                  Open the Account QuickReport workspace to run transactions across any of your{' '}
                  {activeChartAccounts.length} accounts.
                </p>
                <Link
                  href="/account-report"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 hover:underline"
                >
                  <span>Open QuickReport view</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </aside>

          <div className="min-w-0 flex-1">{renderMainRightContent()}</div>
        </div>
      </div>

      {/* Create New Report Modal */}
      <AnimatePresence>
        {createModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setCreateModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-neutral-200 pb-3">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Create New Report
                </h3>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCustomSubmit} className="space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Report name
                  </label>
                  <input
                    type="text"
                    required={!newBaseReportId.startsWith('coa:')}
                    value={newReportName}
                    onChange={(e) => setNewReportName(e.target.value)}
                    placeholder="e.g. Q4 Operating Review"
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                    Base template or Chart of Accounts
                  </label>
                  <select
                    value={newBaseReportId}
                    onChange={(e) => setNewBaseReportId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                  >
                    <optgroup label="Standard Financial & Accountant">
                      {CORE_STANDARD_REPORTS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Payroll Reports">
                      {PAYROLL_STANDARD_REPORTS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Chart of Accounts QuickReports">
                      {activeChartAccounts.map((a) => (
                        <option key={a.id} value={`coa:${a.id}`}>
                          {a.parentName ? `${a.parentName} : ${a.name}` : a.name} ({a.statementBadge})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {!newBaseReportId.startsWith('coa:') && (
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-700 mb-1">
                      Default period
                    </label>
                    <select
                      value={newReportRange}
                      onChange={(e) =>
                        setNewReportRange(e.target.value as CustomReportRecord['dateRange'])
                      }
                      className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    >
                      <option value="ytd">This year to date</option>
                      <option value="this_quarter">This quarter</option>
                      <option value="this_month">This month</option>
                      <option value="since_90_days">Since 90 days ago</option>
                      <option value="all">All dates</option>
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="h-9 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Create &amp; open
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
