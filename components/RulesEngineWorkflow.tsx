'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  GripVertical,
  HelpCircle,
  Info,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  useWorkspace,
  type BankRuleCondition,
  type BankRuleRecord,
} from '@/components/WorkspaceContext';

function formatConditionsSummary(rule: BankRuleRecord): string {
  if (!rule.conditions || rule.conditions.length === 0) return 'No conditions';
  return rule.conditions
    .map((c) => `${c.field} ${c.operator.toLowerCase()} "${c.value}"`)
    .join(rule.conditionMatch === 'all' ? ' AND ' : ' OR ');
}

function formatSettingsSummary(rule: BankRuleRecord): string {
  const parts: string[] = [];
  if (rule.payee) parts.push(`Set Payee to "${rule.payee}"`);
  if (rule.category) parts.push(`set Category to "${rule.category}"`);
  if (rule.splitEnabled && rule.splitLines && rule.splitLines.length > 0) {
    parts.push(`split across ${rule.splitLines.length} lines`);
  }
  return parts.join(', ') || `Set type to ${rule.txType}`;
}

export default function RulesEngineWorkflow() {
  const {
    bankRules,
    connectedBanks,
    chartAccounts,
    vendors,
    customers,
    saveBankRule,
    deleteBankRules,
    toggleBankRulesActive,
    reorderBankRule,
    applyRulesToPendingFeed,
    showToast,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchMenuOpen, setBatchMenuOpen] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 25;

  // Rule Editor Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | undefined>(undefined);
  const [ruleName, setRuleName] = useState('');
  const [forDirection, setForDirection] = useState<'Money out' | 'Money in'>('Money out');
  const [bankScope, setBankScope] = useState('All bank accounts');
  const [conditionMatch, setConditionMatch] = useState<'all' | 'any'>('all');
  const [conditions, setConditions] = useState<BankRuleCondition[]>([
    { id: 'c-1', field: 'Description', operator: 'Contains', value: '' },
  ]);
  const [txType, setTxType] = useState<'Expense' | 'Check' | 'Transfer' | 'Deposit'>(
    'Expense'
  );
  const [payee, setPayee] = useState('Sample');
  const [category, setCategory] = useState('Office expenses');
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitLines, setSplitLines] = useState<
    { id: string; category: string; percentage: number }[]
  >([
    { id: 'sp-1', category: 'Office expenses', percentage: 50 },
    { id: 'sp-2', category: 'Supplies', percentage: 50 },
  ]);
  const [memo, setMemo] = useState('');
  const [applyMode, setApplyMode] = useState<'auto' | 'review'>('review');
  const [active, setActive] = useState(true);
  const [ruleHelpOpen, setRuleHelpOpen] = useState(false);

  const sortedRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...bankRules]
      .sort((a, b) => a.priority - b.priority)
      .filter((r) => {
        if (!q) return true;
        const hay = `${r.name} ${formatConditionsSummary(r)} ${r.payee} ${r.category}`.toLowerCase();
        return hay.includes(q);
      });
  }, [bankRules, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(sortedRules.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRules = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedRules.slice(start, start + pageSize);
  }, [sortedRules, safePage]);

  const payeeOptions = useMemo(() => {
    const set = new Set<string>(['Sample']);
    vendors.forEach((v) => set.add(v.displayName));
    customers.forEach((c) => set.add(c.displayName));
    return Array.from(set);
  }, [vendors, customers]);

  const categoryOptions = useMemo(
    () => chartAccounts.filter((c) => c.status === 'Active').map((c) => c.name),
    [chartAccounts]
  );

  const bankScopeOptions = useMemo(() => {
    const set = new Set<string>(['All bank accounts']);
    connectedBanks.forEach((b) => set.add(b.accountName));
    chartAccounts
      .filter((c) => c.accountType === 'Bank' && c.status === 'Active')
      .forEach((c) => set.add(c.name));
    return Array.from(set);
  }, [connectedBanks, chartAccounts]);

  const openNewRuleModal = () => {
    setEditingRuleId(undefined);
    setRuleName('');
    setForDirection('Money out');
    setBankScope('All bank accounts');
    setConditionMatch('all');
    setConditions([
      { id: `c-${Date.now()}`, field: 'Description', operator: 'Contains', value: '' },
    ]);
    setTxType('Expense');
    setPayee('Sample');
    setCategory('Office expenses');
    setSplitEnabled(false);
    setMemo('');
    setApplyMode('review');
    setActive(true);
    setRuleHelpOpen(false);
    setModalOpen(true);
  };

  const openEditRuleModal = (rule: BankRuleRecord) => {
    setEditingRuleId(rule.id);
    setRuleName(rule.name);
    setForDirection(rule.forDirection);
    setBankScope(rule.bankScope);
    setConditionMatch(rule.conditionMatch);
    setConditions(
      rule.conditions.length > 0
        ? rule.conditions
        : [{ id: `c-${Date.now()}`, field: 'Description', operator: 'Contains', value: '' }]
    );
    setTxType(rule.txType);
    setPayee(rule.payee);
    setCategory(rule.category);
    setSplitEnabled(Boolean(rule.splitEnabled));
    setSplitLines(
      rule.splitLines && rule.splitLines.length > 0
        ? rule.splitLines
        : [
            { id: 'sp-1', category: 'Office expenses', percentage: 50 },
            { id: 'sp-2', category: 'Supplies', percentage: 50 },
          ]
    );
    setMemo(rule.memo || '');
    setApplyMode(rule.applyMode);
    setActive(rule.active);
    setRuleHelpOpen(false);
    setModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      showToast('Enter a rule name before saving.');
      return;
    }
    const validConditions = conditions.filter((c) => c.value.trim().length > 0);
    if (validConditions.length === 0) {
      showToast('Enter at least one condition value.');
      return;
    }

    saveBankRule({
      id: editingRuleId,
      name: ruleName.trim(),
      forDirection,
      bankScope,
      conditionMatch,
      conditions: validConditions,
      txType,
      payee,
      category,
      splitEnabled,
      splitLines: splitEnabled ? splitLines : [],
      memo: memo.trim(),
      applyMode,
      active,
    });
    setModalOpen(false);
  };

  const allSelected =
    paginatedRules.length > 0 &&
    paginatedRules.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !paginatedRules.some((r) => r.id === id))
      );
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...paginatedRules.map((r) => r.id)]))
      );
    }
  };

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 space-y-5">
        {/* Aligned Breadcrumb + Accounting Sub-Navigation */}
        <div className="space-y-3 border-b border-neutral-200 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px]">
              <Link href="/" className="text-neutral-500 hover:text-neutral-900">
                Home
              </Link>
              <span className="text-neutral-400">/</span>
              <Link href="/accounting" className="text-neutral-500 hover:text-neutral-900">
                Accounting
              </Link>
              <span className="text-neutral-400">/</span>
              <span className="font-medium text-neutral-900">Rules</span>
            </nav>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1 text-[12.5px]">
              <Link
                href="/accounting"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Overview
              </Link>
              <Link
                href="/bank-accounts"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Bank transactions
              </Link>
              <Link
                href="/bank-accounts?view=connect"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Connect account
              </Link>
              <span className="rounded-md bg-neutral-900 px-3 py-1 font-medium text-white">
                Rules
              </span>
              <Link
                href="/receipts"
                className="rounded-md px-3 py-1 font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
              >
                Receipts
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Rules
              </h1>
              <p className="mt-1 text-[13px] text-neutral-500">
                Automatically categorize, tag payees, and auto-post recurring bank feed transactions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => applyRulesToPendingFeed()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                <span>Run rules on feed</span>
              </button>

              <button
                type="button"
                onClick={openNewRuleModal}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
              >
                <Plus className="h-4 w-4" />
                <span>New rule</span>
              </button>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <div className="text-[13px] text-neutral-800 space-y-0.5">
            <div className="font-semibold text-neutral-950">
              You can only apply one rule per transaction
            </div>
            <p className="text-neutral-700">
              You can reorder your rules to change a rule&apos;s priority. The rule with the highest priority will always be applied first.{' '}
              <button
                type="button"
                onClick={() => setLearnMoreOpen(true)}
                className="font-medium text-sky-800 underline underline-offset-2 hover:text-sky-950"
              >
                Learn more about bank rules
              </button>
            </p>
          </div>
        </div>

        {/* Rules Table Card */}
        <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-neutral-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by rule name or condition"
                className="h-9 w-72 rounded-lg border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="relative flex items-center gap-2">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setBatchMenuOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-900 bg-white px-4 text-[12.5px] font-semibold text-neutral-900 hover:bg-neutral-50 disabled:border-neutral-300 disabled:text-neutral-400"
              >
                <span>
                  Batch actions{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
                </span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {batchMenuOpen && selectedIds.length > 0 && (
                <div className="absolute right-0 top-9 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      toggleBankRulesActive(selectedIds, true);
                      setBatchMenuOpen(false);
                      setSelectedIds([]);
                    }}
                    className="block w-full px-3.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                  >
                    Enable selected
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleBankRulesActive(selectedIds, false);
                      setBatchMenuOpen(false);
                      setSelectedIds([]);
                    }}
                    className="block w-full px-3.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                  >
                    Disable selected
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteBankRules(selectedIds);
                      setBatchMenuOpen(false);
                      setSelectedIds([]);
                    }}
                    className="block w-full px-3.5 py-1.5 text-left text-[12.5px] text-rose-700 hover:bg-rose-50"
                  >
                    Delete selected
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="w-10 px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all rules"
                      className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                    />
                  </th>
                  <th className="w-16 px-2 py-3 text-center">Order</th>
                  <th className="w-14 px-3 py-3">No.</th>
                  <th className="px-4 py-3">Rule name</th>
                  <th className="px-4 py-3">Conditions</th>
                  <th className="px-4 py-3">Settings</th>
                  <th className="px-4 py-3 text-center">Auto-add</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {paginatedRules.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-12 text-center text-[13px] text-neutral-500"
                    >
                      No bank rules match your filter. Click &ldquo;New rule&rdquo; to create one.
                    </td>
                  </tr>
                ) : (
                  paginatedRules.map((rule) => {
                    const isSelected = selectedIds.includes(rule.id);
                    const isMenuOpen = openRowMenuId === rule.id;
                    return (
                      <tr
                        key={rule.id}
                        className={`transition-colors ${
                          !rule.active ? 'opacity-60' : ''
                        } ${
                          isSelected ? 'bg-emerald-50/40' : 'bg-white hover:bg-neutral-50/70'
                        }`}
                      >
                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                prev.includes(rule.id)
                                  ? prev.filter((id) => id !== rule.id)
                                  : [...prev, rule.id]
                              )
                            }
                            aria-label={`Select rule ${rule.name}`}
                            className="h-4 w-4 rounded border-neutral-300 text-emerald-700"
                          />
                        </td>
                        <td className="px-2 py-3 text-center">
                          <div className="inline-flex items-center gap-0.5 text-neutral-400">
                            <GripVertical className="h-3.5 w-3.5" />
                            <button
                              type="button"
                              onClick={() => reorderBankRule(rule.id, 'up')}
                              aria-label={`Move ${rule.name} up`}
                              className="rounded p-0.5 hover:bg-neutral-100 hover:text-neutral-800"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => reorderBankRule(rule.id, 'down')}
                              aria-label={`Move ${rule.name} down`}
                              className="rounded p-0.5 hover:bg-neutral-100 hover:text-neutral-800"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-medium text-neutral-900 tabular-nums">
                          {rule.priority}
                        </td>
                        <td className="px-4 py-3 font-medium text-neutral-950">
                          {rule.name}
                        </td>
                        <td className="px-4 py-3 text-neutral-700">
                          {formatConditionsSummary(rule)}
                        </td>
                        <td className="px-4 py-3 text-neutral-600">
                          {formatSettingsSummary(rule)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {rule.applyMode === 'auto' ? (
                            <Zap
                              className="mx-auto h-4 w-4 text-emerald-700"
                              aria-label="Auto-add enabled"
                            />
                          ) : (
                            <span className="text-neutral-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-neutral-700">
                          {rule.active ? 'Active' : 'Inactive'}
                        </td>
                        <td className="relative px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditRuleModal(rule)}
                              className="h-7 rounded border border-neutral-900 bg-white px-3 text-[12.5px] font-medium text-neutral-900 hover:bg-neutral-50"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenRowMenuId((curr) =>
                                  curr === rule.id ? null : rule.id
                                )
                              }
                              aria-label={`More actions for ${rule.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {isMenuOpen && (
                            <div className="absolute right-4 top-11 z-30 w-40 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-lg">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  saveBankRule({
                                    name: `${rule.name} (Copy)`,
                                    forDirection: rule.forDirection,
                                    bankScope: rule.bankScope,
                                    conditionMatch: rule.conditionMatch,
                                    conditions: rule.conditions,
                                    txType: rule.txType,
                                    payee: rule.payee,
                                    category: rule.category,
                                    splitEnabled: rule.splitEnabled,
                                    splitLines: rule.splitLines,
                                    memo: rule.memo,
                                    applyMode: rule.applyMode,
                                    active: rule.active,
                                  });
                                }}
                                className="block w-full px-3.5 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  toggleBankRulesActive([rule.id], !rule.active);
                                }}
                                className="block w-full px-3.5 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                              >
                                {rule.active ? 'Disable' : 'Enable'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuId(null);
                                  deleteBankRules([rule.id]);
                                }}
                                className="block w-full px-3.5 py-1.5 text-[12.5px] text-rose-700 hover:bg-rose-50"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-end gap-4 border-t border-neutral-200 px-4 py-3 text-[12px] text-neutral-600 tabular-nums">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(1)}
              className="hover:text-neutral-950 disabled:opacity-40"
            >
              &lt; First
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="hover:text-neutral-950 disabled:opacity-40"
            >
              Previous
            </button>
            <span>
              {sortedRules.length === 0
                ? '0-0 of 0'
                : `${(safePage - 1) * pageSize + 1}-${Math.min(
                    safePage * pageSize,
                    sortedRules.length
                  )} of ${sortedRules.length}`}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="hover:text-neutral-950 disabled:opacity-40"
            >
              Next
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="hover:text-neutral-950 disabled:opacity-40"
            >
              Last &gt;
            </button>
          </div>
        </div>
      </div>

      {/* RULE EDITOR MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              onSubmit={handleSaveRule}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-[850px] flex-col overflow-hidden rounded-xl border border-neutral-900 bg-white shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-neutral-200 px-6 py-4">
                <div>
                  <h2 className="text-[20px] font-normal text-neutral-950">Rule</h2>
                  <p className="text-[12px] text-neutral-500">
                    Rules only apply to transactions that are still in Pending / For review.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setRuleHelpOpen((v) => !v)}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-neutral-600 hover:text-neutral-950"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>Help</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close rule editor"
                    className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">
                {ruleHelpOpen && (
                  <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-[12.5px] text-neutral-600">
                    Define text or amount conditions below. When enabled, clicking &ldquo;Run rules on feed&rdquo; applies matching rules in priority order.
                  </div>
                )}

                {/* Top Row: Name / For / In */}
                <div className="flex flex-wrap gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[12px] text-neutral-700">
                      Rule name
                    </label>
                    <input
                      type="text"
                      value={ruleName}
                      onChange={(e) => setRuleName(e.target.value)}
                      placeholder="e.g. Jen"
                      className="h-9 w-56 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[12px] text-neutral-700">For</label>
                    <select
                      value={forDirection}
                      onChange={(e) =>
                        setForDirection(e.target.value as 'Money out' | 'Money in')
                      }
                      className="h-9 w-40 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    >
                      <option value="Money out">Money out</option>
                      <option value="Money in">Money in</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[12px] text-neutral-700">In</label>
                    <select
                      value={bankScope}
                      onChange={(e) => setBankScope(e.target.value)}
                      className="h-9 w-52 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    >
                      {bankScopeOptions.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Conditions Section */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-[15px] text-neutral-950">
                    <span>When a transaction meets</span>
                    <select
                      value={conditionMatch}
                      onChange={(e) =>
                        setConditionMatch(e.target.value as 'all' | 'any')
                      }
                      className="h-8 rounded border border-neutral-300 bg-white px-2 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    >
                      <option value="all">all</option>
                      <option value="any">any</option>
                    </select>
                    <span>of these conditions</span>
                  </div>

                  <div className="space-y-2">
                    {conditions.map((cond) => (
                      <div key={cond.id} className="flex flex-wrap items-center gap-2">
                        <select
                          value={cond.field}
                          onChange={(e) =>
                            setConditions((prev) =>
                              prev.map((c) =>
                                c.id === cond.id
                                  ? {
                                      ...c,
                                      field: e.target.value as BankRuleCondition['field'],
                                    }
                                  : c
                              )
                            )
                          }
                          className="h-8 w-36 rounded border border-neutral-300 bg-white px-2 text-[12.5px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                        >
                          <option value="Description">Description</option>
                          <option value="Bank text">Bank text</option>
                          <option value="Amount">Amount</option>
                        </select>

                        <select
                          value={cond.operator}
                          onChange={(e) =>
                            setConditions((prev) =>
                              prev.map((c) =>
                                c.id === cond.id
                                  ? {
                                      ...c,
                                      operator: e.target
                                        .value as BankRuleCondition['operator'],
                                    }
                                  : c
                              )
                            )
                          }
                          className="h-8 w-36 rounded border border-neutral-300 bg-white px-2 text-[12.5px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                        >
                          <option value="Contains">Contains</option>
                          <option value="Does not contain">Does not contain</option>
                          <option value="Is exactly">Is exactly</option>
                          <option value="Greater than">Greater than</option>
                          <option value="Less than">Less than</option>
                        </select>

                        <input
                          type="text"
                          value={cond.value}
                          onChange={(e) =>
                            setConditions((prev) =>
                              prev.map((c) =>
                                c.id === cond.id ? { ...c, value: e.target.value } : c
                              )
                            )
                          }
                          placeholder="e.g. Expense"
                          className="h-8 w-56 rounded border border-neutral-300 bg-white px-2.5 text-[12.5px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                        />

                        {conditions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setConditions((prev) =>
                                prev.filter((c) => c.id !== cond.id)
                              )
                            }
                            aria-label="Remove condition"
                            className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setConditions((prev) => [
                        ...prev,
                        {
                          id: `c-${Date.now()}`,
                          field: 'Description',
                          operator: 'Contains',
                          value: '',
                        },
                      ])
                    }
                    className="h-8 rounded border border-neutral-300 bg-white px-3 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Add line
                  </button>
                </div>

                {/* Actions Section */}
                <div className="space-y-4">
                  <div className="text-[15px] text-neutral-950">
                    Set one or more of the following
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[12px] text-neutral-700">
                      Transaction type
                    </label>
                    <select
                      value={txType}
                      onChange={(e) =>
                        setTxType(
                          e.target.value as 'Expense' | 'Check' | 'Transfer' | 'Deposit'
                        )
                      }
                      className="h-9 w-48 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    >
                      <option value="Expense">Expense</option>
                      <option value="Check">Check</option>
                      <option value="Transfer">Transfer</option>
                      <option value="Deposit">Deposit</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[12px] text-neutral-700">Payee</label>
                      <select
                        value={payee}
                        onChange={(e) => setPayee(e.target.value)}
                        className="h-9 w-44 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                      >
                        {payeeOptions.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[12px] text-neutral-700">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="h-9 w-60 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                      >
                        {categoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setSplitEnabled((v) => !v)}
                      className={`h-8 rounded border px-3 text-[12.5px] font-medium ${
                        splitEnabled
                          ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                          : 'border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50'
                      }`}
                    >
                      {splitEnabled ? 'Remove split' : 'Split'}
                    </button>
                  </div>

                  {splitEnabled && (
                    <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50/70 p-3">
                      {splitLines.map((sp) => (
                        <div key={sp.id} className="flex items-center gap-2">
                          <select
                            value={sp.category}
                            onChange={(e) =>
                              setSplitLines((prev) =>
                                prev.map((x) =>
                                  x.id === sp.id ? { ...x, category: e.target.value } : x
                                )
                              )
                            }
                            className="h-8 w-56 rounded border border-neutral-300 bg-white px-2 text-[12.5px]"
                          >
                            {categoryOptions.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={sp.percentage}
                            onChange={(e) =>
                              setSplitLines((prev) =>
                                prev.map((x) =>
                                  x.id === sp.id
                                    ? { ...x, percentage: Number(e.target.value) || 0 }
                                    : x
                                )
                              )
                            }
                            className="h-8 w-20 rounded border border-neutral-300 bg-white px-2 text-right text-[12.5px] tabular-nums"
                          />
                          <span className="text-[12px] text-neutral-600">%</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-[12px] text-neutral-700">Memo</label>
                    <input
                      type="text"
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      placeholder="Optional memo appended when rule runs"
                      className="h-9 w-80 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-950 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Radio Apply Mode */}
                <div className="space-y-2">
                  <div className="text-[15px] text-neutral-950">
                    How do you want to apply this rule?
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-900">
                    <input
                      type="radio"
                      name="applyMode"
                      checked={applyMode === 'auto'}
                      onChange={() => setApplyMode('auto')}
                      className="h-4 w-4 accent-emerald-800"
                    />
                    <span>Auto-categorize and auto-add</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-900">
                    <input
                      type="radio"
                      name="applyMode"
                      checked={applyMode === 'review'}
                      onChange={() => setApplyMode('review')}
                      className="h-4 w-4 accent-emerald-800"
                    />
                    <span>Auto-categorize and manually review</span>
                  </label>
                </div>

                {/* Toggle Active */}
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[13px] font-medium text-neutral-900">
                    Apply rule
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    onClick={() => setActive((v) => !v)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      active ? 'bg-emerald-700' : 'bg-neutral-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        active ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Modal Dark Footer matching HTML template */}
              <div className="flex items-center justify-between border-t border-neutral-200 bg-neutral-900 px-6 py-3.5 text-white">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-8 rounded border border-neutral-600 px-4 text-[13px] font-medium text-white hover:bg-neutral-800"
                >
                  Cancel
                </button>

                {editingRuleId ? (
                  <button
                    type="button"
                    onClick={() => {
                      deleteBankRules([editingRuleId]);
                      setModalOpen(false);
                    }}
                    className="text-[13px] font-medium text-neutral-200 hover:underline"
                  >
                    Delete
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  className="h-8 rounded bg-emerald-600 px-6 text-[13px] font-medium text-white hover:bg-emerald-500"
                >
                  Save
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Learn More Modal */}
      <AnimatePresence>
        {learnMoreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            onClick={() => setLearnMoreOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  About Bank Rules &amp; Priority
                </h3>
                <button
                  type="button"
                  onClick={() => setLearnMoreOpen(false)}
                  className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] text-neutral-600">
                Rules evaluate pending transactions from top to bottom (priority 1 first). Once a transaction matches an active rule, subsequent rules are skipped so each feed line receives a single consistent payee and category.
              </p>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setLearnMoreOpen(false)}
                  className="h-8 rounded-lg bg-emerald-800 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
