'use client';

import React, { useState } from 'react';
import {
  X,
  Plus,
  MessageSquare,
  FileText,
  Image as ImageIcon,
  Palette,
  Type,
  Printer,
  Pencil,
  ChevronDown,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  useWorkspace,
  type FormLayoutConfig,
} from '@/components/WorkspaceContext';

export type CustomizableDocType =
  | 'Invoice'
  | 'Estimate'
  | 'Sales Receipt'
  | 'Recurring Sales Receipt'
  | 'Statement'
  | 'Payment'
  | 'Recurring Payment'
  | 'Expense'
  | 'Bank Deposit'
  | 'Bill'
  | 'Recurring Bill'
  | 'Check'
  | 'Vendor Credit'
  | 'Journal Entry';

export interface PreviewLineItem {
  date?: string;
  activity?: string;
  title?: string;
  description: string;
  qty: number;
  rate: number;
  amount: number;
}

interface CustomizeLayoutModalProps {
  open: boolean;
  onClose: () => void;
  docType: CustomizableDocType;
  docNumber?: string;
  recipientName?: string;
  docDate?: string;
  dueDate?: string;
  terms?: string;
  lines?: PreviewLineItem[];
  subtotal?: number;
  total?: number;
}

const ACCENT_COLORS = [
  { label: 'Classic Blue', value: '#0056b3' },
  { label: 'Forest Green', value: '#0d472b' },
  { label: 'Obsidian', value: '#111111' },
  { label: 'Emerald', value: '#16a34a' },
  { label: 'Amber', value: '#d97706' },
  { label: 'Plum', value: '#7e22ce' },
];

const TEMPLATE_PRESETS: FormLayoutConfig['templateName'][] = [
  'Modern',
  'Airy',
  'Classic',
  'Friendly',
];

const FONT_OPTIONS: FormLayoutConfig['fontFamily'][] = [
  'System Sans',
  'Helvetica',
  'Georgia Serif',
  'Monospace',
];

function getPluralLabel(docType: CustomizableDocType): string {
  switch (docType) {
    case 'Invoice':
      return 'invoices';
    case 'Estimate':
      return 'estimates';
    case 'Sales Receipt':
    case 'Recurring Sales Receipt':
      return 'sales receipts';
    case 'Statement':
      return 'statements';
    case 'Payment':
    case 'Recurring Payment':
      return 'payments';
    case 'Expense':
      return 'expenses';
    case 'Bank Deposit':
      return 'deposits';
    case 'Bill':
    case 'Recurring Bill':
      return 'bills';
    case 'Check':
      return 'checks';
    case 'Vendor Credit':
      return 'vendor credits';
    case 'Journal Entry':
      return 'journal entries';
  }
}

function resolveFontClass(font: FormLayoutConfig['fontFamily']): string {
  switch (font) {
    case 'Georgia Serif':
      return 'font-serif';
    case 'Monospace':
      return 'font-mono';
    default:
      return 'font-sans';
  }
}

export default function CustomizeLayoutModal({
  open,
  onClose,
  docType,
  docNumber = '12345',
  recipientName = 'Smith Co.',
  docDate = '12/13/2026',
  dueDate = '01/12/2027',
  terms = 'Net 30',
  lines,
  subtotal,
  total,
}: CustomizeLayoutModalProps) {
  const { formLayoutConfig, saveFormLayoutConfig, showToast } = useWorkspace();

  const [draft, setDraft] = useState<FormLayoutConfig>(() => ({
    ...formLayoutConfig,
    emailSubject:
      formLayoutConfig.emailSubject ===
      '[Document Type] [Doc No.] from ManageKube LLC'
        ? `${docType} [${docType} No.] from ${formLayoutConfig.companyName}`
        : formLayoutConfig.emailSubject,
  }));

  const [activeTab, setActiveTab] = useState<'design' | 'content' | 'emails'>(
    'content'
  );
  const [activeDesignSection, setActiveDesignSection] = useState<
    'template' | 'logo' | 'color' | 'font' | 'print' | null
  >('template');
  const [activeContentBox, setActiveContentBox] = useState<
    'header' | 'table' | 'totals' | null
  >(null);
  const [emailSectionOpen, setEmailSectionOpen] = useState({
    appearance: true,
    standard: true,
  });
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [pdfPreviewModal, setPdfPreviewModal] = useState(false);

  const previewLines: PreviewLineItem[] =
    lines && lines.length > 0
      ? lines
      : [
          {
            date: docDate,
            activity: 'Item name',
            description: 'Description of the item',
            qty: 2,
            rate: 225.0,
            amount: 450.0,
          },
          {
            date: docDate,
            activity: 'Item name',
            description: 'Description of the item',
            qty: 1,
            rate: 225.0,
            amount: 225.0,
          },
        ];

  const computedSubtotal =
    typeof subtotal === 'number'
      ? subtotal
      : previewLines.reduce((sum, l) => sum + (l.amount || 0), 0);
  const computedTax = draft.showTaxLine
    ? Number((computedSubtotal * 0.08).toFixed(2))
    : 0;
  const computedTotal =
    typeof total === 'number'
      ? total + computedTax
      : computedSubtotal + computedTax;

  const resolvedSubject = draft.emailSubject
    .replace(/\[Document Type\]/g, docType)
    .replace(/\[Doc No\.\]/g, docNumber)
    .replace(new RegExp(`\\[${docType} No\\.\\]`, 'g'), docNumber);

  const resolvedGreetingName =
    draft.greetingNameToken === '[CompanyName]'
      ? recipientName
      : draft.greetingNameToken === '[FirstName]'
        ? recipientName.split(' ')[0] || recipientName
        : recipientName;

  const fontClass = resolveFontClass(draft.fontFamily);
  const paddingClass =
    draft.printMargins === 'Narrow'
      ? 'p-6'
      : draft.printMargins === 'Wide'
        ? 'p-12'
        : 'p-10';

  const handleDone = () => {
    saveFormLayoutConfig(draft);
    onClose();
  };

  const renderDocumentPreview = (editable: boolean) => {
    const headerBlock = (
      <div>
        <div className="mb-8 flex items-start justify-between">
          <div className="flex items-start gap-3">
            {draft.showLogo && (
              <div
                style={{ backgroundColor: draft.accentColor }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
              >
                {draft.logoText || 'MK'}
              </div>
            )}
            <div className="flex flex-col gap-0.5 text-[11px] text-neutral-700">
              <div className="text-[13px] font-semibold text-neutral-950">
                {draft.companyName}
              </div>
              <div>{draft.companyPhone}</div>
              <div>{draft.companyEmail}</div>
            </div>
          </div>
          {draft.templateName === 'Modern' && (
            <span className="rounded border border-neutral-200 px-2 py-0.5 text-[10px] font-medium text-neutral-500 uppercase">
              {draft.templateName}
            </span>
          )}
        </div>

        <div
          style={{ color: draft.accentColor }}
          className="mb-3 text-[15px] font-semibold"
        >
          {docType}
        </div>

        <div className="mb-6 flex items-start justify-between gap-4 text-[11px] text-neutral-700">
          <div className="flex flex-col">
            <strong className="text-[10px] tracking-wider text-neutral-500 uppercase">
              {docType === 'Bill' || docType === 'Vendor Credit' || docType === 'Expense'
                ? 'PAYEE / VENDOR'
                : 'BILL TO'}
            </strong>
            <div className="mt-0.5 font-medium text-neutral-900">
              {recipientName}
            </div>
            <div>123 Main Street</div>
            <div>City, CA 12345</div>
          </div>
          <div className="flex flex-col gap-0.5 text-right tabular-nums">
            <div>
              <strong className="text-neutral-600 uppercase">
                {docType.toUpperCase()}#{' '}
              </strong>
              <span>{docNumber}</span>
            </div>
            <div>
              <strong className="text-neutral-600 uppercase">DATE </strong>
              <span>{docDate}</span>
            </div>
            <div>
              <strong className="text-neutral-600 uppercase">DUE DATE </strong>
              <span>{dueDate}</span>
            </div>
            <div>
              <strong className="text-neutral-600 uppercase">TERMS </strong>
              <span>{terms}</span>
            </div>
          </div>
        </div>
      </div>
    );

    const tableBlock = (
      <table className="w-full border-collapse text-[11px] text-neutral-800">
        <thead>
          <tr
            style={{
              borderTop: `2px solid ${draft.accentColor}`,
              borderBottom: '1px solid #e5e5e5',
            }}
            className="bg-neutral-50/70"
          >
            {draft.showDateCol && (
              <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-neutral-500 uppercase">
                DATE
              </th>
            )}
            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-neutral-500 uppercase">
              ACTIVITY
            </th>
            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-neutral-500 uppercase">
              DESCRIPTION
            </th>
            {draft.showQtyCol && (
              <>
                <th className="px-2 py-1.5 text-right text-[10px] font-semibold text-neutral-500 uppercase">
                  QTY
                </th>
                <th className="px-2 py-1.5 text-right text-[10px] font-semibold text-neutral-500 uppercase">
                  RATE
                </th>
              </>
            )}
            <th className="px-2 py-1.5 text-right text-[10px] font-semibold text-neutral-500 uppercase">
              AMOUNT
            </th>
          </tr>
        </thead>
        <tbody>
          {previewLines.map((line, i) => (
            <tr key={i} className="border-b border-neutral-100">
              {draft.showDateCol && (
                <td className="px-2 py-2 tabular-nums">{line.date || docDate}</td>
              )}
              <td className="px-2 py-2 font-medium text-neutral-900">
                {line.activity || line.title || 'Item'}
              </td>
              <td className="px-2 py-2 text-neutral-600">{line.description}</td>
              {draft.showQtyCol && (
                <>
                  <td className="px-2 py-2 text-right tabular-nums">{line.qty}</td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {line.rate.toFixed(2)}
                  </td>
                </>
              )}
              <td className="px-2 py-2 text-right font-medium tabular-nums">
                {line.amount.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );

    const totalsBlock = (
      <div className="flex w-60 flex-col gap-1.5 text-[11px] tabular-nums">
        {draft.showSubtotal && (
          <div className="flex justify-between text-neutral-600">
            <span>SUBTOTAL</span>
            <span>{computedSubtotal.toFixed(2)}</span>
          </div>
        )}
        {draft.showTaxLine && (
          <div className="flex justify-between text-neutral-600">
            <span>TAX (8%)</span>
            <span>{computedTax.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-neutral-700">
          <span>TOTAL</span>
          <span>{computedTotal.toFixed(2)}</span>
        </div>
        <div
          style={{ color: draft.accentColor }}
          className="mt-1 flex justify-between border-t border-neutral-200 pt-1.5 text-[12px] font-semibold"
        >
          <span>BALANCE DUE</span>
          <span>${computedTotal.toFixed(2)}</span>
        </div>
      </div>
    );

    if (!editable) {
      return (
        <div className={`${paddingClass} ${fontClass} bg-white text-neutral-800`}>
          {headerBlock}
          <div className="mb-8">{tableBlock}</div>
          <div className="flex justify-end">{totalsBlock}</div>
        </div>
      );
    }

    return (
      <div className={`p-6 ${fontClass} space-y-4 bg-white text-neutral-800`}>
        {/* Box 1: Header */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveContentBox('header')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setActiveContentBox('header');
          }}
          className={`relative cursor-pointer rounded border border-dashed p-4 transition-colors ${
            activeContentBox === 'header'
              ? 'border-blue-500 bg-blue-50/20'
              : 'border-blue-300 hover:bg-blue-50/10'
          }`}
        >
          <span
            title="Edit header"
            className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded border border-blue-200 bg-white text-blue-500"
          >
            <Pencil className="h-3.5 w-3.5" />
          </span>
          {headerBlock}
        </div>

        {/* Box 2: Line Table */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveContentBox('table')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setActiveContentBox('table');
          }}
          className={`relative cursor-pointer rounded border border-dashed p-4 transition-colors ${
            activeContentBox === 'table'
              ? 'border-blue-500 bg-blue-50/20'
              : 'border-blue-300 hover:bg-blue-50/10'
          }`}
        >
          <span
            title="Edit table columns"
            className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded border border-blue-200 bg-white text-blue-500"
          >
            <Pencil className="h-3.5 w-3.5" />
          </span>
          {tableBlock}
        </div>

        {/* Box 3: Totals */}
        <div className="flex justify-end">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setActiveContentBox('totals')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setActiveContentBox('totals');
            }}
            className={`relative cursor-pointer rounded border border-dashed p-4 transition-colors ${
              activeContentBox === 'totals'
                ? 'border-blue-500 bg-blue-50/20'
                : 'border-blue-300 hover:bg-blue-50/10'
            }`}
          >
            <span
              title="Edit totals"
              className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded border border-blue-200 bg-white text-blue-500"
            >
              <Pencil className="h-3.5 w-3.5" />
            </span>
            <div className="pr-6">{totalsBlock}</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-white"
          role="dialog"
          aria-modal="true"
          aria-label={`Customize ${docType} layout`}
        >
          {/* Top Header */}
          <header className="flex shrink-0 items-center justify-between bg-white px-6 py-4">
            <h2 className="text-[18px] font-normal text-neutral-900">
              Edit {getPluralLabel(docType)} that turn heads and open wallets
            </h2>
            <div className="flex items-center gap-4 text-[13px] text-neutral-600">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Give feedback</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({
                    ...prev,
                    templateName: 'Modern',
                    accentColor: '#0056b3',
                    showLogo: true,
                  }));
                  showToast('Created new custom style preset');
                }}
                title="Create new template style"
                aria-label="Create new template style"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close layout customizer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </header>

          {/* Main Split Container */}
          <div className="flex min-h-0 flex-1 overflow-hidden border-t border-neutral-200 bg-white">
            {/* Left Sidebar Controls */}
            <aside className="flex w-full max-w-[430px] shrink-0 flex-col border-r border-neutral-200 bg-white">
              {/* Tabs */}
              <div className="flex gap-3 border-b border-neutral-200 px-6 py-4">
                {(
                  [
                    { id: 'design', label: 'Design' },
                    { id: 'content', label: 'Content' },
                    { id: 'emails', label: 'Emails' },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 rounded border px-4 py-2 text-center text-[13px] transition-colors ${
                        isActive
                          ? 'border-neutral-500 bg-neutral-100 font-medium text-neutral-950'
                          : 'border-neutral-300 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content Area */}
              <div className="flex-1 overflow-y-auto p-6">
                {activeTab === 'design' && (
                  <div className="space-y-3">
                    {/* 1. Template */}
                    <div className="rounded border border-neutral-200 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDesignSection(
                            activeDesignSection === 'template' ? null : 'template'
                          )
                        }
                        className="flex w-full items-center gap-4 p-3 text-left text-[13px] text-neutral-900 hover:bg-neutral-50"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-neutral-300 text-neutral-700">
                          <FileText className="h-4 w-4" />
                        </span>
                        <span className="flex-1 font-medium">
                          Dive in with a template
                        </span>
                        <span className="text-xs text-neutral-500">
                          {draft.templateName}
                        </span>
                      </button>
                      {activeDesignSection === 'template' && (
                        <div className="grid grid-cols-2 gap-2 border-t border-neutral-100 p-3">
                          {TEMPLATE_PRESETS.map((tpl) => (
                            <button
                              key={tpl}
                              type="button"
                              onClick={() =>
                                setDraft((d) => ({ ...d, templateName: tpl }))
                              }
                              className={`flex items-center justify-between rounded border px-3 py-2 text-xs font-medium transition-colors ${
                                draft.templateName === tpl
                                  ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                              }`}
                            >
                              <span>{tpl}</span>
                              {draft.templateName === tpl && (
                                <Check className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 2. Logo */}
                    <div className="rounded border border-neutral-200 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDesignSection(
                            activeDesignSection === 'logo' ? null : 'logo'
                          )
                        }
                        className="flex w-full items-center gap-4 p-3 text-left text-[13px] text-neutral-900 hover:bg-neutral-50"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-neutral-300 text-neutral-700">
                          <ImageIcon className="h-4 w-4" />
                        </span>
                        <span className="flex-1 font-medium">
                          Add your unique logo
                        </span>
                        <span className="text-xs text-neutral-500">
                          {draft.showLogo ? 'Shown' : 'Hidden'}
                        </span>
                      </button>
                      {activeDesignSection === 'logo' && (
                        <div className="space-y-3 border-t border-neutral-100 p-3 text-xs">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={draft.showLogo}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  showLogo: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 accent-emerald-800"
                            />
                            <span className="text-neutral-800">
                              Display brand badge on {docType.toLowerCase()}
                            </span>
                          </label>
                          <div>
                            <label className="mb-1 block text-neutral-600">
                              Logo monogram
                            </label>
                            <input
                              type="text"
                              maxLength={4}
                              value={draft.logoText}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  logoText: e.target.value.toUpperCase(),
                                }))
                              }
                              className="h-8 w-28 rounded border border-neutral-300 px-2.5 text-xs focus:border-neutral-900 focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 3. Color */}
                    <div className="rounded border border-neutral-200 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDesignSection(
                            activeDesignSection === 'color' ? null : 'color'
                          )
                        }
                        className="flex w-full items-center gap-4 p-3 text-left text-[13px] text-neutral-900 hover:bg-neutral-50"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-neutral-300">
                          <Palette className="h-4 w-4 text-neutral-700" />
                        </span>
                        <span className="flex-1 font-medium">
                          Splash on some color
                        </span>
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                          style={{ backgroundColor: draft.accentColor }}
                        />
                      </button>
                      {activeDesignSection === 'color' && (
                        <div className="flex flex-wrap gap-2 border-t border-neutral-100 p-3">
                          {ACCENT_COLORS.map((swatch) => (
                            <button
                              key={swatch.value}
                              type="button"
                              onClick={() =>
                                setDraft((d) => ({
                                  ...d,
                                  accentColor: swatch.value,
                                }))
                              }
                              title={swatch.label}
                              className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs ${
                                draft.accentColor === swatch.value
                                  ? 'border-neutral-900 bg-neutral-100 font-medium'
                                  : 'border-neutral-200 bg-white hover:border-neutral-400'
                              }`}
                            >
                              <span
                                className="h-3 w-3 rounded-full"
                                style={{ backgroundColor: swatch.value }}
                              />
                              <span>{swatch.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 4. Font */}
                    <div className="rounded border border-neutral-200 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDesignSection(
                            activeDesignSection === 'font' ? null : 'font'
                          )
                        }
                        className="flex w-full items-center gap-4 p-3 text-left text-[13px] text-neutral-900 hover:bg-neutral-50"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-neutral-300 text-sm font-semibold text-neutral-700">
                          <Type className="h-4 w-4" />
                        </span>
                        <span className="flex-1 font-medium">
                          Get choosy with your font
                        </span>
                        <span className="text-xs text-neutral-500">
                          {draft.fontFamily}
                        </span>
                      </button>
                      {activeDesignSection === 'font' && (
                        <div className="grid grid-cols-2 gap-2 border-t border-neutral-100 p-3">
                          {FONT_OPTIONS.map((font) => (
                            <button
                              key={font}
                              type="button"
                              onClick={() =>
                                setDraft((d) => ({ ...d, fontFamily: font }))
                              }
                              className={`rounded border px-3 py-1.5 text-left text-xs ${
                                draft.fontFamily === font
                                  ? 'border-emerald-800 bg-emerald-50 font-medium text-emerald-900'
                                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                              }`}
                            >
                              {font}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 5. Print settings */}
                    <div className="rounded border border-neutral-200 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDesignSection(
                            activeDesignSection === 'print' ? null : 'print'
                          )
                        }
                        className="flex w-full items-center gap-4 p-3 text-left text-[13px] text-neutral-900 hover:bg-neutral-50"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-neutral-300 text-neutral-700">
                          <Printer className="h-4 w-4" />
                        </span>
                        <span className="flex-1 font-medium">
                          When in doubt, print it out
                        </span>
                        <span className="text-xs text-neutral-500">
                          {draft.printMargins}
                        </span>
                      </button>
                      {activeDesignSection === 'print' && (
                        <div className="flex gap-2 border-t border-neutral-100 p-3">
                          {(['Standard', 'Narrow', 'Wide'] as const).map(
                            (margin) => (
                              <button
                                key={margin}
                                type="button"
                                onClick={() =>
                                  setDraft((d) => ({
                                    ...d,
                                    printMargins: margin,
                                  }))
                                }
                                className={`flex-1 rounded border px-2.5 py-1.5 text-xs ${
                                  draft.printMargins === margin
                                    ? 'border-emerald-800 bg-emerald-50 font-medium text-emerald-900'
                                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                                }`}
                              >
                                {margin}
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'content' && (
                  <div className="space-y-6">
                    <div className="text-[13px] leading-relaxed text-neutral-700">
                      When you&apos;re ready to edit, begin on the right.
                      <br />
                      Just click on the pencils (you&apos;ll see them in white).
                      <br />
                      <br />
                      Then on this side, some boxes appear.
                      <br />
                      Want to make edits? Just work over here.
                    </div>

                    {activeContentBox === 'header' && (
                      <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4">
                        <div className="text-xs font-semibold text-neutral-900 uppercase">
                          Header Settings
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-neutral-600">
                            Business name
                          </label>
                          <input
                            type="text"
                            value={draft.companyName}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                companyName: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-neutral-600">
                            Phone
                          </label>
                          <input
                            type="text"
                            value={draft.companyPhone}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                companyPhone: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-neutral-600">
                            Email
                          </label>
                          <input
                            type="text"
                            value={draft.companyEmail}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                companyEmail: e.target.value,
                              }))
                            }
                            className="h-9 w-full rounded border border-neutral-300 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {activeContentBox === 'table' && (
                      <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4 text-[13px]">
                        <div className="text-xs font-semibold text-neutral-900 uppercase">
                          Activity Table Columns
                        </div>
                        <label className="flex cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={draft.showDateCol}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                showDateCol: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>Show Date column</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={draft.showQtyCol}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                showQtyCol: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>Show Quantity &amp; Rate columns</span>
                        </label>
                      </div>
                    )}

                    {activeContentBox === 'totals' && (
                      <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4 text-[13px]">
                        <div className="text-xs font-semibold text-neutral-900 uppercase">
                          Totals Section
                        </div>
                        <label className="flex cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={draft.showSubtotal}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                showSubtotal: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>Show Subtotal line</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={draft.showTaxLine}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                showTaxLine: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>Show Estimated Tax line</span>
                        </label>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'emails' && (
                  <div className="space-y-5">
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setEmailSectionOpen((s) => ({
                            ...s,
                            appearance: !s.appearance,
                          }))
                        }
                        className="mb-3 flex w-full items-center gap-2 text-left text-[13px] font-medium text-neutral-900"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            emailSectionOpen.appearance ? '' : '-rotate-90'
                          }`}
                        />
                        <span>
                          How your {docType.toLowerCase()} appears in emails
                        </span>
                      </button>

                      {emailSectionOpen.appearance && (
                        <div className="ml-6 space-y-2">
                          {(
                            [
                              { id: 'full', label: 'Full details' },
                              { id: 'summarized', label: 'Summarized details' },
                              { id: 'pdf', label: 'PDF Attached' },
                            ] as const
                          ).map((opt) => (
                            <label
                              key={opt.id}
                              className="flex cursor-pointer items-center gap-2.5 text-[13px] text-neutral-900"
                            >
                              <input
                                type="radio"
                                name="emailFormat"
                                checked={draft.emailFormat === opt.id}
                                onChange={() =>
                                  setDraft((d) => ({ ...d, emailFormat: opt.id }))
                                }
                                className="h-3.5 w-3.5 accent-emerald-800"
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="border-t border-neutral-200 pt-4">
                      <button
                        type="button"
                        onClick={() =>
                          setEmailSectionOpen((s) => ({
                            ...s,
                            standard: !s.standard,
                          }))
                        }
                        className="mb-2 flex w-full items-center gap-2 text-left text-[13px] font-medium text-neutral-900"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            emailSectionOpen.standard ? '' : '-rotate-90'
                          }`}
                        />
                        <span>Standard email</span>
                      </button>

                      {emailSectionOpen.standard && (
                        <div className="space-y-4">
                          <p className="text-[11px] text-neutral-500">
                            Edit the email recipients get with every{' '}
                            {docType.toLowerCase()}
                          </p>

                          <div>
                            <label className="mb-1 block text-xs text-neutral-700">
                              Subject
                            </label>
                            <input
                              type="text"
                              value={draft.emailSubject}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  emailSubject: e.target.value,
                                }))
                              }
                              className="h-9 w-full rounded border border-neutral-300 px-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                            />
                            <p className="mt-1 text-[11px] text-neutral-500">
                              (This setting applies to all {getPluralLabel(docType)})
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[13px]">
                            <label className="flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={draft.useGreeting}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    useGreeting: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 accent-emerald-800"
                              />
                              <span>Use greeting</span>
                            </label>

                            <select
                              value={draft.greetingSalutation}
                              disabled={!draft.useGreeting}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  greetingSalutation: e.target.value,
                                }))
                              }
                              className="h-8 rounded border border-neutral-300 bg-white px-2 text-xs disabled:opacity-50"
                            >
                              <option value="Dear">Dear</option>
                              <option value="Hi">Hi</option>
                              <option value="Hello">Hello</option>
                            </select>

                            <select
                              value={draft.greetingNameToken}
                              disabled={!draft.useGreeting}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  greetingNameToken: e.target.value,
                                }))
                              }
                              className="h-8 rounded border border-neutral-300 bg-white px-2 text-xs disabled:opacity-50"
                            >
                              <option value="[FullName]">[FullName]</option>
                              <option value="[FirstName]">[FirstName]</option>
                              <option value="[CompanyName]">[CompanyName]</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs text-neutral-700">
                              Message to customer
                            </label>
                            <textarea
                              rows={6}
                              value={draft.emailMessage}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  emailMessage: e.target.value,
                                }))
                              }
                              className="w-full rounded border border-neutral-300 p-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                            />
                            <p className="mt-1 text-[11px] text-neutral-500">
                              (This message applies to all {getPluralLabel(docType)})
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </aside>

            {/* Right Preview Area (Pure White Canvas) */}
            <main className="flex flex-1 items-start justify-center overflow-y-auto bg-white p-8">
              <div className="min-h-[500px] w-full max-w-[800px] border border-neutral-200 bg-white">
                {activeTab === 'design' && renderDocumentPreview(false)}
                {activeTab === 'content' && renderDocumentPreview(true)}
                {activeTab === 'emails' && (
                  <div className="flex w-full flex-col bg-white">
                    <div className="flex flex-col gap-2 border-b border-neutral-200 px-6 py-4 text-xs">
                      <div className="flex gap-4">
                        <span className="w-16 text-neutral-500">Subject</span>
                        <span className="font-medium text-neutral-900">
                          {resolvedSubject}
                        </span>
                      </div>
                      <div className="flex gap-4">
                        <span className="w-16 text-neutral-500">From</span>
                        <span className="text-neutral-700">
                          notifications@unsaidworkspace.com
                        </span>
                      </div>
                    </div>

                    <div className="px-6 py-8 text-xs leading-relaxed text-neutral-800">
                      {draft.useGreeting && (
                        <p className="mb-4">
                          {draft.greetingSalutation} {resolvedGreetingName},
                        </p>
                      )}
                      <p className="whitespace-pre-line">{draft.emailMessage}</p>

                      {draft.emailFormat !== 'pdf' && (
                        <div className="mt-6 rounded border border-neutral-200 bg-white p-4 font-mono text-[11px] text-neutral-700">
                          <div>
                            ------------------------- {docType} Summary -------------------------
                          </div>
                          <div>
                            {docType} # : {docNumber}
                          </div>
                          <div>Date: {docDate}</div>
                          <div>Total: ${computedTotal.toFixed(2)}</div>
                          {draft.emailFormat === 'full' && (
                            <div className="mt-2 space-y-0.5 border-t border-neutral-100 pt-2">
                              {previewLines.map((l, idx) => (
                                <div key={idx} className="flex justify-between">
                                  <span>
                                    {l.activity || l.title || 'Item'} × {l.qty}
                                  </span>
                                  <span>${l.amount.toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="mt-3">
                            The complete version has been provided as an attachment to
                            this email.
                          </div>
                          <div>
                            ---------------------------------------------------------------------
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-neutral-200 px-6 py-5 text-[10px] text-neutral-500">
                      <div className="font-semibold text-neutral-800">
                        {draft.companyName} · Billing Portal
                      </div>
                      <div>© {draft.companyName}. Privacy | Terms of Service</div>
                    </div>
                  </div>
                )}
              </div>
            </main>
          </div>

          {/* Bottom Bar */}
          <footer className="flex h-14 shrink-0 items-center justify-end gap-3 border-t border-neutral-200 bg-white px-6">
            <button
              type="button"
              onClick={() => setPdfPreviewModal(true)}
              className="rounded border border-neutral-300 bg-white px-4 py-1.5 text-[13px] font-medium text-neutral-900 hover:border-neutral-500"
            >
              Preview PDF
            </button>
            <button
              type="button"
              onClick={handleDone}
              className="rounded border border-[#1a5c3a] bg-[#1a5c3a] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#13442a]"
            >
              Done
            </button>
          </footer>

          {/* PDF Preview Modal */}
          {pdfPreviewModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
              <div className="w-full max-w-2xl rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                  <h3 className="text-[15px] font-semibold text-neutral-950">
                    PDF Print Preview — {docType} #{docNumber}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setPdfPreviewModal(false)}
                    className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="my-4 max-h-[65vh] overflow-y-auto rounded border border-neutral-200 bg-white">
                  {renderDocumentPreview(false)}
                </div>
                <div className="flex justify-end gap-2 border-t border-neutral-200 pt-3">
                  <button
                    type="button"
                    onClick={() => setPdfPreviewModal(false)}
                    className="rounded border border-neutral-300 bg-white px-4 py-1.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded bg-[#1a5c3a] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#13442a]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print / Save PDF</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Feedback Modal */}
          {feedbackOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
              <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                  <h3 className="text-[15px] font-semibold text-neutral-950">
                    Send template feedback
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFeedbackOpen(false)}
                    className="rounded p-1 text-neutral-400 hover:bg-neutral-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="py-4">
                  <textarea
                    rows={4}
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    placeholder="Share feedback on this form layout customizer..."
                    className="w-full rounded border border-neutral-300 p-3 text-[13px] focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackOpen(false)}
                    className="rounded border border-neutral-300 bg-white px-3.5 py-1.5 text-[13px] font-medium text-neutral-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackNote('');
                      setFeedbackOpen(false);
                      showToast('Thanks for your layout feedback');
                    }}
                    className="rounded bg-[#1a5c3a] px-4 py-1.5 text-[13px] font-medium text-white"
                  >
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
