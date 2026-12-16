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
  Settings,
  PenTool,
  FolderKanban,
  BookOpen,
  FileSpreadsheet,
  TrendingUp,
  Scale,
  ShoppingBag,
  Lock,
  Shield,
  Bell,
  Code2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TOP_TABS,
  RAIL_SECTION_MENUS,
  ACTION_CATALOG,
  normalizeRailSection,
  getRouteForActionId,
  type CanonicalSectionId,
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

const RAIL_ICONS: {
  id: CanonicalSectionId;
  label: string;
  route: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', route: '/', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks & Projects', route: '/tasks', icon: CheckSquare },
  { id: 'accounting', label: 'Financial Accounting', route: '/accounting', icon: Landmark },
  { id: 'crm', label: 'CRM', route: '/customers', icon: Users },
  { id: 'pod', label: 'POD', route: '/pod', icon: PenTool },
  { id: 'support', label: 'Support', route: '/support', icon: Headphones },
  { id: 'marketing', label: 'Marketing', route: '/marketing', icon: Megaphone },
  { id: 'fulfillment', label: 'Fulfillment', route: '/fulfillment', icon: Truck },
  { id: 'reports', label: 'Reports', route: '/reports', icon: BarChart2 },
  { id: 'settings', label: 'Settings', route: '/settings', icon: Settings },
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
  Settings,
  PenTool,
  FolderKanban,
  BookOpen,
  FileSpreadsheet,
  TrendingUp,
  Scale,
  ShoppingBag,
  Lock,
  Shield,
  Bell,
  Code2,
};

const WORKSPACES = [
  { id: 'unsaid', name: 'Unsaid', role: 'Primary Workspace' },
  { id: 'unsaid-eu', name: 'Unsaid EU', role: 'Regional Ledger' },
  { id: 'unsaid-studio', name: 'Unsaid Studio', role: 'Operations Sandbox' },
];

function resolveCanonicalSectionFromPath(
  pathname: string | null,
  propSection: RailSectionId
): CanonicalSectionId {
  if (!pathname || pathname === '/') {
    return normalizeRailSection(propSection);
  }
  if (pathname.startsWith('/settings')) return 'settings';
  if (pathname.startsWith('/reports') || pathname.startsWith('/account-report')) return 'reports';
  if (pathname.startsWith('/tasks')) return 'tasks';
  if (pathname.startsWith('/pod')) return 'pod';
  if (pathname.startsWith('/support')) return 'support';
  if (pathname.startsWith('/marketing')) return 'marketing';
  if (pathname.startsWith('/fulfillment')) return 'fulfillment';
  if (
    pathname.startsWith('/customers') ||
    pathname.startsWith('/vendors') ||
    pathname.startsWith('/employees')
  ) {
    return 'crm';
  }
  if (
    pathname.startsWith('/accounting') ||
    pathname.startsWith('/bank-') ||
    pathname.startsWith('/ar-register') ||
    pathname.startsWith('/ap-register') ||
    pathname.startsWith('/asset-register') ||
    pathname.startsWith('/liability-register') ||
    pathname.startsWith('/equity-register') ||
    pathname.startsWith('/registers') ||
    pathname.startsWith('/chart-of-accounts') ||
    pathname.startsWith('/reconcile') ||
    pathname.startsWith('/rules') ||
    pathname.startsWith('/receipts') ||
    pathname.startsWith('/expenses') ||
    pathname.startsWith('/record-expense') ||
    pathname.startsWith('/bills') ||
    pathname.startsWith('/pay-bills') ||
    pathname.startsWith('/create-bill') ||
    pathname.startsWith('/upload-bills') ||
    pathname.startsWith('/vendor-credit') ||
    pathname.startsWith('/create-check') ||
    pathname.startsWith('/journal-entry') ||
    pathname.startsWith('/add-bank-deposit') ||
    pathname.startsWith('/sales') ||
    pathname.startsWith('/sales-channels') ||
    pathname.startsWith('/create-invoice') ||
    pathname.startsWith('/create-estimate') ||
    pathname.startsWith('/record-payment') ||
    pathname.startsWith('/create-sales-receipt') ||
    pathname.startsWith('/recurring-sales-receipt') ||
    pathname.startsWith('/recurring-payment') ||
    pathname.startsWith('/create-statement') ||
    pathname.startsWith('/products-services') ||
    pathname.startsWith('/business-tax')
  ) {
    return 'accounting';
  }
  return normalizeRailSection(propSection);
}

export default function AppShell({
  children,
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
    'accounting-group': true,
    'expenses-group': false,
    'sales-group': false,
    'customers-group': true,
    'vendors-group': false,
    'rep-fin-statements': false,
    'rep-coa-stmt': false,
    'set-roles': true,
    'set-access-matrix': false,
  });
  const [selectedSidebarItem, setSelectedSidebarItem] = useState<string>('business-overview');
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState(WORKSPACES[0]);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [workspaces, setWorkspaces] = useState(WORKSPACES);

  const canonicalSection = resolveCanonicalSectionFromPath(pathname, activeSection);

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
    const base = RAIL_SECTION_MENUS[canonicalSection] || RAIL_SECTION_MENUS.dashboard;
    if (!sidebarFilter.trim()) return base;
    const q = sidebarFilter.toLowerCase();
    return base
      .map((item) => {
        const matchesSelf = item.label.toLowerCase().includes(q);
        const filteredChildren = item.children?.filter(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.children?.some((leaf) => leaf.label.toLowerCase().includes(q))
        );
        if (matchesSelf || (filteredChildren && filteredChildren.length > 0)) {
          return {
            ...item,
            children: matchesSelf ? item.children : filteredChildren,
          };
        }
        return null;
      })
      .filter(Boolean) as SidebarGroupItem[];
  }, [canonicalSection, sidebarFilter]);

  const activeSidebarItemId = useMemo(() => {
    if (pathname === '/') return 'business-overview';
    if (pathname === '/recurring-payment') return 'create-recurring-payment';
    if (pathname === '/record-expense') return 'record-expense';
    if (pathname === '/expenses') return 'expenses-overview';
    if (pathname === '/bills') return 'bills';
    if (pathname === '/pay-bills') return 'pay-bills';
    if (pathname === '/upload-bills') return 'upload-multiple-bills';
    if (pathname === '/vendor-credit') return 'create-vendor-credit';
    if (pathname.startsWith('/vendors')) return 'vendors-group';
    if (pathname === '/create-bill') return 'create-bill';
    if (pathname === '/create-check') return 'create-check';
    if (pathname === '/create-invoice') return 'invoices-list';
    if (pathname === '/record-payment') return 'record-payment';
    if (pathname === '/create-estimate') return 'create-estimate';
    if (pathname === '/create-sales-receipt') return 'create-sales-receipt';
    if (pathname === '/recurring-sales-receipt') return 'recurring-sales-receipt';
    if (pathname === '/create-statement') return 'create-statement';
    if (pathname === '/add-bank-deposit') return 'add-bank-deposit';
    if (pathname.startsWith('/customers')) return 'customers-group';
    if (pathname.startsWith('/products-services')) return 'products-services';
    if (pathname.startsWith('/journal-entry')) return 'create-journal-entry';
    if (pathname === '/accounting') return 'accounting-group';
    if (pathname.startsWith('/bank-accounts')) return 'bank-accounts-nav';
    if (pathname.startsWith('/sales-channels')) return 'sales-channels';
    if (pathname.startsWith('/sales')) return 'sales-transactions';
    if (pathname.startsWith('/business-tax')) return 'business-tax-group';
    if (pathname.startsWith('/rules')) return 'bank-rules';
    if (pathname.startsWith('/receipts')) return 'receipts-nav';
    if (pathname.startsWith('/reconcile')) return 'reconcile';
    if (
      pathname.startsWith('/registers') ||
      pathname.startsWith('/bank-register') ||
      pathname.startsWith('/ar-register') ||
      pathname.startsWith('/ap-register') ||
      pathname.startsWith('/asset-register') ||
      pathname.startsWith('/liability-register') ||
      pathname.startsWith('/equity-register')
    ) {
      return 'registers';
    }
    if (pathname.startsWith('/chart-of-accounts')) return 'chart-of-accounts';
    if (pathname.startsWith('/tasks')) return 'all-tasks';
    if (pathname.startsWith('/pod')) return 'pod-designs';
    if (pathname.startsWith('/support')) return 'support-tickets';
    if (pathname.startsWith('/marketing')) return 'mkt-social';
    if (pathname.startsWith('/fulfillment')) return 'ful-3pl';
    if (pathname.startsWith('/settings')) return 'set-roles';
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

  const navigateSidebarTarget = (id: string, route?: string) => {
    setSelectedSidebarItem(id);
    if (id === 'create-actions-nav' || id === 'customize-nav') {
      if (pathname !== '/') {
        router.push('/');
      } else {
        onSidebarAction(id);
      }
      return;
    }
    if (route) {
      router.push(route);
      return;
    }
    const mapped = getRouteForActionId(id);
    if (mapped) {
      router.push(mapped);
      return;
    }
    onSidebarAction(id);
  };

  const handleRailClick = (item: (typeof RAIL_ICONS)[number]) => {
    onSelectSection(item.id);
    router.push(item.route);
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
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Sidebar Top Header */}
        <div className="flex items-center justify-between px-3 pt-3 pb-2 shrink-0">
          {isMobileDrawer ? (
            <span className="text-xs font-semibold text-neutral-500">Navigation</span>
          ) : (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              {TOP_TABS.find((t) => t.section === canonicalSection)?.label || 'Menu'}
            </span>
          )}
          <button
            type="button"
            onClick={() => (isMobileDrawer ? setMobileMenuOpen(false) : setSidebarCollapsed(true))}
            className="inline-flex h-7 w-7 items-center justify-center rounded-none text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            aria-label={isMobileDrawer ? 'Close navigation drawer' : 'Collapse sidebar'}
            title={isMobileDrawer ? 'Close navigation' : 'Collapse sidebar'}
          >
            {isMobileDrawer ? <X className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Sidebar Filter Input */}
        <div className="px-3 pb-3 shrink-0">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={sidebarFilter}
              onChange={(e) => setSidebarFilter(e.target.value)}
              placeholder="Filter..."
              aria-label="Filter navigation"
              className="h-8 w-full rounded-none border border-slate-200 bg-slate-50 pl-8 pr-7 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
            />
            {sidebarFilter && (
              <button
                type="button"
                onClick={() => setSidebarFilter('')}
                className="absolute right-2 text-slate-400 hover:text-slate-700"
                aria-label="Clear sidebar filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Menu Items */}
        <nav aria-label="Section navigation" className="flex-1 overflow-y-auto space-y-1 px-2.5 pb-4">
          {menuGroups.length === 0 ? (
            <div className="px-2 py-4 text-xs text-slate-400">No matching navigation items.</div>
          ) : (
            menuGroups.map((item) => {
              const Icon = SIDEBAR_ICON_MAP[item.iconName] || CalendarDays;
              const isSelected = activeSidebarItemId === item.id;
              const isExpanded = expandedGroups[item.id] ?? (sidebarFilter.trim().length > 0);

              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.children && item.children.length > 0) {
                        toggleGroup(item.id);
                        if (item.route) {
                          navigateSidebarTarget(item.id, item.route);
                        }
                      } else {
                        navigateSidebarTarget(item.id, item.route);
                        if (isMobileDrawer) setMobileMenuOpen(false);
                      }
                    }}
                    className={`group flex w-full items-center justify-between rounded-none px-2.5 py-2 text-left text-[13px] transition-colors ${
                      isSelected
                        ? 'bg-blue-50/80 font-semibold text-blue-900'
                        : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-none border transition-colors ${
                          isSelected
                            ? 'border-blue-200 bg-blue-100 text-blue-700'
                            : 'border-slate-200 bg-slate-50 text-slate-600 group-hover:border-slate-300 group-hover:text-slate-900'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>

                    {item.children && item.children.length > 0 && (
                      <span className="ml-2 flex shrink-0 items-center gap-1.5 text-xs text-slate-400">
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
                    <div className="ml-5 space-y-0.5 border-l border-slate-200 pl-3 pt-0.5 pb-1">
                      {item.children.map((child) => {
                        const childActive = activeSidebarItemId === child.id;
                        const hasGrandchildren = child.children && child.children.length > 0;
                        const childExpanded =
                          expandedGroups[child.id] ?? (sidebarFilter.trim().length > 0);
                        return (
                          <div key={child.id} className="space-y-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (hasGrandchildren) {
                                  toggleGroup(child.id);
                                  if (child.route) {
                                    navigateSidebarTarget(child.id, child.route);
                                  }
                                } else {
                                  navigateSidebarTarget(child.id, child.route);
                                  if (isMobileDrawer) setMobileMenuOpen(false);
                                }
                              }}
                              className={`flex w-full items-center justify-between rounded-none px-2 py-1.5 text-left text-[12.5px] transition-colors ${
                                childActive
                                  ? 'bg-blue-50 font-medium text-blue-800'
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                              }`}
                            >
                              <span className="truncate">{child.label}</span>
                              {hasGrandchildren && (
                                <ChevronDown
                                  className={`h-3 w-3 shrink-0 text-slate-400 transition-transform ${
                                    childExpanded ? 'rotate-0' : '-rotate-90'
                                  }`}
                                />
                              )}
                            </button>

                            {hasGrandchildren && childExpanded && (
                              <div className="ml-2.5 space-y-0.5 border-l border-slate-200 pl-2.5 py-0.5">
                                {child.children!.map((leaf) => (
                                  <button
                                    key={leaf.id}
                                    type="button"
                                    onClick={() => {
                                      navigateSidebarTarget(leaf.id, leaf.route);
                                      if (isMobileDrawer) setMobileMenuOpen(false);
                                    }}
                                    className="flex w-full items-center rounded-none px-2 py-1 text-left text-[12px] text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
                                  >
                                    <span className="truncate">{leaf.label}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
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
      <div className="shrink-0 border-t border-slate-200 p-2.5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(true)}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-none border border-slate-300 bg-white px-2.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 text-slate-500" />
            <span>Workspace</span>
          </button>
          <button
            type="button"
            onClick={onExportSummary}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-none border border-slate-300 bg-white px-2.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-none text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            aria-label="Open navigation flyout"
            title="Navigation (Cmd+K)"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setWorkspaceOpen((o) => !o)}
              className="inline-flex h-8 items-center gap-1.5 rounded-none border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <span>{activeWorkspace.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>

            {workspaceOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setWorkspaceOpen(false)}
                />
                <div className="absolute left-0 top-10 z-40 w-56 rounded-none border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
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
                      className="flex w-full items-center justify-between rounded-none px-2.5 py-2 text-left text-[13px] transition-colors hover:bg-slate-100"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{ws.name}</div>
                        <div className="text-[11px] text-slate-500">{ws.role}</div>
                      </div>
                      {activeWorkspace.id === ws.id && (
                        <Check className="h-4 w-4 text-blue-700" />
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
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search bills, invoices, contacts"
              aria-label="Global workspace search"
              className="h-9 w-full rounded-none border border-slate-200 bg-slate-50 pl-9 pr-8 text-[13px] text-slate-900 placeholder:text-slate-500 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                /
              </span>
            )}
          </div>

          {searchFocused && globalSearch.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-50 rounded-none border border-slate-200 bg-white p-1.5 shadow-lg">
              {searchResults.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-slate-500">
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
                    className="flex w-full items-center justify-between rounded-none px-3 py-2 text-left text-[13px] text-slate-800 hover:bg-slate-100"
                  >
                    <span className="font-medium">{res.label}</span>
                    <span className="text-[11px] text-slate-400">{res.group}</span>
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
          >
            <Star className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => router.push('/reports')}
            title="Reports"
            aria-label="Reports"
            className={`hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-none border transition-colors ${
              pathname?.startsWith('/reports') || pathname?.startsWith('/account-report')
                ? 'border-blue-700 bg-blue-700 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-950'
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
              className="relative hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-none border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
            >
              <Mail className="h-3.5 w-3.5" />
              {notificationCount > 0 && (
                <span className="sr-only">{notificationCount} unread notifications</span>
              )}
            </button>

            {inboxOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setInboxOpen(false)} />
                <div className="absolute right-0 top-10 z-40 w-72 rounded-none border border-slate-200 bg-white p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Activity Feed</span>
                    <button
                      type="button"
                      onClick={() => setInboxOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="border border-slate-200 bg-slate-50 p-2.5">
                      <div className="font-medium text-slate-900">Payment request pending</div>
                      <div className="mt-0.5 text-slate-500 tabular-nums">$5.00 awaiting deposit</div>
                    </div>
                    <div className="border border-slate-200 bg-slate-50 p-2.5">
                      <div className="font-medium text-slate-900">October expenses recorded</div>
                      <div className="mt-0.5 text-slate-500 tabular-nums">-$10.00 in Cost of goods sold</div>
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
          >
            <Plus className="h-4 w-4" />
          </button>

          <span className="hidden xl:inline-block pl-1.5 text-[12.5px] font-medium text-slate-600 tabular-nums whitespace-nowrap">
            Sun, Dec 13, 2026
          </span>

          <div className="relative pl-1">
            <button
              type="button"
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex items-center gap-1 rounded-none py-0.5 pl-0.5 pr-1 transition-colors hover:bg-slate-100"
              aria-label="Account menu"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-none border border-blue-700 bg-blue-700 text-xs font-semibold text-white">
                D
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-10 z-40 w-56 rounded-none border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-2.5 py-2">
                    <div className="text-[13px] font-semibold text-slate-900">Workspace Admin</div>
                    <div className="truncate text-[11px] text-slate-500">{activeWorkspace.name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      router.push('/settings');
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-none px-2.5 py-1.5 text-left text-[12.5px] font-medium text-slate-800 hover:bg-slate-100"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-500" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      router.push('/settings?section=roles-access');
                    }}
                    className="flex w-full items-center gap-2 rounded-none px-2.5 py-1.5 text-left text-[12.5px] font-medium text-slate-800 hover:bg-slate-100"
                  >
                    <Shield className="h-3.5 w-3.5 text-slate-500" />
                    <span>Roles &amp; access</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigateSidebarTarget('customize-nav');
                    }}
                    className="flex w-full items-center rounded-none px-2.5 py-1.5 text-left text-[12.5px] text-slate-700 hover:bg-slate-100"
                  >
                    Customize dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onExportSummary();
                    }}
                    className="flex w-full items-center rounded-none px-2.5 py-1.5 text-left text-[12.5px] text-slate-700 hover:bg-slate-100"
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
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-4">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {TOP_TABS.map((tab) => {
            const isActive = canonicalSection === tab.section;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSelectSection(tab.section);
                  router.push(tab.route);
                }}
                className={`rounded-none px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border border-blue-200 bg-blue-50 text-blue-800'
                    : 'border border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right quick actions */}
        <div className="hidden lg:flex items-center gap-1.5 text-slate-400">
          <button
            type="button"
            onClick={onExportSummary}
            title="Export workspace report"
            aria-label="Export workspace report"
            className="inline-flex h-7 w-7 items-center justify-center rounded-none hover:bg-slate-100 hover:text-slate-700"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Focus mode'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Toggle focus mode'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-none hover:bg-slate-100 hover:text-slate-700"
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
          className="hidden md:flex w-14 shrink-0 flex-col items-center gap-1.5 overflow-y-auto border-r border-slate-200 bg-white py-3"
        >
          {RAIL_ICONS.map((item) => {
            const Icon = item.icon;
            const isActive = canonicalSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleRailClick(item)}
                title={item.label}
                aria-label={item.label}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none border transition-colors ${
                  isActive
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-950'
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
            className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white"
          >
            {renderSidebarContent(false)}
          </aside>
        ) : (
          <div className="hidden lg:flex shrink-0 flex-col items-center border-r border-slate-200 bg-white py-3 px-1.5">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-none text-slate-500 hover:bg-slate-100 hover:text-slate-900"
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
                className="relative z-10 flex h-full w-[310px] max-w-[85vw] bg-white shadow-2xl"
              >
                <div className="flex w-13 shrink-0 flex-col items-center gap-1.5 overflow-y-auto border-r border-slate-200 bg-slate-50/70 py-3">
                  {RAIL_ICONS.map((item) => {
                    const Icon = item.icon;
                    const isActive = canonicalSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleRailClick(item)}
                        title={item.label}
                        aria-label={item.label}
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none border transition-colors ${
                          isActive
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : 'border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-slate-950'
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
              className="relative z-10 w-full max-w-sm rounded-none border border-slate-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-base font-semibold text-slate-900">Add workspace</h3>
                <button
                  type="button"
                  onClick={() => setWorkspaceModalOpen(false)}
                  className="rounded-none p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateWorkspace} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Workspace name
                  </label>
                  <input
                    type="text"
                    required
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    placeholder="e.g. Unsaid Retail"
                    className="h-9 w-full rounded-none border border-slate-300 px-3 text-[13px] text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setWorkspaceModalOpen(false)}
                    className="rounded-none border border-slate-300 bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-none bg-blue-700 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-blue-800"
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
          const tab = TOP_TABS.find((t) => t.section === sec);
          if (tab) router.push(tab.route);
        }}
        onTriggerAction={(label, actionId) => onTriggerSearchAction(label, actionId)}
        onOpenMobileSidebar={() => setMobileMenuOpen(true)}
      />
    </div>
  );
}
