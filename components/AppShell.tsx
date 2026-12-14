'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import NavigationFlyout from '@/components/NavigationFlyout';
import {
  Menu,
  ChevronDown,
  Search,
  Star,
  BarChart2,
  Mail,
  Plus,
  CalendarDays,
  LayoutGrid,
  Users,
  Share2,
  Package,
  Truck,
  Landmark,
  Megaphone,
  Receipt,
  Store,
  Headphones,
  PanelLeftClose,
  PanelLeftOpen,
  Waypoints,
  PlusCircle,
  SlidersHorizontal,
  Layers,
  Filter,
  Boxes,
  CalendarCheck,
  ArrowDownToLine,
  CheckSquare,
  MessageSquareQuote,
  FileText,
  CreditCard,
  Link2,
  Download,
  X,
  Check,
  ExternalLink,
  Maximize2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TOP_TABS,
  RAIL_SECTION_MENUS,
  ACTION_CATALOG,
  type RailSectionId,
  type SidebarGroupItem,
} from '@/lib/dashboard-data';

interface AppShellProps {
  children: React.ReactNode;
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  activeSection: RailSectionId;
  onSelectSection: (section: RailSectionId) => void;
  onSidebarAction: (actionId: string) => void;
  onOpenQuickCreate: () => void;
  onOpenFavorites: () => void;
  onOpenAnalyticsModal?: () => void;
  onExportSummary: () => void;
  onTriggerSearchAction: (query: string, actionId?: string) => void;
  notificationCount?: number;
}

const RAIL_ICONS: { id: RailSectionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: CalendarDays },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'crm', label: 'CRM Tools', icon: Share2 },
  { id: 'products', label: 'Catalog', icon: Package },
  { id: 'orders', label: 'Fulfillment', icon: Truck },
  { id: 'banking', label: 'Banking', icon: Landmark },
  { id: 'marketing', label: 'Marketing', icon: Megaphone },
  { id: 'invoices', label: 'Invoices & Bills', icon: Receipt },
  { id: 'storefront', label: 'Storefront', icon: Store },
  { id: 'support', label: 'Support', icon: Headphones },
];

const SIDEBAR_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  CalendarDays,
  Waypoints,
  PlusCircle,
  SlidersHorizontal,
  LayoutGrid,
  Layers,
  Users,
  Share2,
  Filter,
  Package,
  Boxes,
  Truck,
  CalendarCheck,
  Landmark,
  ArrowDownToLine,
  CheckSquare,
  Megaphone,
  MessageSquareQuote,
  Receipt,
  FileText,
  CreditCard,
  BarChart2,
  Store,
  Link2,
  Headphones,
};

const WORKSPACES = [
  { id: 'unsaid', name: 'Unsaid', role: 'Primary Workspace' },
  { id: 'unsaid-eu', name: 'Unsaid EU', role: 'Regional Ledger' },
  { id: 'unsaid-studio', name: 'Unsaid Studio', role: 'Operations Sandbox' },
];

export default function AppShell({
  children,
  activeTabId,
  onSelectTab,
  activeSection,
  onSelectSection,
  onSidebarAction,
  onOpenQuickCreate,
  onOpenFavorites,
  onExportSummary,
  onTriggerSearchAction,
  notificationCount = 2,
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navFlyoutOpen, setNavFlyoutOpen] = useState(false);
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'financial-tools': true,
    'crm-tools': true,
  });
  const [selectedSidebarItem, setSelectedSidebarItem] = useState<string>('business-overview');
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState(WORKSPACES[0]);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [workspaces, setWorkspaces] = useState(WORKSPACES);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNavFlyoutOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const menuGroups = useMemo(() => {
    const base = RAIL_SECTION_MENUS[activeSection] || RAIL_SECTION_MENUS.dashboard;
    if (!sidebarFilter.trim()) return base;
    const q = sidebarFilter.toLowerCase();
    return base
      .map((item) => {
        const matchesSelf = item.label.toLowerCase().includes(q);
        const filteredChildren = item.children?.filter((c) => c.label.toLowerCase().includes(q));
        if (matchesSelf || (filteredChildren && filteredChildren.length > 0)) {
          return {
            ...item,
            children: matchesSelf ? item.children : filteredChildren,
          };
        }
        return null;
      })
      .filter(Boolean) as SidebarGroupItem[];
  }, [activeSection, sidebarFilter]);

  const activeSidebarItemId = useMemo(() => {
    if (pathname === '/recurring-payment') return 'create-recurring-payment';
    if (pathname === '/record-expense') return 'record-expense';
    if (pathname === '/bills' || pathname === '/pay-bills') return 'pay-bills';
    if (pathname === '/upload-bills') return 'upload-multiple-bills';
    if (pathname === '/vendor-credit') return 'create-vendor-credit';
    if (pathname.startsWith('/vendors')) return 'vendors';
    if (pathname === '/create-bill') return 'create-bill';
    if (pathname === '/create-check') return 'create-check';
    if (pathname === '/create-invoice') return 'create-invoice';
    if (pathname === '/record-payment') return 'record-payment';
    if (pathname === '/create-estimate') return 'create-estimate';
    if (pathname === '/create-sales-receipt') return 'create-sales-receipt';
    if (pathname === '/recurring-sales-receipt') return 'recurring-sales-receipt';
    if (pathname === '/create-statement') return 'create-statement';
    if (pathname === '/add-bank-deposit') return 'deposits-nav';
    if (pathname.startsWith('/customers')) return 'contacts-root';
    if (pathname.startsWith('/employees')) return 'employees';
    if (pathname.startsWith('/products-services')) return 'catalog';
    if (pathname.startsWith('/journal-entry')) return 'create-journal-entry';
    if (pathname === '/accounting') return 'accounting-overview';
    if (pathname.startsWith('/bank-accounts')) return 'bank-accounts-nav';
    if (pathname.startsWith('/rules')) return 'bank-rules';
    if (pathname.startsWith('/receipts')) return 'receipts-nav';
    if (pathname.startsWith('/reconcile')) return 'reconcile';
    if (
      pathname.startsWith('/bank-register') ||
      pathname.startsWith('/ar-register') ||
      pathname.startsWith('/ap-register') ||
      pathname.startsWith('/asset-register') ||
      pathname.startsWith('/liability-register') ||
      pathname.startsWith('/equity-register')
    ) {
      return 'bank-registers';
    }
    if (
      pathname.startsWith('/chart-of-accounts') ||
      pathname.startsWith('/account-report')
    ) {
      return 'chart-of-accounts';
    }
    return selectedSidebarItem;
  }, [pathname, selectedSidebarItem]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return ACTION_CATALOG.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [globalSearch]);

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newWorkspaceName.trim();
    if (!trimmed) return;
    const created = {
      id: trimmed.toLowerCase().replace(/\s+/g, '-'),
      name: trimmed,
      role: 'Custom Workspace',
    };
    setWorkspaces((prev) => [...prev, created]);
    setActiveWorkspace(created);
    setNewWorkspaceName('');
    setWorkspaceModalOpen(false);
  };

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        {/* Sidebar Top Header */}
        <div className="flex items-center justify-between px-3 pt-3 pb-2">
          {isMobileDrawer ? (
            <span className="text-xs font-semibold text-neutral-500">Navigation</span>
          ) : (
            <span className="text-xs font-medium text-neutral-400 select-none" />
          )}
          <button
            type="button"
            onClick={() => (isMobileDrawer ? setMobileMenuOpen(false) : setSidebarCollapsed(true))}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
            aria-label={isMobileDrawer ? 'Close navigation drawer' : 'Collapse sidebar'}
            title={isMobileDrawer ? 'Close navigation' : 'Collapse sidebar'}
          >
            {isMobileDrawer ? <X className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Sidebar Filter Input */}
        <div className="px-3 pb-3">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-400" />
            <input
              type="text"
              value={sidebarFilter}
              onChange={(e) => setSidebarFilter(e.target.value)}
              placeholder="Filter..."
              aria-label="Filter navigation"
              className="h-8 w-full rounded-lg border border-neutral-200 bg-neutral-50 pl-8 pr-7 text-[13px] text-neutral-900 placeholder:text-neutral-400 transition-colors focus:border-neutral-400 focus:bg-white focus:outline-none"
            />
            {sidebarFilter && (
              <button
                type="button"
                onClick={() => setSidebarFilter('')}
                className="absolute right-2 text-neutral-400 hover:text-neutral-700"
                aria-label="Clear sidebar filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Menu Items */}
        <nav aria-label="Section navigation" className="space-y-1 px-2.5">
          {menuGroups.length === 0 ? (
            <div className="px-2 py-4 text-xs text-neutral-400">No matching navigation items.</div>
          ) : (
            menuGroups.map((item) => {
              const Icon = SIDEBAR_ICON_MAP[item.iconName] || CalendarDays;
              const isSelected = activeSidebarItemId === item.id;
              const isExpanded = expandedGroups[item.id] ?? false;

              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.children && item.children.length > 0) {
                        toggleGroup(item.id);
                      } else {
                        setSelectedSidebarItem(item.id);
                        onSidebarAction(item.id);
                        if (isMobileDrawer) setMobileMenuOpen(false);
                      }
                    }}
                    className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors ${
                      isSelected
                        ? 'bg-neutral-100/80 font-semibold text-neutral-950'
                        : 'font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isSelected
                            ? 'bg-neutral-900 text-white'
                            : 'bg-neutral-900 text-white opacity-85 group-hover:opacity-100'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>

                    {item.children && item.children.length > 0 && (
                      <span className="ml-2 flex shrink-0 items-center gap-1.5 text-xs text-neutral-400">
                        {item.count !== undefined && (
                          <span className="tabular-nums">{item.count}</span>
                        )}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-150 ${
                            isExpanded ? 'rotate-0' : '-rotate-90'
                          }`}
                        />
                      </span>
                    )}
                  </button>

                  {item.children && isExpanded && (
                    <div className="ml-5 space-y-0.5 border-l border-neutral-200 pl-3 pt-0.5 pb-1">
                      {item.children.map((child) => {
                        const childActive = activeSidebarItemId === child.id;
                        return (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => {
                              setSelectedSidebarItem(child.id);
                              onSidebarAction(child.id);
                              if (isMobileDrawer) setMobileMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors ${
                              childActive
                                ? 'bg-neutral-100 font-medium text-neutral-950'
                                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                            }`}
                          >
                            <span className="truncate">{child.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </div>

      {/* Bottom Workspace & Export Bar */}
      <div className="border-t border-neutral-200 p-2.5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(true)}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 text-neutral-500" />
            <span>Workspace</span>
          </button>
          <button
            type="button"
            onClick={onExportSummary}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-neutral-500" />
            <span>Export</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-white text-neutral-900">
      {/* 1. TOP GLOBAL BAR */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-3 sm:px-4">
        {/* Left: Hamburger + Workspace Switcher */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setNavFlyoutOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
            aria-label="Open navigation flyout"
            title="Navigation (Cmd+K)"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setWorkspaceOpen((o) => !o)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-900 transition-colors hover:bg-neutral-50 whitespace-nowrap shrink-0"
            >
              <span>{activeWorkspace.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
            </button>

            {workspaceOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setWorkspaceOpen(false)}
                />
                <div className="absolute left-0 top-10 z-40 w-56 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg">
                  <div className="px-2.5 py-1.5 text-[11px] font-medium text-neutral-400">
                    Switch workspace
                  </div>
                  {workspaces.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        setActiveWorkspace(ws);
                        setWorkspaceOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors hover:bg-neutral-100"
                    >
                      <div>
                        <div className="font-medium text-neutral-900">{ws.name}</div>
                        <div className="text-[11px] text-neutral-500">{ws.role}</div>
                      </div>
                      {activeWorkspace.id === ws.id && (
                        <Check className="h-4 w-4 text-neutral-900" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center: Global Search */}
        <div className="relative hidden flex-1 justify-center md:flex max-w-md lg:max-w-lg">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search bills, invoices, contacts"
              aria-label="Global workspace search"
              className="h-9 w-full rounded-lg border border-neutral-200/80 bg-neutral-100/75 pl-9 pr-8 text-[13px] text-neutral-900 placeholder:text-neutral-500 transition-colors focus:border-neutral-300 focus:bg-white focus:outline-none"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400">
                /
              </span>
            )}
          </div>

          {searchFocused && globalSearch.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-50 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg">
              {searchResults.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-neutral-500">
                  No quick actions matching &ldquo;{globalSearch}&rdquo;
                </div>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onTriggerSearchAction(res.label, res.id);
                      setGlobalSearch('');
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-100"
                  >
                    <span className="font-medium">{res.label}</span>
                    <span className="text-[11px] text-neutral-400">{res.group}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Action Icons, Date, Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFavorites}
            title="Favorite actions"
            aria-label="Favorite actions"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
          >
            <Star className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => router.push('/reports')}
            title="Reports"
            aria-label="Reports"
            className={`hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
              pathname?.startsWith('/reports') || pathname?.startsWith('/account-report')
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
            }`}
          >
            <BarChart2 className="h-3.5 w-3.5" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setInboxOpen((o) => !o)}
              title="Notifications"
              aria-label="Notifications"
              className="relative hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Mail className="h-3.5 w-3.5" />
              {notificationCount > 0 && (
                <span className="sr-only">{notificationCount} unread notifications</span>
              )}
            </button>

            {inboxOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setInboxOpen(false)} />
                <div className="absolute right-0 top-10 z-40 w-72 rounded-xl border border-neutral-200 bg-white p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-900">Activity Feed</span>
                    <button
                      type="button"
                      onClick={() => setInboxOpen(false)}
                      className="text-xs text-neutral-500 hover:text-neutral-900"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="rounded-lg border border-neutral-100 bg-neutral-50 p-2.5">
                      <div className="font-medium text-neutral-900">Payment request pending</div>
                      <div className="mt-0.5 text-neutral-500 tabular-nums">$5.00 awaiting deposit</div>
                    </div>
                    <div className="rounded-lg border border-neutral-100 bg-neutral-50 p-2.5">
                      <div className="font-medium text-neutral-900">October expenses recorded</div>
                      <div className="mt-0.5 text-neutral-500 tabular-nums">-$10.00 in Cost of goods sold</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenQuickCreate}
            title="Create actions"
            aria-label="Create actions"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
          >
            <Plus className="h-4 w-4" />
          </button>

          <span className="hidden xl:inline-block pl-1.5 text-[12.5px] font-medium text-neutral-600 tabular-nums whitespace-nowrap">
            Sun, Dec 13, 2026
          </span>

          <div className="relative pl-1">
            <button
              type="button"
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex items-center gap-1 rounded-full py-0.5 pl-0.5 pr-1 transition-colors hover:bg-neutral-100"
              aria-label="Account menu"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white">
                D
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-10 z-40 w-52 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-neutral-100 px-2.5 py-2">
                    <div className="text-[13px] font-semibold text-neutral-900">Workspace Admin</div>
                    <div className="truncate text-[11px] text-neutral-500">{activeWorkspace.name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onSidebarAction('customize-nav');
                    }}
                    className="mt-1 flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] text-neutral-700 hover:bg-neutral-100"
                  >
                    Customize dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onExportSummary();
                    }}
                    className="flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] text-neutral-700 hover:bg-neutral-100"
                  >
                    Export summary CSV
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. SECONDARY TAB STRIP */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-3 sm:px-4">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {TOP_TABS.map((tab) => {
            const isActive = activeTabId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSelectTab(tab.id);
                  onSelectSection(tab.section);
                }}
                className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border border-neutral-200 bg-neutral-100/90 text-neutral-950'
                    : 'border border-transparent text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Mobile Search trigger / Quick expand */}
        <div className="hidden lg:flex items-center gap-1.5 text-neutral-400">
          <button
            type="button"
            onClick={onExportSummary}
            title="Export workspace report"
            aria-label="Export workspace report"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-neutral-100 hover:text-neutral-700"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Focus mode'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Toggle focus mode'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-neutral-100 hover:text-neutral-700"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3. WORKSPACE BODY: LEFT ICON RAIL + SECONDARY SIDEBAR + MAIN CANVAS */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Far-Left Primary Icon Rail (Desktop >= md) */}
        <aside
          aria-label="Primary modules"
          className="hidden md:flex w-14 shrink-0 flex-col items-center gap-1.5 overflow-y-auto border-r border-neutral-200 bg-white py-3"
        >
          {RAIL_ICONS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  if (item.id === 'dashboard') onSelectTab('dashboard');
                  if (item.id === 'contacts') onSelectTab('crm');
                }}
                title={item.label}
                aria-label={item.label}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  isActive
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                }`}
              >
                <Icon className="h-[17px] w-[17px]" />
              </button>
            );
          })}
        </aside>

        {/* Secondary Contextual Sidebar (Desktop >= lg) */}
        {!sidebarCollapsed ? (
          <aside
            aria-label="Contextual sidebar"
            className="hidden lg:flex w-60 shrink-0 flex-col border-r border-neutral-200 bg-white"
          >
            {renderSidebarContent(false)}
          </aside>
        ) : (
          <div className="hidden lg:flex shrink-0 flex-col items-center border-r border-neutral-200 bg-white py-3 px-1.5">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Mobile / Tablet Slide-Over Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 flex h-full w-[300px] max-w-[85vw] bg-white shadow-2xl"
              >
                {/* Compact Icon Rail inside Mobile Drawer */}
                <div className="flex w-13 shrink-0 flex-col items-center gap-1.5 overflow-y-auto border-r border-neutral-200 bg-neutral-50/70 py-3">
                  {RAIL_ICONS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectSection(item.id);
                          if (item.id === 'dashboard') onSelectTab('dashboard');
                          if (item.id === 'contacts') onSelectTab('crm');
                        }}
                        title={item.label}
                        aria-label={item.label}
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isActive
                            ? 'bg-neutral-900 text-white'
                            : 'text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-950'
                        }`}
                      >
                        <Icon className="h-[17px] w-[17px]" />
                      </button>
                    );
                  })}
                </div>
                <div className="min-w-0 flex-1">{renderSidebarContent(true)}</div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Scrollable Viewport */}
        <main className="min-w-0 flex-1 overflow-y-auto bg-white">
          {children}
        </main>
      </div>

      {/* Add Workspace Modal */}
      <AnimatePresence>
        {workspaceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWorkspaceModalOpen(false)}
              className="fixed inset-0 bg-black/30"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-base font-semibold text-neutral-900">Add workspace</h3>
                <button
                  type="button"
                  onClick={() => setWorkspaceModalOpen(false)}
                  className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateWorkspace} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                    Workspace name
                  </label>
                  <input
                    type="text"
                    required
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    placeholder="e.g. Unsaid Retail"
                    className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-[13px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setWorkspaceModalOpen(false)}
                    className="rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-neutral-800"
                  >
                    Create workspace
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <NavigationFlyout
        open={navFlyoutOpen}
        onClose={() => setNavFlyoutOpen(false)}
        onNavigateRoute={(route) => router.push(route)}
        onSelectSection={(sec) => {
          onSelectSection(sec);
          if (sec === 'contacts') {
            router.push('/customers');
            return;
          }
          if (sec === 'products') {
            router.push('/products-services');
            return;
          }
          if (sec === 'orders') {
            router.push('/products-services?view=orders');
            return;
          }
          if (sec === 'banking') {
            router.push('/accounting');
            return;
          }
          if (sec === 'dashboard') {
            onSelectTab('dashboard');
            if (pathname !== '/') router.push('/');
            return;
          }
          const matchedTab = TOP_TABS.find((t) => t.section === sec);
          if (matchedTab) {
            onSelectTab(matchedTab.id);
          }
          if (pathname !== '/') {
            router.push('/');
          }
        }}
        onTriggerAction={(label, actionId) => onTriggerSearchAction(label, actionId)}
        onOpenMobileSidebar={() => setMobileMenuOpen(true)}
      />
    </div>
  );
}
