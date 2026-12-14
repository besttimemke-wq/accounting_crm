'use client';

import React, { useState, useRef } from 'react';
import {
  Contact,
  MessageSquare,
  MapPin,
  FileText,
  CreditCard,
  Info,
  X,
  Paperclip,
  Shield,
  Plus,
  AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { CustomerRecord } from '@/components/WorkspaceContext';

export type CustomerDrawerSection =
  | 'contact'
  | 'communication'
  | 'addresses'
  | 'notes'
  | 'payments'
  | 'additional';

interface CustomerDrawerProps {
  open: boolean;
  initialCustomer?: CustomerRecord | null;
  initialSection?: CustomerDrawerSection;
  onClose: () => void;
  onSave: (
    payload: Omit<CustomerRecord, 'id' | 'createdAt'> & { id?: string }
  ) => CustomerRecord;
}

const SECTION_TABS: {
  id: CustomerDrawerSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'contact', label: 'Name and contact', icon: Contact },
  { id: 'communication', label: 'Communication permissions', icon: MessageSquare },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'notes', label: 'Notes and attachments', icon: FileText },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'additional', label: 'Additional info', icon: Info },
];

function CustomerDrawerBody({
  initialCustomer,
  initialSection,
  onClose,
  onSave,
}: {
  initialCustomer?: CustomerRecord | null;
  initialSection: CustomerDrawerSection;
  onClose: () => void;
  onSave: (
    payload: Omit<CustomerRecord, 'id' | 'createdAt'> & { id?: string }
  ) => CustomerRecord;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [section, setSection] = useState<CustomerDrawerSection>(initialSection);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showAddressPreview, setShowAddressPreview] = useState(false);

  const [title, setTitle] = useState(initialCustomer?.title ?? '');
  const [firstName, setFirstName] = useState(initialCustomer?.firstName ?? '');
  const [middleName, setMiddleName] = useState(initialCustomer?.middleName ?? '');
  const [lastName, setLastName] = useState(initialCustomer?.lastName ?? '');
  const [suffix, setSuffix] = useState(initialCustomer?.suffix ?? '');
  const [companyName, setCompanyName] = useState(initialCustomer?.companyName ?? '');
  const [displayName, setDisplayName] = useState(initialCustomer?.displayName ?? '');
  const [email, setEmail] = useState(initialCustomer?.email ?? '');
  const [phone, setPhone] = useState(initialCustomer?.phone ?? '');
  const [cc, setCc] = useState(initialCustomer?.cc ?? '');
  const [bcc, setBcc] = useState(initialCustomer?.bcc ?? '');
  const [mobile, setMobile] = useState(initialCustomer?.mobile ?? '');
  const [fax, setFax] = useState(initialCustomer?.fax ?? '');
  const [other, setOther] = useState(initialCustomer?.other ?? '');
  const [website, setWebsite] = useState(initialCustomer?.website ?? '');
  const [printOnCheckName, setPrintOnCheckName] = useState(
    initialCustomer?.printOnCheckName ?? ''
  );
  const [isSubCustomer, setIsSubCustomer] = useState(
    initialCustomer?.isSubCustomer ?? false
  );
  const [marketingOptIn, setMarketingOptIn] = useState(
    initialCustomer?.marketingOptIn ?? false
  );

  const [billingStreet1, setBillingStreet1] = useState(
    initialCustomer?.billingStreet1 ?? ''
  );
  const [billingStreet2, setBillingStreet2] = useState(
    initialCustomer?.billingStreet2 ?? ''
  );
  const [billingCity, setBillingCity] = useState(initialCustomer?.billingCity ?? '');
  const [billingState, setBillingState] = useState(initialCustomer?.billingState ?? '');
  const [billingZip, setBillingZip] = useState(initialCustomer?.billingZip ?? '');
  const [billingCountry, setBillingCountry] = useState(
    initialCustomer?.billingCountry ?? ''
  );
  const [shippingSameAsBilling, setShippingSameAsBilling] = useState(
    initialCustomer?.shippingSameAsBilling ?? true
  );
  const [shippingStreet1, setShippingStreet1] = useState(
    initialCustomer?.shippingStreet1 ?? ''
  );
  const [shippingCity, setShippingCity] = useState(initialCustomer?.shippingCity ?? '');
  const [shippingState, setShippingState] = useState(
    initialCustomer?.shippingState ?? ''
  );
  const [shippingZip, setShippingZip] = useState(initialCustomer?.shippingZip ?? '');

  const [notes, setNotes] = useState(initialCustomer?.notes ?? '');
  const [attachments, setAttachments] = useState(initialCustomer?.attachments ?? []);
  const [paymentMethod, setPaymentMethod] = useState(
    initialCustomer?.paymentMethod ?? ''
  );
  const [terms, setTerms] = useState(initialCustomer?.terms ?? '');
  const [deliveryMethod, setDeliveryMethod] = useState(
    initialCustomer?.deliveryMethod ?? 'None'
  );
  const [language, setLanguage] = useState(initialCustomer?.language ?? 'English');
  const [taxExemption, setTaxExemption] = useState(initialCustomer?.taxExemption ?? '');
  const [openingBalance, setOpeningBalance] = useState(
    initialCustomer ? initialCustomer.openBalance.toFixed(2) : ''
  );
  const [asOfDate, setAsOfDate] = useState(initialCustomer?.asOfDate ?? '2026-11-22');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const added = Array.from(fileList).map((f) => ({
      id: `cust-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: f.name,
      sizeLabel:
        f.size > 1024 * 1024
          ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleSaveClick = () => {
    const fallbackName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    const resolvedDisplay = displayName.trim() || companyName.trim() || fallbackName;
    if (!resolvedDisplay) {
      setSection('contact');
      setValidationError('Customer display name is required before saving.');
      return;
    }

    const parsedBal = parseFloat(openingBalance);
    const openBalance = Number.isFinite(parsedBal) ? parsedBal : 0;

    onSave({
      id: initialCustomer?.id,
      title: title.trim(),
      firstName: firstName.trim(),
      middleName: middleName.trim(),
      lastName: lastName.trim(),
      suffix: suffix.trim(),
      companyName: companyName.trim(),
      displayName: resolvedDisplay,
      email: email.trim(),
      phone: phone.trim(),
      cc: cc.trim(),
      bcc: bcc.trim(),
      mobile: mobile.trim(),
      fax: fax.trim(),
      other: other.trim(),
      website: website.trim(),
      printOnCheckName: printOnCheckName.trim() || resolvedDisplay,
      isSubCustomer,
      marketingOptIn,
      billingStreet1: billingStreet1.trim(),
      billingStreet2: billingStreet2.trim(),
      billingCity: billingCity.trim(),
      billingState: billingState.trim(),
      billingZip: billingZip.trim(),
      billingCountry: billingCountry.trim(),
      shippingSameAsBilling,
      shippingStreet1: shippingSameAsBilling ? billingStreet1.trim() : shippingStreet1.trim(),
      shippingCity: shippingSameAsBilling ? billingCity.trim() : shippingCity.trim(),
      shippingState: shippingSameAsBilling ? billingState.trim() : shippingState.trim(),
      shippingZip: shippingSameAsBilling ? billingZip.trim() : shippingZip.trim(),
      notes: notes.trim(),
      attachments,
      paymentMethod,
      terms,
      deliveryMethod,
      language,
      taxExemption: taxExemption.trim(),
      openBalance,
      overdueBalance: initialCustomer?.overdueBalance ?? 0,
      asOfDate,
      status: initialCustomer?.status ?? 'Active',
    });
    onClose();
  };

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Customer details drawer"
      className="relative z-10 flex h-full w-full max-w-[650px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
    >
      {/* Drawer Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-5 py-4 sm:px-6">
        <h2 className="text-[18px] font-semibold text-neutral-950">
          {initialCustomer ? 'Edit Customer' : 'Customer'}
        </h2>

        <div className="flex items-center gap-1">
          {SECTION_TABS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                  active
                    ? 'border-neutral-900 bg-neutral-900 text-white'
                    : 'border-transparent text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer drawer"
            className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        {validationError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-800"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-red-500 hover:text-red-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* 1. Name & Contact */}
        {section === 'contact' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-neutral-950">
              <Contact className="h-4 w-4 text-neutral-600" />
              <span>Name and contact</span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-2.5 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  First name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFirstName(v);
                    if (!displayName && !initialCustomer) {
                      setDisplayName([v, lastName].filter(Boolean).join(' '));
                    }
                  }}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-2.5 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Middle
                </label>
                <input
                  type="text"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-2.5 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Last name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => {
                    const v = e.target.value;
                    setLastName(v);
                    if (!initialCustomer) {
                      setDisplayName([firstName, v].filter(Boolean).join(' '));
                    }
                  }}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-2.5 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Suffix
                </label>
                <input
                  type="text"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-2.5 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Company name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Customer display name *
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setValidationError(null);
                  }}
                  placeholder="Required"
                  className={`h-9 w-full rounded-lg border px-3 text-[13px] focus:outline-none ${
                    validationError
                      ? 'border-red-400 focus:border-red-600'
                      : 'border-neutral-200 focus:border-neutral-900'
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Phone number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">Cc</label>
                <input
                  type="text"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">Bcc</label>
                <input
                  type="text"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Mobile number
                </label>
                <input
                  type="text"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">Fax</label>
                <input
                  type="text"
                  value={fax}
                  onChange={(e) => setFax(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Other
                </label>
                <input
                  type="text"
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Website
                </label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="max-w-xs">
              <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                Name to print on checks
              </label>
              <input
                type="text"
                value={printOnCheckName}
                onChange={(e) => setPrintOnCheckName(e.target.value)}
                className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 pt-1 text-[13px] text-neutral-800">
              <input
                type="checkbox"
                checked={isSubCustomer}
                onChange={(e) => setIsSubCustomer(e.target.checked)}
                className="h-4 w-4 rounded accent-neutral-900"
              />
              <span>Is a sub-customer</span>
            </label>
          </div>
        )}

        {/* 2. Communication Permissions */}
        {section === 'communication' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-neutral-950">
              <MessageSquare className="h-4 w-4 text-neutral-600" />
              <span>Communication permissions</span>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                Customer Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter customer email address"
                className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-neutral-800">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="h-4 w-4 rounded accent-neutral-900"
              />
              <span>Customer has opted in to receive email marketing communications</span>
            </label>

            <div className="flex flex-col items-center rounded-xl border border-neutral-200 bg-neutral-50/70 p-6 text-center">
              <Shield className="mb-3 h-8 w-8 text-neutral-400" />
              <div className="text-[13.5px] font-semibold text-neutral-900">
                {email
                  ? `Consent status recorded for ${email}`
                  : 'Enter an email to record customer consent.'}
              </div>
              <p className="mt-1.5 max-w-md text-[12px] leading-relaxed text-neutral-500">
                If the customer has opted in to receive email marketing communications, acknowledge
                it here once you&apos;ve added an email.
              </p>
            </div>
          </div>
        )}

        {/* 3. Addresses */}
        {section === 'addresses' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-neutral-950">
              <MapPin className="h-4 w-4 text-neutral-600" />
              <span>Addresses</span>
            </div>

            <div className="text-[13px] font-semibold text-neutral-900">Billing address</div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Street address 1
                </label>
                <input
                  type="text"
                  value={billingStreet1}
                  onChange={(e) => setBillingStreet1(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Street address 2
                </label>
                <input
                  type="text"
                  value={billingStreet2}
                  onChange={(e) => setBillingStreet2(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  City
                </label>
                <input
                  type="text"
                  value={billingCity}
                  onChange={(e) => setBillingCity(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  State
                </label>
                <input
                  type="text"
                  value={billingState}
                  onChange={(e) => setBillingState(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  ZIP code
                </label>
                <input
                  type="text"
                  value={billingZip}
                  onChange={(e) => setBillingZip(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Country
                </label>
                <input
                  type="text"
                  value={billingCountry}
                  onChange={(e) => setBillingCountry(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddressPreview((p) => !p)}
              className="text-[12px] font-medium text-blue-700 hover:underline"
            >
              {showAddressPreview ? 'Hide address preview' : 'Preview address'}
            </button>

            {showAddressPreview && (
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-[12.5px] text-neutral-800">
                {billingStreet1 || billingCity || billingState || billingZip ? (
                  <>
                    <div>{billingStreet1}</div>
                    {billingStreet2 && <div>{billingStreet2}</div>}
                    <div>
                      {[billingCity, billingState, billingZip].filter(Boolean).join(', ')}
                    </div>
                    {billingCountry && <div>{billingCountry}</div>}
                  </>
                ) : (
                  <span className="text-neutral-500">No billing address entered yet.</span>
                )}
              </div>
            )}

            <hr className="border-neutral-200" />

            <div className="text-[13px] font-semibold text-neutral-900">Shipping address</div>
            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-800">
              <input
                type="checkbox"
                checked={shippingSameAsBilling}
                onChange={(e) => setShippingSameAsBilling(e.target.checked)}
                className="h-4 w-4 rounded accent-neutral-900"
              />
              <span>Add your billing address as one of the shipping addresses</span>
            </label>

            {!shippingSameAsBilling && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                    Shipping street
                  </label>
                  <input
                    type="text"
                    value={shippingStreet1}
                    onChange={(e) => setShippingStreet1(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                    Shipping city
                  </label>
                  <input
                    type="text"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                    Shipping state
                  </label>
                  <input
                    type="text"
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                    Shipping ZIP
                  </label>
                  <input
                    type="text"
                    value={shippingZip}
                    onChange={(e) => setShippingZip(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="text-[12.5px]">
                <strong>
                  {shippingSameAsBilling
                    ? 'Same as billing address'
                    : shippingStreet1 || 'Custom shipping address'}
                </strong>{' '}
                <span className="text-neutral-500">(Default shipping address)</span>
              </div>
              <button
                type="button"
                onClick={() => setShippingSameAsBilling(false)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New address</span>
              </button>
            </div>
          </div>
        )}

        {/* 4. Notes & Attachments */}
        {section === 'notes' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-neutral-950">
              <FileText className="h-4 w-4 text-neutral-600" />
              <span>Notes and attachments</span>
            </div>

            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-neutral-700">
                Notes
              </label>
              <textarea
                rows={5}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Customer account notes..."
                className="w-full resize-y rounded-lg border border-neutral-200 p-3 text-[13px] focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[11.5px] font-medium text-neutral-700">
                Attachments
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-6 text-center hover:border-neutral-400 hover:bg-neutral-50/50"
              >
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700 hover:underline">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Add attachment</span>
                </span>
                <span className="mt-1 text-[11.5px] text-neutral-500">
                  Max file size: 20 MB
                </span>
              </div>

              {attachments.length > 0 && (
                <div className="space-y-1.5">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[12px]"
                    >
                      <span className="truncate font-medium text-neutral-800">{att.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-neutral-500 tabular-nums">{att.sizeLabel}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                          }
                          className="text-neutral-400 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. Payments */}
        {section === 'payments' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-neutral-950">
              <CreditCard className="h-4 w-4 text-neutral-600" />
              <span>Payments</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Primary payment method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                >
                  <option value="">Select a primary payment method</option>
                  <option value="Cash">Cash</option>
                  <option value="Check">Check</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="ACH Transfer">ACH Transfer</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Terms
                </label>
                <select
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                >
                  <option value="">Select terms</option>
                  <option value="Due on receipt">Due on receipt</option>
                  <option value="Net 15">Net 15</option>
                  <option value="Net 30">Net 30</option>
                  <option value="Net 60">Net 60</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Sales form delivery options
                </label>
                <select
                  value={deliveryMethod}
                  onChange={(e) => setDeliveryMethod(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                >
                  <option value="None">None</option>
                  <option value="Email">Send later / Email</option>
                  <option value="Print">Print later</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Language to use when you send invoices
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                >
                  <option value="English">English</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* 6. Additional Info */}
        {section === 'additional' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-neutral-950">
              <Info className="h-4 w-4 text-neutral-600" />
              <span>Additional info</span>
            </div>

            <div>
              <div className="mb-2 text-[13px] font-semibold text-neutral-900">Sales tax</div>
              <div className="max-w-xs">
                <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                  Exemption details
                </label>
                <input
                  type="text"
                  value={taxExemption}
                  onChange={(e) => setTaxExemption(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 text-[13px] font-semibold text-neutral-900">
                Opening balance
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                    Opening balance
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    placeholder="0.00"
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] tabular-nums focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-700">
                    As of
                  </label>
                  <input
                    type="date"
                    value={asOfDate}
                    onChange={(e) => setAsOfDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] tabular-nums focus:border-neutral-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <hr className="border-neutral-200" />

            <div>
              <div className="text-[13px] font-semibold text-neutral-900">Custom fields</div>
              <p className="mt-1 text-[12.5px] text-neutral-600">
                Add customer details. Sort, filter, and track. Create reports your business needs.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-5 py-4 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSaveClick}
          className="inline-flex h-9 items-center rounded-lg bg-emerald-800 px-5 text-[13px] font-medium text-white hover:bg-emerald-900"
        >
          Save
        </button>
      </div>
    </motion.aside>
  );
}

export default function CustomerDrawer({
  open,
  initialCustomer,
  initialSection = 'contact',
  onClose,
  onSave,
}: CustomerDrawerProps) {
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
          <CustomerDrawerBody
            key={`${initialCustomer?.id || 'new'}-${initialSection}`}
            initialCustomer={initialCustomer}
            initialSection={initialSection}
            onClose={onClose}
            onSave={onSave}
          />
        </div>
      )}
    </AnimatePresence>
  );
}
