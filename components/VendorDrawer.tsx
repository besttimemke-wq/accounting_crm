'use client';

import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  Lock,
  Paperclip,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useWorkspace,
  type VendorRecord,
} from '@/components/WorkspaceContext';

export type VendorDrawerTab = 'contact' | 'address' | 'notes' | 'ach' | 'additional';

interface VendorDrawerProps {
  open: boolean;
  onClose: () => void;
  vendor?: VendorRecord | null;
  initialTab?: VendorDrawerTab;
  onSaved?: (saved: VendorRecord, closeAfter: boolean) => void;
}

const EXPENSE_CATEGORIES = [
  'Cost of Goods Sold',
  'Software & Hosting',
  'Office supplies & software',
  'Advertising & marketing',
  'Contract labor',
  'Utilities & telecom',
  'Building & land rent',
];

const VENDOR_TERMS = [
  'Due on receipt',
  'Net 15',
  'Net 30',
  'Net 60',
];

function createInitialFormState(vendor?: VendorRecord | null) {
  return {
    title: vendor?.title || '',
    firstName: vendor?.firstName || '',
    middleName: vendor?.middleName || '',
    lastName: vendor?.lastName || '',
    suffix: vendor?.suffix || '',
    companyName: vendor?.companyName || '',
    displayName: vendor?.displayName || '',
    email: vendor?.email || '',
    phone: vendor?.phone || '',
    cc: vendor?.cc || '',
    bcc: vendor?.bcc || '',
    mobile: vendor?.mobile || '',
    fax: vendor?.fax || '',
    other: vendor?.other || '',
    website: vendor?.website || '',
    printOnCheckName: vendor?.printOnCheckName || '',
    street1: vendor?.street1 || '',
    street2: vendor?.street2 || '',
    city: vendor?.city || '',
    state: vendor?.state || '',
    zip: vendor?.zip || '',
    country: vendor?.country || '',
    notes: vendor?.notes || '',
    attachments: vendor?.attachments || [],
    bankAccountNo: vendor?.bankAccountNo || '',
    routingNo: vendor?.routingNo || '',
    taxId: vendor?.taxId || '',
    terms: vendor?.terms || '',
    accountNo: vendor?.accountNo || '',
    defaultExpenseCategory: vendor?.defaultExpenseCategory || '',
    track1099: vendor?.track1099 || false,
    openingBalance: vendor?.openingBalance ? String(vendor.openingBalance) : '',
    asOfDate: vendor?.asOfDate || '2026-12-13',
  };
}

export default function VendorDrawer({
  open,
  onClose,
  vendor = null,
  initialTab = 'contact',
  onSaved,
}: VendorDrawerProps) {
  const { saveVendor, showToast } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<VendorDrawerTab>(initialTab);
  const [form, setForm] = useState(() => createInitialFormState(vendor));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);

  const updateField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setErrorMsg(null);
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'companyName' && !prev.displayName.trim()) {
        next.displayName = String(value);
      }
      if (key === 'displayName' && !prev.printOnCheckName.trim()) {
        next.printOnCheckName = String(value);
      }
      return next;
    });
  };

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const added = Array.from(fileList).map((f, idx) => ({
      id: `vatt-${Date.now()}-${idx}`,
      name: f.name,
      sizeLabel:
        f.size > 1024 * 1024
          ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setForm((prev) => ({
      ...prev,
      attachments: [...prev.attachments, ...added],
    }));
    showToast(`Attached ${added.length} file${added.length === 1 ? '' : 's'}`);
    e.target.value = '';
  };

  const handleSave = (mode: 'close' | 'new' | 'stay') => {
    const resolvedDisplay =
      form.displayName.trim() ||
      form.companyName.trim() ||
      [form.firstName, form.lastName].filter(Boolean).join(' ').trim();

    if (!resolvedDisplay) {
      setActiveTab('contact');
      setErrorMsg('Vendor display name or company name is required.');
      return;
    }

    const parsedOpening = parseFloat(form.openingBalance) || 0;

    const saved = saveVendor({
      id: vendor?.id,
      title: form.title.trim(),
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim(),
      lastName: form.lastName.trim(),
      suffix: form.suffix.trim(),
      companyName: form.companyName.trim(),
      displayName: resolvedDisplay,
      email: form.email.trim(),
      phone: form.phone.trim(),
      cc: form.cc.trim(),
      bcc: form.bcc.trim(),
      mobile: form.mobile.trim(),
      fax: form.fax.trim(),
      other: form.other.trim(),
      website: form.website.trim(),
      printOnCheckName: form.printOnCheckName.trim() || resolvedDisplay,
      street1: form.street1.trim(),
      street2: form.street2.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      zip: form.zip.trim(),
      country: form.country.trim(),
      notes: form.notes.trim(),
      attachments: form.attachments,
      bankAccountNo: form.bankAccountNo.trim(),
      routingNo: form.routingNo.trim(),
      taxId: form.taxId.trim(),
      terms: form.terms,
      accountNo: form.accountNo.trim(),
      defaultExpenseCategory: form.defaultExpenseCategory,
      track1099: form.track1099,
      openingBalance: parsedOpening,
      asOfDate: form.asOfDate,
      openBalance: vendor ? vendor.openBalance : parsedOpening,
      overdueBalance: vendor ? vendor.overdueBalance : 0,
      status: vendor?.status || 'Active',
    });

    if (onSaved) {
      onSaved(saved, mode === 'close');
    }

    if (mode === 'new') {
      setForm(createInitialFormState(null));
      setActiveTab('contact');
    } else if (mode === 'close') {
      onClose();
    }
  };

  const fullAddressPreview = [
    form.street1,
    form.street2,
    [form.city, form.state, form.zip].filter(Boolean).join(', '),
    form.country,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            aria-label="Vendor drawer"
            className="relative z-10 flex h-full w-full max-w-[660px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4">
              <h2 className="text-[18px] font-semibold text-neutral-950">
                {vendor ? `Edit ${vendor.displayName}` : 'Vendor'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="flex overflow-x-auto border-b border-neutral-200 bg-white px-6">
              {(
                [
                  { id: 'contact', label: 'Contact' },
                  { id: 'address', label: 'Address' },
                  { id: 'notes', label: 'Notes & Attachments' },
                  { id: 'ach', label: 'Bill Pay ACH info' },
                  { id: 'additional', label: 'Additional info' },
                ] as { id: VendorDrawerTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap border-b-2 px-3 py-3 text-[13px] font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'border-emerald-700 font-semibold text-emerald-800'
                      : 'border-transparent text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto bg-white p-6 space-y-6">
              {errorMsg && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-800">
                  {errorMsg}
                </div>
              )}

              {/* 1. CONTACT TAB */}
              {activeTab === 'contact' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-[14px] font-semibold text-neutral-950">
                      Name and contact
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Title</label>
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) => updateField('title', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-2.5 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="text-[12px] font-medium text-neutral-600">First name</label>
                      <input
                        type="text"
                        value={form.firstName}
                        onChange={(e) => updateField('firstName', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-2.5 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Middle</label>
                      <input
                        type="text"
                        value={form.middleName}
                        onChange={(e) => updateField('middleName', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-2.5 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Last name</label>
                      <input
                        type="text"
                        value={form.lastName}
                        onChange={(e) => updateField('lastName', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-2.5 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Company name</label>
                      <input
                        type="text"
                        value={form.companyName}
                        onChange={(e) => updateField('companyName', e.target.value)}
                        placeholder="e.g. Microsoft"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">
                        Vendor display name <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.displayName}
                        onChange={(e) => updateField('displayName', e.target.value)}
                        placeholder="Required display name"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Email</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="ap@vendor.com"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Phone number</label>
                      <input
                        type="text"
                        value={form.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        placeholder="(555) 123-4567"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Mobile number</label>
                      <input
                        type="text"
                        value={form.mobile}
                        onChange={(e) => updateField('mobile', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Fax</label>
                      <input
                        type="text"
                        value={form.fax}
                        onChange={(e) => updateField('fax', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Website</label>
                      <input
                        type="text"
                        value={form.website}
                        onChange={(e) => updateField('website', e.target.value)}
                        placeholder="https://"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">
                        Name to print on checks
                      </label>
                      <input
                        type="text"
                        value={form.printOnCheckName}
                        onChange={(e) => updateField('printOnCheckName', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 2. ADDRESS TAB */}
              {activeTab === 'address' && (
                <div className="space-y-4">
                  <h3 className="text-[14px] font-semibold text-neutral-950">Address</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Street address 1</label>
                      <input
                        type="text"
                        value={form.street1}
                        onChange={(e) => updateField('street1', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Street address 2</label>
                      <input
                        type="text"
                        value={form.street2}
                        onChange={(e) => updateField('street2', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">City</label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => updateField('city', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">State</label>
                      <input
                        type="text"
                        value={form.state}
                        onChange={(e) => updateField('state', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">ZIP code</label>
                      <input
                        type="text"
                        value={form.zip}
                        onChange={(e) => updateField('zip', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Country</label>
                      <input
                        type="text"
                        value={form.country}
                        onChange={(e) => updateField('country', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border border-neutral-200 bg-white p-3.5">
                    <div className="text-[11.5px] font-semibold uppercase tracking-wide text-neutral-500">
                      Address preview
                    </div>
                    <pre className="mt-1.5 whitespace-pre-wrap font-sans text-[13px] text-neutral-800">
                      {fullAddressPreview || 'No street address entered'}
                    </pre>
                  </div>
                </div>
              )}

              {/* 3. NOTES & ATTACHMENTS TAB */}
              {activeTab === 'notes' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-neutral-950">Notes</label>
                    <textarea
                      value={form.notes}
                      onChange={(e) => updateField('notes', e.target.value)}
                      placeholder="Add internal vendor notes, contract terms, or account instructions..."
                      className="min-h-[110px] rounded-lg border border-neutral-300 bg-white p-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-[13px] font-semibold text-neutral-950">Attachments</div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      onChange={handleAttachFiles}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-6 text-center transition-colors hover:border-emerald-700"
                    >
                      <Paperclip className="mb-1.5 h-4 w-4 text-neutral-500" />
                      <span className="text-[13px] font-medium text-neutral-800">
                        Add attachment
                      </span>
                      <span className="text-[11.5px] text-neutral-500">
                        Max file size: 20 MB (W-9, contracts, rate sheets)
                      </span>
                    </button>

                    {form.attachments.length > 0 && (
                      <ul className="divide-y divide-neutral-100 rounded-lg border border-neutral-200 bg-white">
                        {form.attachments.map((att) => (
                          <li
                            key={att.id}
                            className="flex items-center justify-between px-3 py-2 text-[12.5px]"
                          >
                            <span className="truncate font-medium text-neutral-800">
                              {att.name}{' '}
                              <span className="text-neutral-400">({att.sizeLabel})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  attachments: prev.attachments.filter((a) => a.id !== att.id),
                                }))
                              }
                              className="text-neutral-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* 4. BILL PAY ACH INFO TAB */}
              {activeTab === 'ach' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-2.5 rounded-lg border border-neutral-200 bg-white p-3.5 text-[12.5px] text-neutral-700">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>
                      Enter ACH banking details for direct vendor bill payments. Account numbers are
                      masked on summary views.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">
                        Bank account number
                      </label>
                      <input
                        type="text"
                        value={form.bankAccountNo}
                        onChange={(e) => updateField('bankAccountNo', e.target.value)}
                        placeholder="e.g. 9876543210"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">
                        Routing number
                      </label>
                      <input
                        type="text"
                        value={form.routingNo}
                        onChange={(e) => updateField('routingNo', e.target.value)}
                        placeholder="9-digit ABA routing"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 5. ADDITIONAL INFO TAB */}
              {activeTab === 'additional' && (
                <div className="space-y-4">
                  <h3 className="text-[14px] font-semibold text-neutral-950">
                    Taxes, payments &amp; accounting
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">
                        Business ID No. / SSN
                      </label>
                      <input
                        type="text"
                        value={form.taxId}
                        onChange={(e) => updateField('taxId', e.target.value)}
                        placeholder="EIN or SSN"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Terms</label>
                      <select
                        value={form.terms}
                        onChange={(e) => updateField('terms', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      >
                        <option value="">Select terms</option>
                        {VENDOR_TERMS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">Account no.</label>
                      <input
                        type="text"
                        value={form.accountNo}
                        onChange={(e) => updateField('accountNo', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">
                        Default expense category
                      </label>
                      <select
                        value={form.defaultExpenseCategory}
                        onChange={(e) => updateField('defaultExpenseCategory', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                      >
                        <option value="">Choose expense category</option>
                        {EXPENSE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">
                        Opening balance
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={form.openingBalance}
                        onChange={(e) => updateField('openingBalance', e.target.value)}
                        placeholder="0.00"
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-neutral-600">as of</label>
                      <input
                        type="date"
                        value={form.asOfDate}
                        onChange={(e) => updateField('asOfDate', e.target.value)}
                        className="h-9 rounded border border-neutral-300 bg-white px-3 text-[13px] tabular-nums focus:border-emerald-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[13px] text-neutral-800">
                    <input
                      type="checkbox"
                      checked={form.track1099}
                      onChange={(e) => updateField('track1099', e.target.checked)}
                      className="h-4 w-4 accent-emerald-700"
                    />
                    <span>Track payments for 1099</span>
                  </label>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-neutral-300 bg-white px-4 py-1.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Cancel
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSave('stay')}
                  className="rounded border border-neutral-300 bg-white px-4 py-1.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Save
                </button>

                <div className="relative inline-flex rounded bg-emerald-700 text-white">
                  <button
                    type="button"
                    onClick={() => handleSave('close')}
                    className="rounded-l px-4 py-1.5 text-[13px] font-semibold hover:bg-emerald-800"
                  >
                    Save and close
                  </button>
                  <button
                    type="button"
                    onClick={() => setSaveMenuOpen((o) => !o)}
                    aria-label="More save options"
                    className="rounded-r border-l border-emerald-600 px-2.5 py-1.5 hover:bg-emerald-800"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {saveMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setSaveMenuOpen(false)}
                      />
                      <div className="absolute bottom-11 right-0 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 text-neutral-800 shadow-xl">
                        <button
                          type="button"
                          onClick={() => {
                            setSaveMenuOpen(false);
                            handleSave('close');
                          }}
                          className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                        >
                          Save and close
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSaveMenuOpen(false);
                            handleSave('new');
                          }}
                          className="flex w-full px-3.5 py-2 text-left text-[13px] hover:bg-neutral-50"
                        >
                          Save and new
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
