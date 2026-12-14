'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  MessageSquare,
  HelpCircle,
  X,
  ChevronDown,
  Printer,
  AlertCircle,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '@/components/WorkspaceContext';
import CustomizeLayoutModal from '@/components/CustomizeLayoutModal';

type StatementTypeOption =
  | 'Balance Forward'
  | 'Open Item (Last 365 days)'
  | 'Transaction Statement';
type BalanceStatusOption = 'Open' | 'All' | 'Overdue';

function formatMoney(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

export default function CreateStatementsForm({
  initialCustomerId = '',
}: {
  initialCustomerId?: string;
}) {
  const router = useRouter();
  const { customers, recordStatements, showToast } = useWorkspace();

  const [statementDate, setStatementDate] = useState('2026-12-13');
  const [statementType, setStatementType] =
    useState<StatementTypeOption>('Balance Forward');
  const [balanceStatus, setBalanceStatus] = useState<BalanceStatusOption>(
    initialCustomerId ? 'All' : 'Open'
  );
  const [startDate, setStartDate] = useState('2026-11-13');
  const [endDate, setEndDate] = useState('2026-12-13');

  // Track user overrides for row selection & inline email edits
  const [selectedOverrides, setSelectedOverrides] = useState<Record<string, boolean>>(() =>
    initialCustomerId ? { [initialCustomerId]: true } : {}
  );
  const [emailOverrides, setEmailOverrides] = useState<Record<string, string>>({});

  const [sendMenuOpen, setSendMenuOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [layoutCustomizeOpen, setLayoutCustomizeOpen] = useState(false);

  const visibleCustomers = useMemo(() => {
    const active = customers.filter((c) => c.status === 'Active');
    if (balanceStatus === 'Open') {
      return active.filter((c) => c.openBalance > 0 || c.id === initialCustomerId);
    }
    if (balanceStatus === 'Overdue') {
      return active.filter((c) => c.overdueBalance > 0 || c.id === initialCustomerId);
    }
    return active;
  }, [customers, balanceStatus, initialCustomerId]);

  const isRowSelected = (id: string) => {
    if (id in selectedOverrides) return selectedOverrides[id];
    // Default selected if balance > 0 or explicitly targeted
    const cust = customers.find((c) => c.id === id);
    return id === initialCustomerId || (cust ? cust.openBalance > 0 : false);
  };

  const getRowEmail = (id: string, defaultEmail: string) =>
    id in emailOverrides ? emailOverrides[id] : defaultEmail;

  const selectedCustomers = useMemo(
    () => visibleCustomers.filter((c) => isRowSelected(c.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleCustomers, selectedOverrides, customers, initialCustomerId]
  );

  const allSelected =
    visibleCustomers.length > 0 && selectedCustomers.length === visibleCustomers.length;

  const totalSelectedBalance = useMemo(
    () => selectedCustomers.reduce((sum, c) => sum + c.openBalance, 0),
    [selectedCustomers]
  );

  const toggleSelectAll = () => {
    const nextVal = !allSelected;
    const patch: Record<string, boolean> = { ...selectedOverrides };
    visibleCustomers.forEach((c) => {
      patch[c.id] = nextVal;
    });
    setSelectedOverrides(patch);
    setErrorMsg(null);
  };

  const toggleRow = (id: string) => {
    setSelectedOverrides((prev) => ({
      ...prev,
      [id]: !isRowSelected(id),
    }));
    setErrorMsg(null);
  };

  const handleSave = (
    status: 'saved' | 'sent',
    afterAction: 'stay' | 'close' | 'new' = 'close'
  ) => {
    if (selectedCustomers.length === 0) {
      setErrorMsg('Select at least one customer recipient to create statements.');
      return;
    }

    if (status === 'sent') {
      const missingEmail = selectedCustomers.find(
        (c) => !getRowEmail(c.id, c.email).trim()
      );
      if (missingEmail) {
        setErrorMsg(
          `Enter an email address for ${missingEmail.displayName} before sending statements.`
        );
        return;
      }
    }

    setErrorMsg(null);
    recordStatements(
      selectedCustomers.map((c) => ({
        statementDate,
        statementType,
        balanceStatus,
        startDate,
        endDate,
        customerId: c.id,
        customerName: c.displayName,
        email: getRowEmail(c.id, c.email).trim(),
        balance: c.openBalance,
        status,
      }))
    );

    if (afterAction === 'close') {
      router.push(
        selectedCustomers.length === 1
          ? `/customers/${selectedCustomers[0].id}?tab=statements`
          : '/'
      );
    } else if (afterAction === 'new') {
      setSelectedOverrides({});
      setErrorMsg(null);
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-white">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-800">
            <FileText className="h-4 w-4" />
          </span>
          <h1 className="text-[18px] font-semibold tracking-tight text-neutral-950">
            Create statements
          </h1>
        </div>

        <div className="flex items-center gap-1.5 text-neutral-500">
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            title="Give feedback"
            aria-label="Give feedback"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100 hover:text-neutral-900"
          >
            <MessageSquare className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            title="Help"
            aria-label="Help"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100 hover:text-neutral-900"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => router.push('/')}
            title="Close"
            aria-label="Close Create statements"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col space-y-6 px-4 py-6 sm:px-8">
        {errorMsg && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12.5px] text-red-800"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-600 hover:text-red-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Filter & Balance Summary Row */}
        <section className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-40">
              <label
                htmlFor="stmt-date"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Statement date
              </label>
              <input
                id="stmt-date"
                type="date"
                value={statementDate}
                onChange={(e) => setStatementDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div className="w-52">
              <label
                htmlFor="stmt-type"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Statement type
              </label>
              <select
                id="stmt-type"
                value={statementType}
                onChange={(e) =>
                  setStatementType(e.target.value as StatementTypeOption)
                }
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
              >
                <option value="Balance Forward">Balance Forward</option>
                <option value="Open Item (Last 365 days)">Open Item (Last 365 days)</option>
                <option value="Transaction Statement">Transaction Statement</option>
              </select>
            </div>

            <div className="w-44">
              <label
                htmlFor="stmt-balance-status"
                className="mb-1.5 block text-[12px] font-medium text-neutral-700"
              >
                Customer balance status
              </label>
              <select
                id="stmt-balance-status"
                value={balanceStatus}
                onChange={(e) =>
                  setBalanceStatus(e.target.value as BalanceStatusOption)
                }
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
              >
                <option value="Open">Open</option>
                <option value="All">All</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            {statementType !== 'Open Item (Last 365 days)' && (
              <>
                <div className="w-40">
                  <label
                    htmlFor="stmt-start-date"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    Start date
                  </label>
                  <input
                    id="stmt-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-800 focus:outline-none"
                  />
                </div>

                <div className="w-40">
                  <label
                    htmlFor="stmt-end-date"
                    className="mb-1.5 block text-[12px] font-medium text-neutral-700"
                  >
                    End date
                  </label>
                  <input
                    id="stmt-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 tabular-nums focus:border-emerald-800 focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>

          <div className="ml-auto text-right">
            <div className="text-[11.5px] font-medium text-neutral-500 tabular-nums">
              Total balance from {selectedCustomers.length} customer
              {selectedCustomers.length === 1 ? '' : 's'}
            </div>
            <div className="mt-0.5 text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums">
              {formatMoney(totalSelectedBalance)}
            </div>
          </div>
        </section>

        {/* Recipients Table */}
        <section className="flex-1 overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  <th className="w-12 px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="Select all recipients"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded accent-emerald-800 cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3">Recipients</th>
                  <th className="px-4 py-3">Email Address</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {visibleCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-neutral-500">
                      <p className="text-[13.5px] font-medium text-neutral-800">
                        No customers match the &ldquo;{balanceStatus}&rdquo; balance filter.
                      </p>
                      <button
                        type="button"
                        onClick={() => setBalanceStatus('All')}
                        className="mt-2 text-[12.5px] font-medium text-blue-700 hover:underline"
                      >
                        Show all customers
                      </button>
                    </td>
                  </tr>
                ) : (
                  visibleCustomers.map((cust) => {
                    const checked = isRowSelected(cust.id);
                    const rowEmail = getRowEmail(cust.id, cust.email);
                    return (
                      <tr
                        key={cust.id}
                        className={`transition-colors hover:bg-neutral-50/70 ${
                          checked ? 'bg-emerald-50/20' : ''
                        }`}
                      >
                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Select ${cust.displayName}`}
                            checked={checked}
                            onChange={() => toggleRow(cust.id)}
                            className="h-4 w-4 rounded accent-emerald-800 cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3 font-medium text-neutral-900">
                          <button
                            type="button"
                            onClick={() => router.push(`/customers/${cust.id}`)}
                            className="text-left hover:text-blue-700 hover:underline"
                          >
                            {cust.displayName}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="email"
                            value={rowEmail}
                            onChange={(e) => {
                              setErrorMsg(null);
                              setEmailOverrides((prev) => ({
                                ...prev,
                                [cust.id]: e.target.value,
                              }));
                            }}
                            placeholder="Enter email address"
                            className="h-8 w-full max-w-sm rounded-lg border border-neutral-300 bg-white px-2.5 text-[13px] text-neutral-900 focus:border-emerald-800 focus:outline-none"
                          />
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-neutral-950 tabular-nums">
                          {formatMoney(cust.openBalance)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Footer Bar */}
      <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="text-[13px] font-medium text-blue-700 hover:underline"
        >
          Cancel
        </button>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (selectedCustomers.length === 0) {
                setErrorMsg('Select at least one customer recipient to preview.');
                return;
              }
              setPreviewOpen(true);
            }}
            className="text-[12.5px] font-medium text-neutral-600 hover:text-neutral-950"
          >
            Print or Preview
          </button>
          <button
            type="button"
            onClick={() => setLayoutCustomizeOpen(true)}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-600 hover:text-neutral-950"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-500" />
            <span>Customize</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleSave('saved', 'stay')}
            className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap"
          >
            Save
          </button>

          <div className="relative flex">
            <button
              type="button"
              onClick={() => handleSave('sent', 'close')}
              className="h-9 rounded-l-lg bg-emerald-900 px-4 text-[13px] font-medium text-white transition-colors hover:bg-emerald-950 whitespace-nowrap"
            >
              Save and send
            </button>
            <button
              type="button"
              aria-label="More save options"
              onClick={() => setSendMenuOpen((v) => !v)}
              className="flex h-9 items-center justify-center rounded-r-lg border-l border-emerald-800 bg-emerald-900 px-2.5 text-white transition-colors hover:bg-emerald-950"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {sendMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setSendMenuOpen(false)}
                />
                <div className="absolute bottom-11 right-0 z-30 w-44 rounded-lg border border-neutral-200 bg-white p-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setSendMenuOpen(false);
                      handleSave('sent', 'close');
                    }}
                    className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                  >
                    <span>Save and send</span>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSendMenuOpen(false);
                      handleSave('saved', 'close');
                    }}
                    className="flex w-full rounded px-2.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                  >
                    Save and close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSendMenuOpen(false);
                      handleSave('saved', 'new');
                    }}
                    className="flex w-full rounded px-2.5 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100"
                  >
                    Save and new
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Print or Preview Modal */}
      <AnimatePresence>
        {previewOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <div>
                  <h3 className="text-[15px] font-semibold text-neutral-950">
                    Statement Preview
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {statementType} · {startDate} to {endDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-neutral-900 px-3 text-[12.5px] font-medium text-white hover:bg-neutral-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-white">
                {selectedCustomers.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-neutral-200 bg-white p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between border-b border-neutral-100 pb-3">
                      <div>
                        <div className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                          Customer Statement
                        </div>
                        <div className="mt-0.5 text-[15px] font-semibold text-neutral-950">
                          {c.displayName}
                        </div>
                        <div className="text-xs text-neutral-500">
                          {getRowEmail(c.id, c.email) || 'No email provided'}
                        </div>
                      </div>
                      <div className="text-right text-xs text-neutral-500 tabular-nums">
                        <div>Date: {statementDate}</div>
                        <div className="mt-0.5 text-[14px] font-semibold text-neutral-950">
                          Total Due: {formatMoney(c.openBalance)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[12.5px] text-neutral-700">
                      <span>Statement Type: {statementType}</span>
                      <span className="tabular-nums">
                        Period: {startDate} – {endDate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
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
              className="relative z-10 w-full max-w-sm space-y-3 rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">Give feedback</h3>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Share notes on Create Statements..."
                className="h-24 w-full resize-none rounded-lg border border-neutral-200 p-2.5 text-[13px] focus:border-neutral-900 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded-lg border border-neutral-200 px-3 py-1.5 text-[12.5px] font-medium text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeedbackText('');
                    setFeedbackOpen(false);
                    showToast('Thanks for your feedback');
                  }}
                  className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                >
                  Submit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {helpOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHelpOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-sm space-y-3 rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Create Statements Guide
                </h3>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[12.5px] leading-relaxed text-neutral-600">
                Choose the statement type and customer balance status, check one or more
                recipients, verify email addresses inline, preview or print your batch, and
                click <strong>Save and send</strong>.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="rounded-lg bg-neutral-900 px-4 py-1.5 text-[12.5px] font-medium text-white"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CustomizeLayoutModal
        open={layoutCustomizeOpen}
        onClose={() => setLayoutCustomizeOpen(false)}
        docType="Statement"
        docNumber={statementType}
        recipientName={
          selectedCustomers.map((c) => c.displayName).join(', ') || 'Customer'
        }
        docDate={statementDate}
        dueDate={endDate}
        lines={selectedCustomers.map((c) => ({
          title: c.displayName,
          description: `${statementType} (${startDate} – ${endDate})`,
          qty: 1,
          rate: c.openBalance,
          amount: c.openBalance,
        }))}
        subtotal={totalSelectedBalance}
        total={totalSelectedBalance}
      />
    </div>
  );
}
