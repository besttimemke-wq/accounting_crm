'use client';

import React, { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  MoreVertical,
  Search,
  Star,
  Trash2,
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
type ReportSectionFilter =
  | 'standard'
  | 'financial-statements'
  | 'coa'
  | 'payroll'
  | 'domain-reports';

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
  const viewParam = searchParams.get('view');
  const sectionParam = searchParams.get('section');

  const {
    chartAccounts,
    favoriteReportIds,
    customReports,
    toggleFavoriteReport,
    saveCustomReport,
    deleteCustomReport,
    showToast,
  } = useWorkspace();

  const activeTab: MainTab =
    viewParam === 'custom'
      ? 'custom'
      : viewParam === 'management'
        ? 'management'
        : 'standard';

  const activeSection: ReportSectionFilter =
    sectionParam === 'financial-statements' ||
    sectionParam === 'coa' ||
    sectionParam === 'payroll' ||
    sectionParam === 'domain-reports'
      ? sectionParam
      : 'standard';

  const [searchQuery, setSearchQuery] = useState('');
  const [payrollExpanded, setPayrollExpanded] = useState(true);
  const [coaExpanded, setCoaExpanded] = useState(true);
  const [coaStatementFilter, setCoaStatementFilter] = useState<'ALL' | 'BAL' | 'P&L'>('ALL');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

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
    return CORE_STANDARD_REPORTS.filter((r) =>
      r.title.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredPayrollReports = useMemo(() => {
    if (!normalizedQuery) return PAYROLL_STANDARD_REPORTS;
    return PAYROLL_STANDARD_REPORTS.filter((r) =>
      r.title.toLowerCase().includes(normalizedQuery)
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
        acc.accountType.toLowerCase().includes(normalizedQuery)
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

  const handleCreateCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBaseReportId.startsWith('coa:')) {
      const accId = newBaseReportId.replace('coa:', '');
      const acc = activeChartAccounts.find((a) => a.id === accId);
      setCreateModalOpen(false);
      if (acc) handleOpenCoaReport(acc);
      return;
    }
    const created = saveCustomReport({
      name: newReportName || 'Custom Report',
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
        className="group relative flex items-center justify-between border-b border-slate-100 py-2.5 px-2.5 text-[13px] transition-colors cursor-pointer hover:bg-slate-50"
      >
        <div className="min-w-0 pr-3">
          <span className="font-medium text-blue-700 group-hover:underline">
            {report.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => toggleFavoriteReport(report.id)}
            title={isStarred ? 'Remove favorite' : 'Favorite'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-none text-slate-300 hover:bg-slate-100 hover:text-blue-700"
          >
            <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-blue-700 text-blue-700' : ''}`} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenuId(menuOpen ? null : report.id)}
              title="More options"
              className="inline-flex h-7 w-7 items-center justify-center rounded-none text-slate-400 hover:bg-slate-100 hover:text-slate-900"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setOpenMenuId(null)} />
                <div className="absolute right-0 top-8 z-30 w-44 rounded-none border border-slate-200 bg-white py-1 shadow-lg text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      handleOpenStandardReport(report.id);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-slate-800 hover:bg-slate-50"
                  >
                    Open report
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
                    className="block w-full px-3 py-1.5 text-left text-slate-800 hover:bg-slate-50"
                  >
                    Save to Custom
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

    return (
      <div
        key={acc.id}
        onClick={() => handleOpenCoaReport(acc)}
        className="group flex items-center justify-between border-b border-slate-100 py-2.5 px-2.5 text-[13px] transition-colors cursor-pointer hover:bg-slate-50"
      >
        <div className="min-w-0 pr-3 flex items-center gap-2">
          <span className="truncate font-medium text-blue-700 group-hover:underline">
            {displayLabel}
          </span>
          <span className="shrink-0 text-[11px] font-medium text-slate-400">
            {acc.statementBadge}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3" onClick={(e) => e.stopPropagation()}>
          {acc.workspaceBalance !== null && (
            <span className="text-[12px] text-slate-600 tabular-nums">
              {fmtMoney(acc.workspaceBalance)}
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleFavoriteReport(acc.id)}
            title={isStarred ? 'Remove favorite' : 'Favorite'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-none text-slate-300 hover:bg-slate-100 hover:text-blue-700"
          >
            <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-blue-700 text-blue-700' : ''}`} />
          </button>
        </div>
      </div>
    );
  };

  const renderMainContent = () => {
    if (activeTab === 'custom') {
      const visibleCustom = customReports.filter(
        (c) => !normalizedQuery || c.name.toLowerCase().includes(normalizedQuery)
      );
      return (
        <div className="overflow-hidden border border-slate-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Report Name</th>
                <th className="px-4 py-3">Base Template</th>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3">Date Range</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleCustom.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No custom reports saved.
                  </td>
                </tr>
              ) : (
                visibleCustom.map((cr) => {
                  const base = ALL_STANDARD_REPORTS.find((r) => r.id === cr.baseReportId);
                  return (
                    <tr key={cr.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-blue-700">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/reports?report=${encodeURIComponent(cr.baseReportId)}&custom=${encodeURIComponent(cr.id)}`
                            )
                          }
                          className="text-left hover:underline"
                        >
                          {cr.name}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{base?.title || cr.baseReportId}</td>
                      <td className="px-4 py-3 text-slate-600">{cr.group}</td>
                      <td className="px-4 py-3 text-slate-600">{cr.dateRange}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/reports?report=${encodeURIComponent(cr.baseReportId)}&custom=${encodeURIComponent(cr.id)}`
                              )
                            }
                            className="rounded-none border border-slate-300 bg-white px-3 py-1 text-[12px] font-medium text-slate-800 hover:bg-slate-50"
                          >
                            Run
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCustomReport(cr.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-none text-slate-400 hover:bg-slate-100 hover:text-slate-900"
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
      );
    }

    if (activeTab === 'management') {
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {MANAGEMENT_REPORT_PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-col justify-between border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11.5px] text-slate-500">
                  <span>{pkg.audience}</span>
                  <span>{pkg.lastModified}</span>
                </div>
                <h3 className="text-[15px] font-semibold text-slate-900">{pkg.title}</h3>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pkg.includedReportIds.map((rid) => {
                    const def = ALL_STANDARD_REPORTS.find((r) => r.id === rid);
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => handleOpenStandardReport(rid)}
                        className="rounded-none border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11.5px] font-medium text-slate-800 hover:bg-slate-100"
                      >
                        {def?.title || rid}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleOpenStandardReport(pkg.includedReportIds[0])}
                  className="text-[12.5px] font-medium text-blue-700 hover:underline"
                >
                  Open package
                </button>
                <button
                  type="button"
                  onClick={() => showToast(`Exported ${pkg.title}`)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-none border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      );
    }

    const showOnlyFinancialStatements = activeSection === 'financial-statements';
    const showOnlyCoa = activeSection === 'coa';
    const showOnlyPayroll = activeSection === 'payroll';
    const showOnlyDomains = activeSection === 'domain-reports';

    return (
      <div className="space-y-5">
        {!showOnlyCoa && !showOnlyPayroll && !showOnlyDomains && (
          <section className="overflow-hidden border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-[14px] font-semibold text-slate-900">
              {showOnlyFinancialStatements ? 'Financial statements' : 'Business overview'}
            </div>
            <div className="grid grid-cols-1 gap-x-8 px-5 py-2 md:grid-cols-2">
              {(showOnlyFinancialStatements
                ? filteredCoreReports.filter((r) =>
                    [
                      'balance-sheet-comparison',
                      'profit-loss-comparison',
                      'general-ledger',
                      'trial-balance',
                    ].includes(r.id)
                  )
                : filteredCoreReports
              ).map(renderStandardReportRow)}
            </div>
          </section>
        )}

        {!showOnlyCoa && !showOnlyFinancialStatements && !showOnlyDomains && (
          <section className="overflow-hidden border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setPayrollExpanded((v) => !v)}
              className="flex w-full items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3 text-left"
            >
              <div className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
                {payrollExpanded ? (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                )}
                <span>Payroll</span>
              </div>
              <span className="text-[12px] text-slate-500 tabular-nums">
                {filteredPayrollReports.length}
              </span>
            </button>
            {payrollExpanded && (
              <div className="grid grid-cols-1 gap-x-8 px-5 py-2 md:grid-cols-2">
                {filteredPayrollReports.map(renderStandardReportRow)}
              </div>
            )}
          </section>
        )}

        {!showOnlyFinancialStatements && !showOnlyPayroll && !showOnlyDomains && (
          <section className="overflow-hidden border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setCoaExpanded((v) => !v)}
                className="flex items-center gap-2 text-left text-[14px] font-semibold text-slate-900"
              >
                {coaExpanded ? (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                )}
                <span>Chart of Accounts ({filteredCoaAccounts.length})</span>
              </button>

              <div className="flex items-center gap-1.5">
                {(['ALL', 'BAL', 'P&L'] as const).map((pill) => (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setCoaStatementFilter(pill)}
                    className={`rounded-none px-3 py-1 text-[11.5px] font-medium transition-colors ${
                      coaStatementFilter === pill
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {pill === 'ALL' ? 'All' : pill === 'BAL' ? 'Balance Sheet' : 'Profit & Loss'}
                  </button>
                ))}
              </div>
            </div>

            {coaExpanded && (
              <div className="divide-y divide-slate-200">
                {groupedCoaAccounts.map(([groupName, items]) => (
                  <div key={groupName} className="px-5 py-3.5 space-y-1.5">
                    <div className="text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                      {groupName}
                    </div>
                    <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                      {items.map(renderCoaReportRow)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {(activeSection === 'standard' || showOnlyDomains) && (
          <section className="overflow-hidden border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-[14px] font-semibold text-slate-900">
              Contacts, Catalog &amp; Support reports
            </div>
            <div className="grid grid-cols-1 gap-x-8 px-5 py-2 md:grid-cols-2">
              {[
                { label: 'Customers report', id: 'recent-transactions' },
                { label: 'Vendors report', id: 'contractor-payments' },
                { label: 'Suppliers report', id: 'contractor-payments' },
                { label: 'Leads & pipeline report', id: 'class-list' },
                { label: 'Products & SKUs report', id: 'general-ledger-list' },
                { label: 'Channel performance report', id: 'profit-loss-comparison' },
                { label: 'Designs & collections report', id: 'class-list' },
                { label: 'Tickets report', id: 'recent-transactions' },
                { label: 'SLA report', id: 'employee-directory' },
              ]
                .filter((r) => !normalizedQuery || r.label.toLowerCase().includes(normalizedQuery))
                .map((r) => (
                  <div
                    key={r.label}
                    onClick={() => handleOpenStandardReport(r.id)}
                    className="flex items-center justify-between border-b border-slate-100 py-2.5 px-2.5 text-[13px] cursor-pointer hover:bg-slate-50"
                  >
                    <span className="font-medium text-blue-700 hover:underline">{r.label}</span>
                  </div>
                ))}
            </div>
          </section>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-white">
      <div className="w-full px-6 py-6 sm:px-8 space-y-5">
        {/* Clean Minimal Header */}
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between">
          <h1 className="text-2xl font-normal tracking-tight text-slate-900">Reports</h1>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find report by name"
                className="h-9 w-full rounded-none border border-slate-300 bg-white pl-9 pr-8 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setCreateDropdownOpen((v) => !v)}
                className="inline-flex h-9 items-center gap-2 rounded-none bg-blue-700 px-4 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                <span>Create new report</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {createDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setCreateDropdownOpen(false)} />
                  <div className="absolute right-0 top-10 z-30 w-52 rounded-none border border-slate-200 bg-white py-1 shadow-lg text-[13px]">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateDropdownOpen(false);
                        setCreateModalOpen(true);
                      }}
                      className="block w-full px-3.5 py-2 text-left text-slate-800 hover:bg-slate-50"
                    >
                      Custom report
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateDropdownOpen(false);
                        router.push('/account-report');
                      }}
                      className="block w-full px-3.5 py-2 text-left text-slate-800 hover:bg-slate-50"
                    >
                      Account QuickReport
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Underline Tabs */}
        <div className="flex items-center gap-6 border-b border-slate-200">
          {(
            [
              { id: 'standard', label: 'Standard' },
              { id: 'custom', label: 'Custom reports' },
              { id: 'management', label: 'Management reports' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => router.push(`/reports?view=${tab.id}`)}
                className={`rounded-none border-b-2 pb-2.5 text-[13.5px] font-medium transition-colors ${
                  active
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Full-Width Report Surface (No inner sidebar) */}
        <div className="w-full">{renderMainContent()}</div>
      </div>

      {/* Create New Report Modal */}
      <AnimatePresence>
        {createModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4"
            onClick={() => setCreateModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-none border border-slate-200 bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <h3 className="text-[16px] font-semibold text-slate-900">Create New Report</h3>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="rounded-none p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCustomSubmit} className="space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">
                    Report name
                  </label>
                  <input
                    type="text"
                    required={!newBaseReportId.startsWith('coa:')}
                    value={newReportName}
                    onChange={(e) => setNewReportName(e.target.value)}
                    placeholder="Custom report name"
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">
                    Report source
                  </label>
                  <select
                    value={newBaseReportId}
                    onChange={(e) => setNewBaseReportId(e.target.value)}
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-blue-700 focus:outline-none"
                  >
                    <optgroup label="Standard Reports">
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
                    <optgroup label="Chart of Accounts">
                      {activeChartAccounts.map((a) => (
                        <option key={a.id} value={`coa:${a.id}`}>
                          {a.parentName ? `${a.parentName} : ${a.name}` : a.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {!newBaseReportId.startsWith('coa:') && (
                  <div>
                    <label className="block text-[12px] font-medium text-slate-700 mb-1">
                      Period
                    </label>
                    <select
                      value={newReportRange}
                      onChange={(e) =>
                        setNewReportRange(e.target.value as CustomReportRecord['dateRange'])
                      }
                      className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-blue-700 focus:outline-none"
                    >
                      <option value="ytd">This year to date</option>
                      <option value="this_quarter">This quarter</option>
                      <option value="this_month">This month</option>
                      <option value="since_90_days">Since 90 days ago</option>
                      <option value="all">All dates</option>
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="h-9 rounded-none border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-none bg-blue-700 px-4 text-[13px] font-medium text-white hover:bg-blue-800"
                  >
                    Run report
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
