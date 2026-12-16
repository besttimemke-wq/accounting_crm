'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ChevronDown, Plus, Trash2, UserPlus } from 'lucide-react';
import {
  DEFAULT_ROLE_SECTIONS,
  useWorkspace,
  type AccessRoleRecord,
  type RoleCategory,
  type RolePermissionRow,
} from '@/components/WorkspaceContext';

const ROLE_MODULES = [
  'Sales',
  'Expenses',
  'Inventory',
  'Lists',
  'Bookkeeping',
  'Budgets',
  'Reports',
  'Account management',
  'Social',
  'Support',
  'Security',
  'Data & privacy',
  'Audit log',
] as const;

const ROLE_CATEGORIES: RoleCategory[] = ['Members', 'Team', 'Employees', 'Contractors'];

type PermColKey = 'access' | 'view' | 'create' | 'edit' | 'del' | 'pay' | 'approve' | 'submit';

const MODULE_SUBTITLES: Partial<Record<(typeof ROLE_MODULES)[number], string>> = {
  Sales:
    'Invoices, Estimates, Sales receipt, Receive payments, Credit memo, Refund receipt, Delayed credit, Delayed charge',
};

function computeSectionSummary(rows: RolePermissionRow[]): string {
  if (!rows.length) return 'No access';
  const enabledCount = rows.filter((r) => r.access).length;
  if (enabledCount === 0) return 'No access';
  if (enabledCount === rows.length) return 'Full access';
  return 'Partial access';
}

function cloneSections(src: Record<string, RolePermissionRow[]>): Record<string, RolePermissionRow[]> {
  return JSON.parse(JSON.stringify(src)) as Record<string, RolePermissionRow[]>;
}

export default function RolesAccessWorkflow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { accessRoles, saveAccessRole, deleteAccessRole } = useWorkspace();

  const modParam = searchParams.get('mod');

  const initialRole: AccessRoleRecord =
    accessRoles.find((r) => r.id === 'role-junior-accountant') || accessRoles[0];

  const [selectedRoleId, setSelectedRoleId] = useState<string>(initialRole?.id || 'new');
  const [roleName, setRoleName] = useState<string>(initialRole?.name || 'Junior Accountant');
  const [roleDescription, setRoleDescription] = useState<string>(
    initialRole?.description || 'Bookkeeping, no money out'
  );
  const [roleCategory, setRoleCategory] = useState<RoleCategory>(
    initialRole?.category || 'Employees'
  );
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<RoleCategory | 'All'>('All');
  const [sections, setSections] = useState<Record<string, RolePermissionRow[]>>(() =>
    cloneSections(initialRole?.sections || DEFAULT_ROLE_SECTIONS)
  );
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const base: Record<string, boolean> = { Expenses: true };
    if (modParam) {
      base[modParam] = true;
    }
    return base;
  });

  const filteredRoles = useMemo(() => {
    if (activeCategoryFilter === 'All') return accessRoles;
    return accessRoles.filter((r) => r.category === activeCategoryFilter);
  }, [accessRoles, activeCategoryFilter]);

  const loadRoleIntoEditor = (role: AccessRoleRecord) => {
    setSelectedRoleId(role.id);
    setRoleName(role.name);
    setRoleDescription(role.description);
    setRoleCategory(role.category);
    setSections(cloneSections(role.sections));
  };

  const handleCreateNewRole = () => {
    setSelectedRoleId('new');
    setRoleName('');
    setRoleDescription('');
    setRoleCategory(activeCategoryFilter === 'All' ? 'Employees' : activeCategoryFilter);
    setSections(cloneSections(DEFAULT_ROLE_SECTIONS));
    setExpandedModules({ Expenses: true });
  };

  const toggleModule = (modName: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modName]: !prev[modName],
    }));
  };

  const handleTogglePermission = (modName: string, rowId: string, col: PermColKey) => {
    setSections((prev) => {
      const currentRows = prev[modName] || [];
      const target = currentRows.find((r) => r.id === rowId);
      if (!target) return prev;
      const nextVal = !target[col];

      // If toggling "All access" row, cascade across standard CRUD columns in this module
      if (target.label === 'All access') {
        const updatedRows = currentRows.map((row) => {
          const patch: RolePermissionRow = { ...row };
          if (col === 'access') {
            patch.access = nextVal;
            if (typeof patch.view === 'boolean') patch.view = nextVal;
            if (typeof patch.create === 'boolean') patch.create = nextVal;
            if (typeof patch.edit === 'boolean') patch.edit = nextVal;
            if (typeof patch.del === 'boolean') patch.del = nextVal;
            if (patch.label === 'Print checks') {
              patch.note = nextVal ? undefined : 'No access';
            }
          } else if (typeof patch[col] === 'boolean') {
            patch[col] = nextVal;
          }
          return patch;
        });
        return { ...prev, [modName]: updatedRows };
      }

      const updatedRows = currentRows.map((row) => {
        if (row.id !== rowId) return row;
        const patch: RolePermissionRow = { ...row, [col]: nextVal };
        if (col === 'access') {
          if (typeof patch.view === 'boolean') patch.view = nextVal;
          if (typeof patch.create === 'boolean') patch.create = nextVal;
          if (typeof patch.edit === 'boolean') patch.edit = nextVal;
          if (typeof patch.del === 'boolean') patch.del = nextVal;
          if (patch.label === 'Print checks') {
            patch.note = nextVal ? undefined : 'No access';
          }
        } else if (nextVal) {
          patch.access = true;
        }
        return patch;
      });

      return { ...prev, [modName]: updatedRows };
    });
  };

  const handleSaveRole = () => {
    const cleanName = roleName.trim() || 'Custom Access Role';
    const saved = saveAccessRole({
      id: selectedRoleId === 'new' ? undefined : selectedRoleId,
      name: cleanName,
      description: roleDescription.trim() || 'Custom permissions profile',
      category: roleCategory,
      sections,
    });
    setSelectedRoleId(saved.id);
    setRoleName(saved.name);
  };

  const handleDeleteCurrentRole = () => {
    if (selectedRoleId === 'new' || accessRoles.length <= 1) return;
    deleteAccessRole(selectedRoleId);
    const remaining = accessRoles.filter((r) => r.id !== selectedRoleId);
    if (remaining[0]) {
      loadRoleIntoEditor(remaining[0]);
    } else {
      handleCreateNewRole();
    }
  };

  return (
    <div className="min-h-full w-full bg-white text-neutral-900">
      {/* Full-bleed container */}
      <div className="w-full px-6 py-6 sm:px-8 space-y-6">
        {/* Top bar: category filters + role switcher + Add employee */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveCategoryFilter('All')}
              className={`h-8 rounded-none px-3 text-[12.5px] font-medium transition-colors ${
                activeCategoryFilter === 'All'
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              All roles ({accessRoles.length})
            </button>
            {ROLE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategoryFilter(cat)}
                className={`h-8 rounded-none px-3 text-[12.5px] font-medium transition-colors ${
                  activeCategoryFilter === cat
                    ? 'bg-blue-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select existing role"
              value={selectedRoleId}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'new') {
                  handleCreateNewRole();
                  return;
                }
                const found = accessRoles.find((r) => r.id === val);
                if (found) loadRoleIntoEditor(found);
              }}
              className="h-8 rounded-none border border-slate-300 bg-white px-2.5 text-[12.5px] text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              <option value="new">+ New custom role</option>
              {filteredRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.category})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleCreateNewRole}
              className="inline-flex h-8 items-center gap-1.5 rounded-none border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-slate-800 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New role</span>
            </button>

            <Link
              href="/employees?new=1"
              className="inline-flex h-8 items-center gap-1.5 rounded-none border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-slate-800 hover:bg-slate-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add employee</span>
            </Link>
          </div>
        </div>

        {/* Page Header (matches roles_access HTML) */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => router.push('/settings')}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-neutral-700 hover:text-neutral-950 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <h1 className="text-2xl font-normal tracking-tight text-neutral-950">
            Add a new client access role
          </h1>
          <p className="text-[13px] text-neutral-600">
            Add or edit a name for this role and select the permissions it should have
          </p>
        </div>

        {/* Form Row: Role name, Role description, Category */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-4 space-y-1.5">
            <label
              htmlFor="role-name-input"
              className="block text-[12px] font-medium text-neutral-600"
            >
              Role name
            </label>
            <input
              id="role-name-input"
              type="text"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Junior Accountant"
              className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-5 space-y-1.5">
            <label
              htmlFor="role-desc-input"
              className="block text-[12px] font-medium text-neutral-600"
            >
              Role description
            </label>
            <input
              id="role-desc-input"
              type="text"
              value={roleDescription}
              onChange={(e) => setRoleDescription(e.target.value)}
              placeholder="Bookkeeping, no money out"
              className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3 space-y-1.5">
            <label
              htmlFor="role-cat-select"
              className="block text-[12px] font-medium text-neutral-600"
            >
              Role group
            </label>
            <select
              id="role-cat-select"
              value={roleCategory}
              onChange={(e) => setRoleCategory(e.target.value as RoleCategory)}
              className="h-9 w-full rounded-none border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              {ROLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Full-bleed Accordion Permission Matrix (13 Modules) */}
        <div className="space-y-3">
          {ROLE_MODULES.map((modName) => {
            const rows = sections[modName] || DEFAULT_ROLE_SECTIONS[modName] || [];
            const isOpen = Boolean(expandedModules[modName]) || modParam === modName;
            const summary = computeSectionSummary(rows);
            const subtitle = MODULE_SUBTITLES[modName];

            return (
              <div
                key={modName}
                className="w-full rounded-none border border-slate-200 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleModule(modName)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-neutral-50 transition-colors"
                >
                  <div>
                    <h3 className="text-[14px] font-semibold text-neutral-950">{modName}</h3>
                    {!isOpen && (
                      <p className="mt-0.5 text-[12px] text-neutral-600">{summary}</p>
                    )}
                    {subtitle && (
                      <p className="mt-0.5 text-[11px] text-neutral-500">{subtitle}</p>
                    )}
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform ${
                      isOpen ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-neutral-200 px-6 py-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                          <th className="w-10 py-2 px-3 text-center" />
                          <th className="py-2 px-3">ACCESS</th>
                          <th className="w-20 py-2 px-3 text-center">VIEW</th>
                          <th className="w-20 py-2 px-3 text-center">CREATE</th>
                          <th className="w-20 py-2 px-3 text-center">EDIT</th>
                          <th className="w-20 py-2 px-3 text-center">DELETE</th>
                          <th className="w-20 py-2 px-3 text-center">PAY</th>
                          <th className="w-20 py-2 px-3 text-center">APPROVE</th>
                          <th className="w-20 py-2 px-3 text-center">SUBMIT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 text-[13px] text-neutral-900">
                        {rows.map((row) => (
                          <tr key={row.id} className="hover:bg-neutral-50/70">
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={row.access}
                                onChange={() =>
                                  handleTogglePermission(modName, row.id, 'access')
                                }
                                aria-label={`${modName} ${row.label} access`}
                                className="h-4 w-4 cursor-pointer rounded-none border-slate-300 accent-blue-700"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              {row.label === 'All access' ? (
                                <strong className="font-semibold text-neutral-950">
                                  {row.label}
                                </strong>
                              ) : row.note ? (
                                <span>
                                  {row.label}:{' '}
                                  <span className="text-neutral-500">{row.note}</span>
                                </span>
                              ) : (
                                <span>{row.label}</span>
                              )}
                            </td>
                            {(['view', 'create', 'edit', 'del', 'pay', 'approve', 'submit'] as const).map(
                              (colKey) => {
                                const hasCell = typeof row[colKey] === 'boolean';
                                return (
                                  <td key={colKey} className="py-2.5 px-3 text-center">
                                    {hasCell ? (
                                      <input
                                        type="checkbox"
                                        checked={Boolean(row[colKey])}
                                        onChange={() =>
                                          handleTogglePermission(modName, row.id, colKey)
                                        }
                                        aria-label={`${modName} ${row.label} ${colKey}`}
                                        className="h-4 w-4 cursor-pointer rounded-none border-slate-300 accent-blue-700"
                                      />
                                    ) : null}
                                  </td>
                                );
                              }
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-5 pb-6">
          <div>
            {selectedRoleId !== 'new' && accessRoles.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteCurrentRole}
                className="inline-flex h-9 items-center gap-1.5 rounded-none border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete role</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleSaveRole}
            className="inline-flex h-9 items-center rounded-none bg-blue-700 px-6 text-[13px] font-medium text-white hover:bg-blue-800"
          >
            Save role
          </button>
        </div>
      </div>
    </div>
  );
}
