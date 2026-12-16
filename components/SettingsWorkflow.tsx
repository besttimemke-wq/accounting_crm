'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowUpRight,
  Bell,
  Check,
  Code2,
  CreditCard,
  Headphones,
  Landmark,
  Link2,
  Lock,
  Megaphone,
  Package,
  PenTool,
  Plus,
  Shield,
  Store,
  Truck,
  User,
  Users,
} from 'lucide-react';
import RolesAccessWorkflow from '@/components/RolesAccessWorkflow';
import {
  useWorkspace,
  type ShopAutomationMode,
} from '@/components/WorkspaceContext';

const AUTOMATION_MODES: ShopAutomationMode[] = [
  'Manual',
  'Automatically (1hr)',
  'Automatically (24hr)',
  'Automatically — Set time',
];

const SETTINGS_NAV_ITEMS = [
  { id: 'login-methods', label: 'Login Methods', icon: Lock },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'business-info', label: 'Business info', icon: Landmark },
  { id: 'roles-access', label: 'Roles & access', icon: Shield },
  { id: 'finance', label: 'Finance', icon: CreditCard },
  { id: 'crm-settings', label: 'CRM settings', icon: Users },
  { id: 'products-services', label: 'Products & Services', icon: Package },
  { id: 'fulfillment', label: 'Fulfillment', icon: Truck },
  { id: 'design-studio', label: 'Design Studio', icon: PenTool },
  { id: 'shop', label: 'Shop', icon: Store },
  { id: 'add-time-entry', label: 'Add time entry', icon: CreditCard },
  { id: 'marketing', label: 'Marketing', icon: Megaphone },
  { id: 'support', label: 'Support', icon: Headphones },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'connectors', label: 'Connectors', icon: Link2 },
  { id: 'developers', label: 'Developers', icon: Code2 },
] as const;

export default function SettingsWorkflow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { workspaceSettings, saveWorkspaceSettings, addTimeEntry, showToast } = useWorkspace();

  const section = searchParams.get('section') || 'login-methods';

  // Local editable form states synced cleanly with workspaceSettings
  const [profile, setProfile] = useState(workspaceSettings.profile);
  const [businessInfo, setBusinessInfo] = useState(workspaceSettings.businessInfo);
  const [shop, setShop] = useState(workspaceSettings.shop);
  const [marketingSocial, setMarketingSocial] = useState(workspaceSettings.marketingSocial);
  const [support, setSupport] = useState(workspaceSettings.support);
  const [notifications, setNotifications] = useState(workspaceSettings.notifications);

  // Add time entry state
  const [teDate, setTeDate] = useState('2026-12-15');
  const [tePerson, setTePerson] = useState(workspaceSettings.profile.name);
  const [teProject, setTeProject] = useState('Sample Customer — Consulting');
  const [teHours, setTeHours] = useState('1.50');
  const [teBillable, setTeBillable] = useState(true);
  const [teNotes, setTeNotes] = useState('');

  // Full-bleed Roles & access view
  if (section === 'roles-access') {
    return <RolesAccessWorkflow />;
  }

  return (
    <div className="min-h-full w-full bg-white text-neutral-900">
      <div className="w-full px-6 py-6 sm:px-8 space-y-6">
        {/* Monochrome section header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <div>
            <h1 className="text-2xl font-normal tracking-tight text-neutral-950">Settings</h1>
            <p className="mt-0.5 text-[13px] text-neutral-600">
              {SETTINGS_NAV_ITEMS.find((i) => i.id === section)?.label || 'Workspace configuration'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {SETTINGS_NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => router.push(`/settings?section=${item.id}`)}
                  className={`h-7 rounded-none px-2.5 text-[12px] font-medium transition-colors ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 1. Login Methods */}
        {section === 'login-methods' && (
          <div className="max-w-4xl space-y-5">
            <div className="rounded-none border border-slate-200 divide-y divide-neutral-200">
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-[14px] font-semibold text-neutral-950">Sign in info</h2>
                  <p className="text-[12.5px] text-neutral-600">User ID: {profile.userId}</p>
                </div>
                <span className="text-[12px] font-medium text-neutral-700">Active</span>
              </div>
              <div className="p-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    User ID
                  </label>
                  <input
                    type="text"
                    value={profile.userId}
                    onChange={(e) => setProfile({ ...profile, userId: e.target.value })}
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => showToast('Password reset link sent to email')}
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-left text-[13px] font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    •••••••••••• (Update password)
                  </button>
                </div>
              </div>
              <div className="p-5 space-y-3">
                <h3 className="text-[13px] font-semibold text-neutral-950">
                  Authenticator, 2-step verification & Passkeys
                </h3>
                <label className="flex items-center justify-between rounded border border-neutral-200 px-4 py-3 cursor-pointer">
                  <span className="text-[13px] text-neutral-900">
                    2-step verification (Authenticator app)
                  </span>
                  <input
                    type="checkbox"
                    checked={profile.twoFactorEnabled}
                    onChange={(e) =>
                      setProfile({ ...profile, twoFactorEnabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-neutral-300 accent-blue-700"
                  />
                </label>
                <label className="flex items-center justify-between rounded border border-neutral-200 px-4 py-3 cursor-pointer">
                  <span className="text-[13px] text-neutral-900">Passkeys sign-in</span>
                  <input
                    type="checkbox"
                    checked={profile.passkeyEnabled}
                    onChange={(e) =>
                      setProfile({ ...profile, passkeyEnabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-neutral-300 accent-blue-700"
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveWorkspaceSettings({ profile })}
                className="h-9 rounded-none bg-blue-700 px-5 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save login settings
              </button>
            </div>
          </div>
        )}

        {/* 2. Profile */}
        {section === 'profile' && (
          <div className="max-w-3xl space-y-5">
            <div className="rounded-none border border-slate-200 p-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Date of birth
                </label>
                <input
                  type="date"
                  value={profile.dateOfBirth}
                  onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Occupation
                </label>
                <input
                  type="text"
                  value={profile.occupation}
                  onChange={(e) => setProfile({ ...profile, occupation: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveWorkspaceSettings({ profile })}
                className="h-9 rounded-none bg-blue-700 px-5 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save profile
              </button>
            </div>
          </div>
        )}

        {/* 3. Business info */}
        {section === 'business-info' && (
          <div className="max-w-3xl space-y-5">
            <div className="rounded-none border border-slate-200 p-6 space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Business name
                </label>
                <input
                  type="text"
                  value={businessInfo.businessName}
                  onChange={(e) =>
                    setBusinessInfo({ ...businessInfo, businessName: e.target.value })
                  }
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Business email
                </label>
                <input
                  type="email"
                  value={businessInfo.businessEmail}
                  onChange={(e) =>
                    setBusinessInfo({ ...businessInfo, businessEmail: e.target.value })
                  }
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Business address
                </label>
                <input
                  type="text"
                  value={businessInfo.businessAddress}
                  onChange={(e) =>
                    setBusinessInfo({ ...businessInfo, businessAddress: e.target.value })
                  }
                  className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveWorkspaceSettings({ businessInfo })}
                className="h-9 rounded-none bg-blue-700 px-5 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save business info
              </button>
            </div>
          </div>
        )}

        {/* 4. Finance */}
        {section === 'finance' && (
          <div className="max-w-4xl space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { title: 'Register custom table columns', detail: 'Date, Type, Payee, Account, Debit, Credit, Reconcile status' },
                { title: 'Expenses custom table columns', detail: 'Payee, Category, Due Date, Balance, Approval Status' },
                { title: 'Sales custom table columns', detail: 'Customer, Invoice #, Channel, Amount, Payment Status' },
                { title: 'Business tax custom table columns', detail: 'Tax Period, Jurisdiction, Taxable Basis, Filing Status' },
              ].map((card) => (
                <div key={card.title} className="rounded-none border border-slate-200 p-4 space-y-1.5">
                  <h3 className="text-[13.5px] font-semibold text-neutral-950">{card.title}</h3>
                  <p className="text-[12px] text-neutral-600">{card.detail}</p>
                </div>
              ))}
            </div>
            <div className="rounded-none border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold text-neutral-950">Bank Connections</h3>
                <p className="text-[12.5px] text-neutral-600">
                  Manage linked bank feeds and CSV account imports.
                </p>
              </div>
              <Link
                href="/bank-accounts?view=connect"
                className="inline-flex h-8 items-center gap-1.5 rounded-none bg-blue-700 px-3.5 text-[12.5px] font-medium text-white hover:bg-blue-800"
              >
                <span>Open Bank Connections</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* 5. CRM Settings */}
        {section === 'crm-settings' && (
          <div className="max-w-4xl grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { title: 'Contacts custom table columns', detail: 'Display Name, Company, Open Balance, Payment Terms, Tags' },
              { title: 'Selling settings', detail: 'Default Net 30 terms, invoice reminders, and online payment links' },
              { title: 'Tags', detail: 'Enterprise, Retainer, VIP, 1099-NEC, Wholesale' },
            ].map((item) => (
              <div key={item.title} className="rounded-none border border-slate-200 p-4 space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-neutral-950">{item.title}</h3>
                <p className="text-[12px] text-neutral-600">{item.detail}</p>
              </div>
            ))}
          </div>
        )}

        {/* 6. Products & Services */}
        {section === 'products-services' && (
          <div className="max-w-5xl space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                'Products & services custom table columns',
                'Orders custom table columns',
                'Group Bundles & collections',
                'Product groups',
                'Product attributes',
                'Units of measure',
                'Stock settings',
              ].map((title) => (
                <div key={title} className="rounded-none border border-slate-200 p-4">
                  <h3 className="text-[13px] font-semibold text-neutral-950">{title}</h3>
                  <p className="mt-1 text-[12px] text-neutral-500">Configured</p>
                </div>
              ))}
              <Link
                href="/sales-channels"
                className="rounded-none border border-slate-300 bg-slate-50 p-4 flex items-center justify-between hover:bg-slate-100"
              >
                <span className="text-[13px] font-semibold text-neutral-950">Sales Channels</span>
                <ArrowUpRight className="h-4 w-4 text-neutral-700" />
              </Link>
            </div>
          </div>
        )}

        {/* 7. Fulfillment Settings */}
        {section === 'fulfillment' && (
          <div className="max-w-5xl grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'Warehouses', route: '/fulfillment?view=warehouses' },
              { title: 'Returns & Claims rules', route: '/fulfillment?view=returns' },
              { title: 'Providers', route: '/fulfillment?view=providers' },
              { title: 'Buying settings', route: '/fulfillment?view=purchase-orders' },
              { title: 'Supplier groups', route: '/fulfillment?view=providers' },
              { title: 'Shipping carriers', route: '/fulfillment?view=shipments' },
              { title: 'Shipping rules', route: '/fulfillment?view=shipments' },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.route}
                className="rounded-none border border-slate-200 p-4 flex items-center justify-between hover:bg-neutral-50"
              >
                <span className="text-[13px] font-semibold text-neutral-950">{item.title}</span>
                <ArrowUpRight className="h-4 w-4 text-neutral-500" />
              </Link>
            ))}
          </div>
        )}

        {/* 8. Design Studio */}
        {section === 'design-studio' && (
          <div className="max-w-3xl rounded-none border border-slate-200 p-5 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-neutral-950">AI Generation rules</h3>
              <p className="text-[12.5px] text-neutral-600">
                Print DPI constraints, safe margins, and colorway palettes for POD studio templates.
              </p>
            </div>
            <Link
              href="/pod?view=templates"
              className="inline-flex h-8 items-center gap-1.5 rounded-none border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <span>Open POD Studio</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* 9. Shop (including Order Submission & Personalized orders modes) */}
        {section === 'shop' && (
          <div className="max-w-5xl space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Order Submission */}
              <div className="rounded-none border border-slate-200 p-5 space-y-3">
                <h3 className="text-[14px] font-semibold text-neutral-950">Order Submission</h3>
                <div className="space-y-2">
                  {AUTOMATION_MODES.map((mode) => (
                    <label
                      key={mode}
                      className="flex items-center justify-between rounded border border-neutral-200 px-3 py-2 cursor-pointer hover:bg-neutral-50"
                    >
                      <span className="text-[13px] text-neutral-900">{mode}</span>
                      <input
                        type="radio"
                        name="orderSubmissionMode"
                        checked={shop.orderSubmissionMode === mode}
                        onChange={() => setShop({ ...shop, orderSubmissionMode: mode })}
                        className="h-4 w-4 accent-blue-700"
                      />
                    </label>
                  ))}
                </div>
                {shop.orderSubmissionMode === 'Automatically — Set time' && (
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                      Scheduled daily time
                    </label>
                    <input
                      type="time"
                      value={shop.orderSubmissionScheduledTime}
                      onChange={(e) =>
                        setShop({ ...shop, orderSubmissionScheduledTime: e.target.value })
                      }
                      className="h-9 rounded-none border border-slate-300 px-3 text-[13px]"
                    />
                  </div>
                )}
              </div>

              {/* Personalized orders */}
              <div className="rounded-none border border-slate-200 p-5 space-y-3">
                <h3 className="text-[14px] font-semibold text-neutral-950">Personalized orders</h3>
                <div className="space-y-2">
                  {AUTOMATION_MODES.map((mode) => (
                    <label
                      key={mode}
                      className="flex items-center justify-between rounded border border-neutral-200 px-3 py-2 cursor-pointer hover:bg-neutral-50"
                    >
                      <span className="text-[13px] text-neutral-900">{mode}</span>
                      <input
                        type="radio"
                        name="personalizedOrderMode"
                        checked={shop.personalizedOrderMode === mode}
                        onChange={() => setShop({ ...shop, personalizedOrderMode: mode })}
                        className="h-4 w-4 accent-blue-700"
                      />
                    </label>
                  ))}
                </div>
                {shop.personalizedOrderMode === 'Automatically — Set time' && (
                  <div>
                    <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                      Scheduled daily time
                    </label>
                    <input
                      type="time"
                      value={shop.personalizedScheduledTime}
                      onChange={(e) =>
                        setShop({ ...shop, personalizedScheduledTime: e.target.value })
                      }
                      className="h-9 rounded-none border border-slate-300 px-3 text-[13px]"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Other Shop Configuration */}
            <div className="rounded-none border border-slate-200 p-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Suggested markup (%)
                </label>
                <input
                  type="text"
                  value={shop.defaultMarkupPct}
                  onChange={(e) => setShop({ ...shop, defaultMarkupPct: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Default profit margin (%)
                </label>
                <input
                  type="text"
                  value={shop.defaultProfitMarginPct}
                  onChange={(e) => setShop({ ...shop, defaultProfitMarginPct: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Return Policy (days)
                </label>
                <input
                  type="text"
                  value={shop.returnPolicyDays}
                  onChange={(e) => setShop({ ...shop, returnPolicyDays: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                  Ship From Address
                </label>
                <input
                  type="text"
                  value={shop.shipFromAddress}
                  onChange={(e) => setShop({ ...shop, shipFromAddress: e.target.value })}
                  className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { key: 'packageInsertsEnabled' as const, label: 'Package Inserts' },
                { key: 'giftMessagesEnabled' as const, label: 'Gift Messages' },
                { key: 'brandingEnabled' as const, label: 'Branding & Packing Slips' },
              ].map((t) => (
                <label
                  key={t.key}
                  className="flex items-center justify-between rounded-none border border-slate-200 px-4 py-3 cursor-pointer"
                >
                  <span className="text-[13px] font-medium text-neutral-900">{t.label}</span>
                  <input
                    type="checkbox"
                    checked={shop[t.key]}
                    onChange={(e) => setShop({ ...shop, [t.key]: e.target.checked })}
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 text-[12px] text-neutral-600">
                <span className="rounded border border-neutral-200 px-2.5 py-1">Supplier Matrix</span>
                <span className="rounded border border-neutral-200 px-2.5 py-1">Category Builder</span>
                <span className="rounded border border-neutral-200 px-2.5 py-1">Payment Gateway</span>
              </div>
              <button
                type="button"
                onClick={() => saveWorkspaceSettings({ shop })}
                className="h-9 rounded-none bg-blue-700 px-5 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save shop settings
              </button>
            </div>
          </div>
        )}

        {/* 10. Add time entry */}
        {section === 'add-time-entry' && (
          <div className="max-w-5xl space-y-6">
            <div className="rounded-none border border-slate-200 p-5 space-y-4">
              <h2 className="text-[15px] font-semibold text-neutral-950">Add time entry</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">Date</label>
                  <input
                    type="date"
                    value={teDate}
                    onChange={(e) => setTeDate(e.target.value)}
                    className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Team member
                  </label>
                  <input
                    type="text"
                    value={tePerson}
                    onChange={(e) => setTePerson(e.target.value)}
                    className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Customer / Project
                  </label>
                  <input
                    type="text"
                    value={teProject}
                    onChange={(e) => setTeProject(e.target.value)}
                    className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">Hours</label>
                  <input
                    type="text"
                    value={teHours}
                    onChange={(e) => setTeHours(e.target.value)}
                    className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px] tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={teNotes}
                  onChange={(e) => setTeNotes(e.target.value)}
                  placeholder="Work notes..."
                  className="h-9 flex-1 min-w-[240px] rounded-none border border-slate-300 px-3 text-[13px]"
                />
                <label className="inline-flex items-center gap-2 text-[13px] text-neutral-800">
                  <input
                    type="checkbox"
                    checked={teBillable}
                    onChange={(e) => setTeBillable(e.target.checked)}
                    className="h-4 w-4 accent-blue-700"
                  />
                  <span>Billable</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    addTimeEntry({
                      date: teDate,
                      person: tePerson || 'Team Member',
                      customerOrProject: teProject || 'Internal',
                      hours: teHours || '1.00',
                      billable: teBillable,
                      notes: teNotes,
                    });
                    setTeNotes('');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-none bg-blue-700 px-4 text-[13px] font-medium text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>Log time</span>
                </button>
              </div>
            </div>

            <div className="rounded-none border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Person</th>
                    <th className="px-4 py-2.5">Customer / Project</th>
                    <th className="px-4 py-2.5">Billable</th>
                    <th className="px-4 py-2.5 text-right">Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {workspaceSettings.timeEntries.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 tabular-nums text-neutral-700">{row.date}</td>
                      <td className="px-4 py-2.5 font-medium text-neutral-950">{row.person}</td>
                      <td className="px-4 py-2.5 text-neutral-700">{row.customerOrProject}</td>
                      <td className="px-4 py-2.5 text-neutral-600">{row.billable ? 'Yes' : 'No'}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">{row.hours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 11. Marketing > Social */}
        {section === 'marketing' && (
          <div className="max-w-3xl space-y-5">
            <div className="rounded-none border border-slate-200 p-6 space-y-4">
              <h2 className="text-[14px] font-semibold text-neutral-950">Social Publishing</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Appearance
                  </label>
                  <select
                    value={marketingSocial.appearance}
                    onChange={(e) =>
                      setMarketingSocial({
                        ...marketingSocial,
                        appearance: e.target.value as 'Light monochrome' | 'Compact feed',
                      })
                    }
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px]"
                  >
                    <option value="Light monochrome">Light monochrome</option>
                    <option value="Compact feed">Compact feed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Time zone
                  </label>
                  <input
                    type="text"
                    value={marketingSocial.timeZone}
                    onChange={(e) =>
                      setMarketingSocial({ ...marketingSocial, timeZone: e.target.value })
                    }
                    className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Time Format
                  </label>
                  <select
                    value={marketingSocial.timeFormat}
                    onChange={(e) =>
                      setMarketingSocial({
                        ...marketingSocial,
                        timeFormat: e.target.value as '12-hour' | '24-hour',
                      })
                    }
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px]"
                  >
                    <option value="12-hour">12-hour</option>
                    <option value="24-hour">24-hour</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[12.5px] text-neutral-600">
                <span>Channels & Channel Groups (Buffer Connect ready)</span>
                <Link
                  href="/marketing?view=social-publish"
                  className="font-medium text-neutral-900 hover:underline"
                >
                  Open Social Publishing
                </Link>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveWorkspaceSettings({ marketingSocial })}
                className="h-9 rounded-none bg-blue-700 px-5 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save social settings
              </button>
            </div>
          </div>
        )}

        {/* 12. Support Settings */}
        {section === 'support' && (
          <div className="max-w-4xl space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-none border border-slate-200 p-5 space-y-3">
                <h3 className="text-[14px] font-semibold text-neutral-950">Tickets</h3>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Default priority
                  </label>
                  <select
                    value={support.defaultPriority}
                    onChange={(e) =>
                      setSupport({
                        ...support,
                        defaultPriority: e.target.value as typeof support.defaultPriority,
                      })
                    }
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px]"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Default ticket type
                  </label>
                  <select
                    value={support.defaultTicketType}
                    onChange={(e) =>
                      setSupport({
                        ...support,
                        defaultTicketType: e.target.value as typeof support.defaultTicketType,
                      })
                    }
                    className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px]"
                  >
                    <option value="Question">Question</option>
                    <option value="Incident">Incident</option>
                    <option value="Order Issue">Order Issue</option>
                    <option value="Billing">Billing</option>
                  </select>
                </div>
                <label className="flex items-center justify-between pt-1 cursor-pointer text-[13px]">
                  <span>Email customer when ticket opens</span>
                  <input
                    type="checkbox"
                    checked={support.emailCustomerOnOpen}
                    onChange={(e) =>
                      setSupport({ ...support, emailCustomerOnOpen: e.target.checked })
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer text-[13px]">
                  <span>AutoAssign</span>
                  <input
                    type="checkbox"
                    checked={support.autoAssign}
                    onChange={(e) => setSupport({ ...support, autoAssign: e.target.checked })}
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
              </div>

              <div className="rounded-none border border-slate-200 p-5 space-y-3">
                <h3 className="text-[14px] font-semibold text-neutral-950">
                  Service levels & Help center
                </h3>
                <label className="flex items-center justify-between cursor-pointer text-[13px]">
                  <span>Track service levels</span>
                  <input
                    type="checkbox"
                    checked={support.trackServiceLevels}
                    onChange={(e) =>
                      setSupport({ ...support, trackServiceLevels: e.target.checked })
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer text-[13px]">
                  <span>Allow resetting a service level</span>
                  <input
                    type="checkbox"
                    checked={support.allowResetSla}
                    onChange={(e) =>
                      setSupport({ ...support, allowResetSla: e.target.checked })
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer text-[13px]">
                  <span>Help center is public</span>
                  <input
                    type="checkbox"
                    checked={support.helpCenterPublic}
                    onChange={(e) =>
                      setSupport({ ...support, helpCenterPublic: e.target.checked })
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 mb-1">
                    Help center greeting
                  </label>
                  <input
                    type="text"
                    value={support.helpCenterGreeting}
                    onChange={(e) =>
                      setSupport({ ...support, helpCenterGreeting: e.target.value })
                    }
                    className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px]"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveWorkspaceSettings({ support })}
                className="h-9 rounded-none bg-blue-700 px-5 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save support settings
              </button>
            </div>
          </div>
        )}

        {/* 13. Notifications */}
        {section === 'notifications' && (
          <div className="max-w-3xl space-y-5">
            <div className="rounded-none border border-slate-200 divide-y divide-neutral-200">
              {(
                [
                  ['teamActivity', 'Team Activity'],
                  ['ordersProducts', 'Orders & Products'],
                  ['accountSecurity', 'Account Security'],
                  ['social', 'Social'],
                  ['support', 'Support'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between px-5 py-3.5 cursor-pointer hover:bg-neutral-50"
                >
                  <span className="text-[13.5px] font-medium text-neutral-900">{label}</span>
                  <input
                    type="checkbox"
                    checked={notifications[key]}
                    onChange={(e) =>
                      setNotifications({ ...notifications, [key]: e.target.checked })
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => saveWorkspaceSettings({ notifications })}
                className="h-9 rounded-none bg-blue-700 px-5 text-[13px] font-medium text-white hover:bg-blue-800"
              >
                Save notification preferences
              </button>
            </div>
          </div>
        )}

        {/* 14. Connectors */}
        {section === 'connectors' && (
          <div className="max-w-4xl grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { name: 'Bank Feeds & Plaid Sync', route: '/bank-accounts?view=connect', state: 'Connected' },
              { name: 'Buffer Social Channels', route: '/marketing?view=social-publish', state: 'Ready' },
              { name: 'POD Catalog & Fulfillment Providers', route: '/fulfillment?view=providers', state: 'Active' },
              { name: 'Omnichannel Support Webhooks', route: '/support?view=omnichannel', state: 'Ready' },
            ].map((c) => (
              <div
                key={c.name}
                className="rounded-none border border-slate-200 p-4 flex items-center justify-between"
              >
                <div>
                  <h3 className="text-[13.5px] font-semibold text-neutral-950">{c.name}</h3>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-neutral-600">
                    <Check className="h-3 w-3" />
                    {c.state}
                  </span>
                </div>
                <Link
                  href={c.route}
                  className="h-8 inline-flex items-center rounded-none border border-slate-300 px-3 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Configure
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* 15. Developers */}
        {section === 'developers' && (
          <div className="max-w-5xl grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              'Developer tools',
              'DB console',
              'API tokens',
              'Webhooks',
              'Client scripts',
              'Server scripts',
              'Theia IDE',
            ].map((tool) => (
              <div key={tool} className="rounded-none border border-slate-200 p-4 space-y-2">
                <h3 className="text-[13.5px] font-semibold text-neutral-950">{tool}</h3>
                <button
                  type="button"
                  onClick={() => showToast(`Opened ${tool}`)}
                  className="h-7 rounded-none border border-slate-300 px-2.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Launch
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
