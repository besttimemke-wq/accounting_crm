'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Search,
  LayoutGrid,
  Megaphone,
  ShoppingBag,
  PenTool,
  DollarSign,
  Users,
  PlusSquare,
  Layers,
  Image as ImageIcon,
  MessageCircle,
  ChevronRight,
  Zap,
  PanelLeftOpen,
  CheckSquare,
  Headphones,
  Truck,
  BarChart2,
  Settings,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ACTION_CATALOG,
  FLYOUT_MODULES,
  FLYOUT_QUICK_LAUNCH,
  getRouteForActionId,
  type CanonicalSectionId,
  type FlyoutModuleCard,
  type FlyoutQuickLaunchItem,
} from '@/lib/dashboard-data';

interface NavigationFlyoutProps {
  open: boolean;
  onClose: () => void;
  onNavigateRoute: (route: string) => void;
  onSelectSection: (section: CanonicalSectionId) => void;
  onTriggerAction: (label: string, actionId: string) => void;
  onOpenMobileSidebar?: () => void;
}

const MODULE_ICON_MAP: Record<
  FlyoutModuleCard['iconName'],
  React.ComponentType<{ className?: string }>
> = {
  LayoutGrid,
  CheckSquare,
  DollarSign,
  Users,
  PenTool,
  Headphones,
  Megaphone,
  Truck,
  BarChart2,
  Settings,
};

const QUICK_LAUNCH_ICON_MAP: Record<
  FlyoutQuickLaunchItem['iconName'],
  React.ComponentType<{ className?: string }>
> = {
  PlusSquare,
  ShoppingBag,
  Layers,
  Image: ImageIcon,
  MessageCircle,
};

export default function NavigationFlyout({
  open,
  onClose,
  onNavigateRoute,
  onSelectSection,
  onTriggerAction,
  onOpenMobileSidebar,
}: NavigationFlyoutProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FLYOUT_MODULES;
    return FLYOUT_MODULES.filter(
      (mod) =>
        mod.title.toLowerCase().includes(q) ||
        mod.badge.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q) ||
        mod.links.some((l) => l.label.toLowerCase().includes(q))
    );
  }, [query]);

  const matchingQuickActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ACTION_CATALOG.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  const handleQuickLaunch = (item: FlyoutQuickLaunchItem) => {
    onClose();
    if (item.route) {
      onNavigateRoute(item.route);
      return;
    }
    if (item.actionId) {
      onTriggerAction(item.label, item.actionId);
      return;
    }
    if (item.section) {
      onSelectSection(item.section);
    }
  };

  const handleModuleExplore = (mod: FlyoutModuleCard) => {
    onClose();
    if (mod.exploreRoute) {
      onNavigateRoute(mod.exploreRoute);
    } else {
      onSelectSection(mod.section);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-neutral-950/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.985, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-[92vh] w-full max-w-[1380px] flex-col overflow-hidden rounded-none border border-slate-200 bg-white shadow-2xl"
          >
            {/* Flyout Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-3 shrink-0">
                <span className="flex h-9 w-9 items-center justify-center rounded-none bg-blue-700 text-white">
                  <LayoutGrid className="h-4.5 w-4.5" />
                </span>
                <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                  Navigation
                </h2>
              </div>

              <div className="order-3 w-full md:order-2 md:max-w-lg md:flex-1">
                <div className="relative flex items-center rounded-none border border-slate-200 bg-slate-50 px-3 py-1.5 transition-colors focus-within:border-blue-700 focus-within:bg-white">
                  <Search className="mr-2 h-4 w-4 shrink-0 text-slate-500" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Jump to module, tool, ledger, or queue... (Cmd+K)"
                    aria-label="Search navigation modules and routes"
                    className="w-full bg-transparent text-[13px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="mr-1.5 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <div className="hidden sm:flex items-center gap-1 shrink-0">
                    <kbd className="rounded-none border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                      ⌘K
                    </kbd>
                    <kbd className="rounded-none border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                      ESC
                    </kbd>
                  </div>
                </div>
              </div>

              <div className="order-2 flex items-center gap-2 md:order-3">
                {onOpenMobileSidebar && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMobileSidebar();
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-none border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
                  >
                    <PanelLeftOpen className="h-3.5 w-3.5" />
                    <span>Sections</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation flyout"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-none text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Quick Launch Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-2.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  <Zap className="h-3 w-3 text-neutral-700" />
                  <span>Quick Launch</span>
                </span>

                {FLYOUT_QUICK_LAUNCH.map((item) => {
                  const Icon = QUICK_LAUNCH_ICON_MAP[item.iconName];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleQuickLaunch(item)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-800 transition-colors hover:text-neutral-950 whitespace-nowrap"
                    >
                      <Icon className="h-3.5 w-3.5 text-neutral-500" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:flex items-center gap-2 text-[11.5px] text-neutral-500 tabular-nums whitespace-nowrap">
                <span>{FLYOUT_MODULES.length} modules</span>
                <span aria-hidden="true">·</span>
                <span>All workspace routes</span>
              </div>
            </div>

            {/* Grid Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {matchingQuickActions.length > 0 && (
                <div className="rounded-xl border border-neutral-200 bg-white p-3.5">
                  <div className="mb-2 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    Matching Tools &amp; Actions
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {matchingQuickActions.map((act) => {
                      const route = getRouteForActionId(act.id);
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            if (route) {
                              onNavigateRoute(route);
                            } else {
                              onTriggerAction(act.label, act.id);
                            }
                          }}
                          className="flex items-center justify-between rounded-lg border border-neutral-200/80 px-3 py-2 text-left text-[12.5px] transition-colors hover:border-neutral-300 hover:bg-neutral-50"
                        >
                          <span className="font-medium text-neutral-900">{act.label}</span>
                          <span className="text-[11px] text-neutral-500">{act.group}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredModules.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white py-14 text-center">
                  <p className="text-[14px] font-medium text-neutral-900">
                    No modules matching &ldquo;{query}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="mt-2 text-[12.5px] font-medium text-neutral-800 hover:underline"
                  >
                    Reset search filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {filteredModules.map((mod) => {
                    const Icon = MODULE_ICON_MAP[mod.iconName];
                    return (
                      <section
                        key={mod.id}
                        aria-label={mod.title}
                        className="flex h-full flex-col rounded-none border border-slate-200 bg-white transition-colors hover:border-blue-300"
                      >
                        <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-none border border-blue-200 bg-blue-50 text-blue-700">
                              <Icon className="h-4 w-4" />
                            </span>
                            <h3 className="truncate text-[13.5px] font-semibold text-slate-900">
                              {mod.title}
                            </h3>
                          </div>
                          <span className="shrink-0 pt-0.5 text-[10.5px] font-semibold tracking-wide uppercase text-slate-500">
                            {mod.badge}
                          </span>
                        </div>

                        <p className="min-h-[42px] px-4 pb-3 text-[12px] leading-relaxed text-slate-500">
                          {mod.description}
                        </p>

                        <div className="flex-1 space-y-0.5 px-4 pb-3">
                          {mod.links.map((link) => (
                            <button
                              key={link.id}
                              type="button"
                              onClick={() => {
                                onClose();
                                if (link.route) {
                                  onNavigateRoute(link.route);
                                } else if (link.section) {
                                  onSelectSection(link.section);
                                }
                              }}
                              className="group flex w-full items-center justify-between rounded-none py-1.5 text-left text-[12.5px] text-slate-800 transition-colors hover:text-blue-700"
                            >
                              <span className="flex items-center gap-2 truncate">
                                <ChevronRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700" />
                                <span className="truncate">{link.label}</span>
                              </span>
                              <span className="ml-2 shrink-0 text-[11.5px] text-slate-500 tabular-nums">
                                {link.count}
                              </span>
                            </button>
                          ))}
                        </div>

                        <div className="mt-auto flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-[11.5px] text-slate-500">
                          <span className="tabular-nums">{mod.footerSummary}</span>
                          <button
                            type="button"
                            onClick={() => handleModuleExplore(mod)}
                            className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                          >
                            <span>Open</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
