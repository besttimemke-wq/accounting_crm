'use client';

import React, { useState } from 'react';
import {
  X,
  Star,
  ArrowUpRight,
  CheckCircle2,
  Link2,
  Mail,
  Phone,
  Copy,
  Check,
  Send,
  Clock,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  WIDGET_CATALOG,
  ACTION_CATALOG,
  ACTION_GROUPS,
  type RegisterEntry,
} from '@/lib/dashboard-data';
import { useWorkspace } from '@/components/WorkspaceContext';

/* ============================================================================
   1. CUSTOMIZE WIDGETS SLIDE-OVER PANEL
   ============================================================================ */
interface CustomizePanelProps {
  open: boolean;
  enabledWidgets: Record<string, boolean>;
  onClose: () => void;
  onSave: (next: Record<string, boolean>) => void;
}

function CustomizePanelBody({
  initialWidgets,
  onClose,
  onSave,
}: {
  initialWidgets: Record<string, boolean>;
  onClose: () => void;
  onSave: (next: Record<string, boolean>) => void;
}) {
  const [draft, setDraft] = useState<Record<string, boolean>>(initialWidgets);

  const operationalItems = WIDGET_CATALOG.filter((w) => w.category === 'operational');
  const allWidgetItems = WIDGET_CATALOG.filter((w) => w.category === 'widget');

  const toggleItem = (id: string) => {
    setDraft((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Customize dashboard widgets"
      className="relative z-10 flex h-full w-full max-w-[360px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
        <h2 className="text-[15px] font-semibold text-neutral-950">
          Select widgets for your dashboard
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close customize panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        <div>
          <h3 className="mb-2.5 text-xs font-semibold text-neutral-500">Operational</h3>
          <div className="space-y-1">
            {operationalItems.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-[13px] text-neutral-800 transition-colors hover:bg-neutral-50"
              >
                <input
                  type="checkbox"
                  checked={!!draft[item.id]}
                  onChange={() => toggleItem(item.id)}
                  className="h-4 w-4 rounded border-neutral-300 accent-neutral-900 cursor-pointer"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-2.5 text-xs font-semibold text-neutral-500">All widgets</h3>
          <div className="space-y-1">
            {allWidgetItems.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-[13px] text-neutral-800 transition-colors hover:bg-neutral-50"
              >
                <input
                  type="checkbox"
                  checked={!!draft[item.id]}
                  onChange={() => toggleItem(item.id)}
                  className="h-4 w-4 rounded border-neutral-300 accent-neutral-900 cursor-pointer"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onSave(draft);
            onClose();
          }}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
        >
          Save
        </button>
      </div>
    </motion.aside>
  );
}

export function CustomizePanel({
  open,
  enabledWidgets,
  onClose,
  onSave,
}: CustomizePanelProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
          />
          <CustomizePanelBody
            initialWidgets={enabledWidgets}
            onClose={onClose}
            onSave={onSave}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
   2. CREATE ACTIONS (SEE ALL) SLIDE-OVER PANEL
   ============================================================================ */
interface CreateActionsPanelProps {
  open: boolean;
  favoriteActionIds: string[];
  onClose: () => void;
  onSaveFavorites: (ids: string[]) => void;
  onSelectAction: (actionLabel: string, actionId: string) => void;
}

function CreateActionsPanelBody({
  initialFavorites,
  onClose,
  onSaveFavorites,
  onSelectAction,
}: {
  initialFavorites: string[];
  onClose: () => void;
  onSaveFavorites: (ids: string[]) => void;
  onSelectAction: (actionLabel: string, actionId: string) => void;
}) {
  const [draftFavorites, setDraftFavorites] = useState<string[]>(initialFavorites);

  const toggleFavorite = (id: string) => {
    setDraftFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const favoriteItems = ACTION_CATALOG.filter((item) => draftFavorites.includes(item.id));

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label="All create actions"
      className="relative z-10 flex h-full w-full max-w-[360px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
        <div>
          <h2 className="text-[15px] font-semibold text-neutral-950">Create actions</h2>
          <p className="text-xs text-neutral-500">Star actions to pin them to your quick bar.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close actions panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {/* Favorites */}
        <div>
          <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
            Favorites
          </h3>
          {favoriteItems.length === 0 ? (
            <p className="py-2 text-xs text-neutral-400">
              Click the star next to any action below to pin it.
            </p>
          ) : (
            <div className="space-y-0.5">
              {favoriteItems.map((item) => (
                <div
                  key={`fav-${item.id}`}
                  className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-neutral-50"
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      aria-label={`Unstar ${item.label}`}
                      className="text-amber-500 hover:scale-110 transition-transform"
                    >
                      <Star className="h-4 w-4 fill-amber-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAction(item.label, item.id);
                        onClose();
                      }}
                      className="text-left text-[13px] font-medium text-neutral-900 hover:underline"
                    >
                      {item.label}
                    </button>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Grouped Catalog */}
        {ACTION_GROUPS.map((groupName) => {
          const items = ACTION_CATALOG.filter((item) => item.group === groupName);
          return (
            <div key={groupName} className="border-t border-neutral-100 pt-4">
              <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                {groupName}
              </h3>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const isFav = draftFavorites.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-neutral-50"
                    >
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(item.id)}
                          aria-label={isFav ? `Unstar ${item.label}` : `Star ${item.label}`}
                          className={`transition-colors ${
                            isFav ? 'text-amber-500' : 'text-neutral-300 hover:text-neutral-500'
                          }`}
                        >
                          <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectAction(item.label, item.id);
                            onClose();
                          }}
                          className="text-left text-[13px] text-neutral-800 hover:text-neutral-950 hover:underline"
                        >
                          {item.label}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onSaveFavorites(draftFavorites);
            onClose();
          }}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
        >
          Save
        </button>
      </div>
    </motion.aside>
  );
}

export function CreateActionsPanel({
  open,
  favoriteActionIds,
  onClose,
  onSaveFavorites,
  onSelectAction,
}: CreateActionsPanelProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
          />
          <CreateActionsPanelBody
            initialFavorites={favoriteActionIds}
            onClose={onClose}
            onSaveFavorites={onSaveFavorites}
            onSelectAction={onSelectAction}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
   3. QUICK ACTION ENTRY MODAL (FOR ANY ACTION BUTTON)
   ============================================================================ */
interface QuickActionModalProps {
  action: { id: string; label: string } | null;
  onClose: () => void;
  onSubmitEntry: (payload: {
    actionId: string;
    title: string;
    amount: number;
    category: string;
  }) => void;
}

function QuickActionModalBody({
  action,
  onClose,
  onSubmitEntry,
}: {
  action: { id: string; label: string };
  onClose: () => void;
  onSubmitEntry: (payload: {
    actionId: string;
    title: string;
    amount: number;
    category: string;
  }) => void;
}) {
  const isExpense =
    action.id.includes('expense') ||
    action.id.includes('bill') ||
    action.id.includes('check');

  const [title, setTitle] = useState(action.label);
  const [amount, setAmount] = useState(isExpense ? '15.00' : '45.00');
  const [category, setCategory] = useState(
    isExpense ? 'Cost of goods sold' : 'Customer invoice'
  );
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, parseFloat(amount) || 0);
    onSubmitEntry({
      actionId: action.id,
      title: title.trim() || action.label,
      amount: numericAmount,
      category,
    });
    setSubmitted(true);
    setTimeout(() => {
      onClose();
    }, 650);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.16 }}
      className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl"
    >
      <div className="flex items-start justify-between pb-4">
        <div>
          <p className="text-[11px] font-medium text-neutral-500">Quick action</p>
          <h3 className="text-lg font-semibold text-neutral-950">{action.label}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {submitted ? (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-600" />
          <p className="text-sm font-medium text-neutral-900">Recorded to ledger</p>
          <p className="mt-1 text-xs text-neutral-500">
            Dashboard widgets updated automatically.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-700">
              Description / Counterparty
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Amount (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Account / Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
              >
                <option value="Customer invoice">Customer invoice</option>
                <option value="Sales revenue">Sales revenue</option>
                <option value="Bank deposit">Bank deposit</option>
                <option value="Cost of goods sold">Cost of goods sold</option>
                <option value="Operating expense">Operating expense</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-neutral-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-neutral-800"
            >
              Save entry
            </button>
          </div>
        </form>
      )}
    </motion.div>
  );
}

function PaymentLinkModalBody({
  action,
  onClose,
}: {
  action: { id: string; label: string };
  onClose: () => void;
}) {
  const { customers, paymentLinks, recordPaymentLink, showToast } = useWorkspace();

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [title, setTitle] = useState('Invoice Payment');
  const [amount, setAmount] = useState('45.00');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'now' | 'schedule'>('now');
  const [scheduledDate, setScheduledDate] = useState('2026-12-14');
  const [scheduledTime, setScheduledTime] = useState('09:00');
  const [messageNote, setMessageNote] = useState('');

  const [generatedLink, setGeneratedLink] = useState<{
    stripeLinkId: string;
    url: string;
    mode: string;
    notice?: string;
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    url: string;
    status: 'Sent' | 'Scheduled';
    recipient: string;
  } | null>(null);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;

  const handleCustomerPick = (id: string) => {
    setSelectedCustomerId(id);
    setErrorMsg(null);
    const match = customers.find((c) => c.id === id);
    if (match) {
      if (match.email) setRecipientEmail(match.email);
      if (match.phone || match.mobile) setRecipientPhone(match.mobile || match.phone);
      if (match.openBalance > 0) setAmount(match.openBalance.toFixed(2));
      setTitle(`Payment for ${match.displayName}`);
    }
  };

  const requestStripeLink = async () => {
    const numericAmount = parseFloat(amount);
    if (!title.trim()) {
      setErrorMsg('Enter a payment title or description.');
      return null;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 0.5) {
      setErrorMsg('Enter an amount of at least $0.50.');
      return null;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/stripe/payment-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          amount: numericAmount,
          customerName: selectedCustomer?.displayName || '',
          customerEmail: recipientEmail.trim(),
          customerPhone: recipientPhone.trim(),
          deliveryMode,
          scheduledAt:
            deliveryMode === 'schedule' ? `${scheduledDate} ${scheduledTime}` : '',
        }),
      });
      const data = (await res.json()) as {
        stripeLinkId?: string;
        url?: string;
        mode?: string;
        notice?: string;
        error?: string;
      };
      if (!res.ok || !data.url || !data.stripeLinkId) {
        setErrorMsg(data.error || 'Unable to generate Stripe payment link.');
        return null;
      }
      const nextLink = {
        stripeLinkId: data.stripeLinkId,
        url: data.url,
        mode: data.mode || 'workspace',
        notice: data.notice,
      };
      setGeneratedLink(nextLink);
      return nextLink;
    } catch {
      setErrorMsg('Network error contacting Stripe link service.');
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async (urlToCopy: string) => {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      showToast('Stripe payment link copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Copy failed — copy URL manually');
    }
  };

  const handleSendOrSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailTrim = recipientEmail.trim();
    const phoneTrim = recipientPhone.trim();
    if (!emailTrim && !phoneTrim) {
      setErrorMsg('Attach an email address or phone number to send this payment link.');
      return;
    }
    if (deliveryMode === 'schedule' && (!scheduledDate || !scheduledTime)) {
      setErrorMsg('Choose both a date and time for scheduled delivery.');
      return;
    }

    const linkData = generatedLink || (await requestStripeLink());
    if (!linkData) return;

    const numericAmount = Math.max(0.5, parseFloat(amount) || 0);
    const scheduledLabel =
      deliveryMode === 'schedule' ? `${scheduledDate} ${scheduledTime}` : '';

    recordPaymentLink({
      stripeLinkId: linkData.stripeLinkId,
      url: linkData.url,
      title: title.trim(),
      amount: numericAmount,
      customerName: selectedCustomer?.displayName || emailTrim || phoneTrim,
      recipientEmail: emailTrim,
      recipientPhone: phoneTrim,
      deliveryMode,
      scheduledAt: scheduledLabel,
      status: deliveryMode === 'schedule' ? 'Scheduled' : 'Sent',
    });

    const recipientLabel = [emailTrim, phoneTrim].filter(Boolean).join(' · ');
    setSubmittedRecord({
      url: linkData.url,
      status: deliveryMode === 'schedule' ? 'Scheduled' : 'Sent',
      recipient: recipientLabel,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.16 }}
      className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
            Stripe Payment Link
          </p>
          <h3 className="mt-0.5 text-lg font-semibold text-neutral-950">
            {action.id === 'get-paid-online' ? 'Request payment via Stripe' : 'Create & send payment link'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {submittedRecord ? (
        <div className="py-5 space-y-4">
          <div className="flex flex-col items-center text-center">
            <CheckCircle2 className="mb-2 h-9 w-9 text-emerald-600" />
            <h4 className="text-[15px] font-semibold text-neutral-950">
              {submittedRecord.status === 'Scheduled'
                ? 'Payment link scheduled'
                : 'Stripe payment link sent'}
            </h4>
            <p className="mt-1 text-[12.5px] text-neutral-600">
              {submittedRecord.status === 'Scheduled'
                ? `Scheduled for ${scheduledDate} at ${scheduledTime} to ${submittedRecord.recipient}`
                : `Dispatched to ${submittedRecord.recipient}`}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2.5">
            <span className="truncate font-mono text-[12px] text-neutral-800">
              {submittedRecord.url}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(submittedRecord.url)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-neutral-800 hover:bg-neutral-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-neutral-800"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSendOrSchedule} className="mt-4 space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Customer Selector */}
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-700">
              Customer (optional)
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleCustomerPick(e.target.value)}
              className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
            >
              <option value="">Select existing customer or enter manually</option>
              {customers
                .filter((c) => c.status === 'Active')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayName}
                    {c.openBalance > 0 ? ` ($${c.openBalance.toFixed(2)} open)` : ''}
                  </option>
                ))}
            </select>
          </div>

          {/* Item & Amount */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-neutral-700">
                Payment description
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setGeneratedLink(null);
                }}
                placeholder="e.g. Retainer Deposit"
                className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-700">
                Amount (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.50"
                required
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setGeneratedLink(null);
                }}
                className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Recipient Email & Phone */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                <Mail className="h-3.5 w-3.5 text-neutral-400" />
                <span>Email address</span>
              </label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => {
                  setErrorMsg(null);
                  setRecipientEmail(e.target.value);
                }}
                placeholder="client@company.com"
                className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                <Phone className="h-3.5 w-3.5 text-neutral-400" />
                <span>Phone number (SMS)</span>
              </label>
              <input
                type="tel"
                value={recipientPhone}
                onChange={(e) => {
                  setErrorMsg(null);
                  setRecipientPhone(e.target.value);
                }}
                placeholder="+1 (555) 012-3456"
                className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Stripe Payment Link Generator Bar */}
          <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-neutral-800">
                <Link2 className="h-3.5 w-3.5 text-neutral-500" />
                <span>Stripe Checkout Link</span>
              </div>
              <button
                type="button"
                disabled={isGenerating}
                onClick={requestStripeLink}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 text-[11.5px] font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Calling Stripe...</span>
                  </>
                ) : (
                  <span>{generatedLink ? 'Regenerate link' : 'Generate Stripe link'}</span>
                )}
              </button>
            </div>

            {generatedLink ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5">
                  <span className="truncate font-mono text-[11.5px] text-neutral-800">
                    {generatedLink.url}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(generatedLink.url)}
                    className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-blue-700 hover:underline"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                {generatedLink.notice && (
                  <p className="text-[11px] text-neutral-500">{generatedLink.notice}</p>
                )}
              </div>
            ) : (
              <p className="text-[11.5px] text-neutral-500">
                Calls Stripe to mint a checkout link automatically on send, or click Generate Stripe
                link to preview it first.
              </p>
            )}
          </div>

          {/* Send Now vs Schedule Selector */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-neutral-700">Delivery timing</label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-neutral-100 p-1">
              <button
                type="button"
                onClick={() => setDeliveryMode('now')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-[12.5px] font-medium transition-colors ${
                  deliveryMode === 'now'
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send now</span>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMode('schedule')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-[12.5px] font-medium transition-colors ${
                  deliveryMode === 'schedule'
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Schedule</span>
              </button>
            </div>

            {deliveryMode === 'schedule' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-600">
                    Send date
                  </label>
                  <input
                    type="date"
                    required
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[12.5px] tabular-nums focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-600">
                    Send time
                  </label>
                  <input
                    type="time"
                    required
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[12.5px] tabular-nums focus:border-neutral-900 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-700">
              Note to recipient (optional)
            </label>
            <input
              type="text"
              value={messageNote}
              onChange={(e) => setMessageNote(e.target.value)}
              placeholder="Thank you for your business — pay securely via Stripe."
              className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[12.5px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          {paymentLinks.length > 0 && (
            <div className="border-t border-neutral-100 pt-2.5 text-[11.5px] text-neutral-500">
              Last link: <span className="font-medium text-neutral-800">{paymentLinks[0].title}</span>{' '}
              ({paymentLinks[0].status})
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-[13px] font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              {deliveryMode === 'schedule' ? (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  <span>Schedule send</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Send now</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </motion.div>
  );
}

export function QuickActionModal({
  action,
  onClose,
  onSubmitEntry,
}: QuickActionModalProps) {
  const isPaymentLinkAction =
    action?.id === 'create-payment-link' || action?.id === 'get-paid-online';

  return (
    <AnimatePresence>
      {action && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30"
          />
          {isPaymentLinkAction ? (
            <PaymentLinkModalBody key={action.id} action={action} onClose={onClose} />
          ) : (
            <QuickActionModalBody
              key={action.id}
              action={action}
              onClose={onClose}
              onSubmitEntry={onSubmitEntry}
            />
          )}
        </div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
   4. REGISTER / WIDGET DETAIL INSPECTOR DRAWER
   ============================================================================ */
export type DetailInspectorType =
  | null
  | 'registers'
  | 'profit-loss'
  | 'spending'
  | 'cash-flow'
  | 'payments';

interface DetailInspectorDrawerProps {
  detailType: DetailInspectorType;
  entries: RegisterEntry[];
  onClose: () => void;
  onTriggerAction: (label: string, id: string) => void;
}

export function DetailInspectorDrawer({
  detailType,
  entries,
  onClose,
  onTriggerAction,
}: DetailInspectorDrawerProps) {
  const titles: Record<Exclude<DetailInspectorType, null>, { title: string; subtitle: string }> = {
    registers: {
      title: 'Bank & Cash Registers',
      subtitle: 'Recent ledger movements across connected accounts.',
    },
    'profit-loss': {
      title: 'Profit & Loss Breakdown',
      subtitle: 'Income versus operating and COGS expenses.',
    },
    spending: {
      title: 'Spending Breakdown',
      subtitle: 'Categorized expenses over the selected window.',
    },
    'cash-flow': {
      title: 'Cash Flow Drivers',
      subtitle: 'Net cash inflows and outflows impacting today’s balance.',
    },
    payments: {
      title: 'Activate Online Payments',
      subtitle: 'Accept card and ACH transfers directly on invoices.',
    },
  };

  return (
    <AnimatePresence>
      {detailType && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-neutral-200 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-semibold text-neutral-950">
                  {titles[detailType].title}
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">{titles[detailType].subtitle}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close detail view"
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {detailType === 'payments' ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                    <h4 className="text-[13px] font-semibold text-neutral-900">
                      Instant payment links &amp; ACH
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                      Enable digital checkout on customer invoices to convert pending receivables
                      into deposited funds automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTriggerAction('Create payment link', 'create-payment-link');
                    }}
                    className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-neutral-800"
                  >
                    Create first payment link
                  </button>
                </div>
              ) : (
                <>
                  <div className="overflow-hidden rounded-xl border border-neutral-200">
                    <table className="w-full border-collapse text-left text-[12.5px]">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold text-neutral-500">
                          <th className="px-3.5 py-2.5">Description</th>
                          <th className="px-3.5 py-2.5">Date</th>
                          <th className="px-3.5 py-2.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {entries.map((entry) => (
                          <tr key={entry.id} className="hover:bg-neutral-50/60">
                            <td className="px-3.5 py-2.5">
                              <div className="font-medium text-neutral-900">{entry.description}</div>
                              <div className="text-[11px] text-neutral-500">{entry.category}</div>
                            </td>
                            <td className="px-3.5 py-2.5 text-neutral-500 tabular-nums whitespace-nowrap">
                              {entry.date}
                            </td>
                            <td
                              className={`px-3.5 py-2.5 text-right font-medium tabular-nums whitespace-nowrap ${
                                entry.amount < 0 ? 'text-red-600' : 'text-emerald-700'
                              }`}
                            >
                              {entry.amount < 0
                                ? `-$${Math.abs(entry.amount).toFixed(2)}`
                                : `+$${entry.amount.toFixed(2)}`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTriggerAction('Record expense', 'record-expense');
                      }}
                      className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      Record expense
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTriggerAction('Add bank deposit', 'add-bank-deposit');
                      }}
                      className="flex-1 rounded-lg bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800"
                    >
                      Add deposit
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
