'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  MessageSquare,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useWorkspace,
  type EmployeeDocumentRecord,
  type EmployeePerformanceRecord,
  type EmployeeRecord,
  type EmployeeTimeOffRecord,
} from '@/components/WorkspaceContext';

interface EmployeesWorkflowProps {
  openNewOnMount?: boolean;
}

type ProfileTabId = 'personal' | 'job-pay' | 'time-off' | 'performance' | 'documents';
type EditSectionType =
  | null
  | 'employment'
  | 'job'
  | 'personal'
  | 'contact'
  | 'emergency';

export default function EmployeesWorkflow({
  openNewOnMount = false,
}: EmployeesWorkflowProps) {
  const {
    employees,
    saveEmployee,
    toggleEmployeeStatus,
    deleteEmployee,
    addEmployeeNote,
    showToast,
  } = useWorkspace();

  const [view, setView] = useState<'landing' | 'profile'>('landing');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<ProfileTabId>('job-pay');

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Active' | 'Inactive' | 'All'>('Active');
  const [rowsPerPage, setRowsPerPage] = useState<10 | 25 | 50>(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Customize drawer state
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [accOpen, setAccOpen] = useState<{ rows: boolean; columns: boolean }>({
    rows: true,
    columns: true,
  });
  const [visibleCols, setVisibleCols] = useState({
    name: true,
    email: true,
    phone: true,
    status: true,
    hireDate: false,
  });

  // Add employee modal
  const [addModalOpen, setAddModalOpen] = useState(openNewOnMount);
  const [newFirstName, setNewFirstName] = useState('');
  const [newMiddleInitial, setNewMiddleInitial] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newHireDate, setNewHireDate] = useState('');
  const [addError, setAddError] = useState('');

  // Menus & auxiliary modals
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [workforceModalOpen, setWorkforceModalOpen] = useState(false);
  const [checkrModalOpen, setCheckrModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');

  // Inline profile section editor
  const [editSection, setEditSection] = useState<EditSectionType>(null);
  const [editDraft, setEditDraft] = useState<Partial<EmployeeRecord>>({});

  // Time off / Performance / Document quick modals
  const [timeOffModalOpen, setTimeOffModalOpen] = useState(false);
  const [timeOffDraft, setTimeOffDraft] = useState({
    type: 'Paid Time Off (PTO)',
    startDate: '12/20/2026',
    endDate: '12/21/2026',
    hours: '8',
  });
  const [perfModalOpen, setPerfModalOpen] = useState(false);
  const [perfDraft, setPerfDraft] = useState({
    date: '12/13/2026',
    reviewer: 'Manager',
    rating: 'Exceeds expectations',
    summary: '',
  });

  const activeCount = useMemo(
    () => employees.filter((e) => e.status === 'Active').length,
    [employees]
  );
  const inactiveCount = useMemo(
    () => employees.filter((e) => e.status === 'Inactive').length,
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((e) => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.displayName.toLowerCase().includes(q) ||
        e.firstName.toLowerCase().includes(q) ||
        e.lastName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.jobTitle.toLowerCase().includes(q)
      );
    });
  }, [employees, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEmployees = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredEmployees.slice(start, start + rowsPerPage);
  }, [filteredEmployees, safePage, rowsPerPage]);

  const selectedEmployee = useMemo(
    () =>
      employees.find((e) => e.id === selectedEmployeeId) || employees[0] || null,
    [employees, selectedEmployeeId]
  );

  const handleOpenProfile = (emp: EmployeeRecord) => {
    setSelectedEmployeeId(emp.id);
    setProfileTab('job-pay');
    setView('profile');
    setOpenRowMenuId(null);
  };

  const handleAddEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fn = newFirstName.trim();
    const ln = newLastName.trim();
    if (!fn || !ln) {
      setAddError('First name and last name are required.');
      return;
    }
    const created = saveEmployee({
      firstName: fn,
      middleInitial: newMiddleInitial.trim(),
      lastName: ln,
      preferredFirstName: fn,
      displayName: `${fn} ${ln}`,
      email: newEmail.trim(),
      phone: '',
      mobile: '',
      address: '',
      hireDate: newHireDate.trim() || '12/13/2026',
      employeeId: '',
      printOnCheckName: `${fn} ${ln}`,
      jobTitle: '',
      manager: '',
      employmentType: '',
      department: '',
      title: '',
      gender: '',
      ssnMasked: '',
      birthdate: '',
      emergencyContactName: '',
      emergencyContactRelation: '',
      emergencyContactPhone: '',
      status: 'Active',
      notes: [],
      timeOff: [],
      performance: [],
      documents: [],
    });
    setNewFirstName('');
    setNewMiddleInitial('');
    setNewLastName('');
    setNewEmail('');
    setNewHireDate('');
    setAddError('');
    setAddModalOpen(false);
    setStatusFilter('Active');
    setSelectedEmployeeId(created.id);
  };

  const openEditModal = (section: EditSectionType) => {
    if (!selectedEmployee) return;
    setEditDraft({ ...selectedEmployee });
    setEditSection(section);
  };

  const saveEditSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    const fn = (editDraft.firstName ?? selectedEmployee.firstName).trim();
    const ln = (editDraft.lastName ?? selectedEmployee.lastName).trim();
    saveEmployee({
      ...selectedEmployee,
      ...editDraft,
      firstName: fn || selectedEmployee.firstName,
      lastName: ln || selectedEmployee.lastName,
      displayName: `${fn || selectedEmployee.firstName} ${ln || selectedEmployee.lastName}`,
    });
    setEditSection(null);
  };

  const handleAddTimeOff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    const nextItem: EmployeeTimeOffRecord = {
      id: `to-${Date.now()}`,
      type: timeOffDraft.type,
      startDate: timeOffDraft.startDate,
      endDate: timeOffDraft.endDate,
      hours: Number(timeOffDraft.hours) || 8,
      status: 'Approved',
    };
    saveEmployee({
      ...selectedEmployee,
      timeOff: [nextItem, ...selectedEmployee.timeOff],
    });
    setTimeOffModalOpen(false);
  };

  const handleAddPerformance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !perfDraft.summary.trim()) return;
    const nextItem: EmployeePerformanceRecord = {
      id: `perf-${Date.now()}`,
      date: perfDraft.date,
      reviewer: perfDraft.reviewer || 'Manager',
      rating: perfDraft.rating,
      summary: perfDraft.summary.trim(),
    };
    saveEmployee({
      ...selectedEmployee,
      performance: [nextItem, ...selectedEmployee.performance],
    });
    setPerfDraft({ ...perfDraft, summary: '' });
    setPerfModalOpen(false);
  };

  const handleDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedEmployee || !e.target.files || e.target.files.length === 0) return;
    const newDocs: EmployeeDocumentRecord[] = Array.from(e.target.files).map((f, idx) => ({
      id: `doc-${Date.now()}-${idx}`,
      name: f.name,
      category: 'HR & Onboarding',
      uploadedAt: '12/13/2026',
    }));
    saveEmployee({
      ...selectedEmployee,
      documents: [...newDocs, ...selectedEmployee.documents],
    });
    e.target.value = '';
  };

  const startIdx = filteredEmployees.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1;
  const endIdx = Math.min(safePage * rowsPerPage, filteredEmployees.length);

  return (
    <div className="min-h-full bg-white text-neutral-900">
      {view === 'landing' ? (
        <div className="mx-auto w-full max-w-[1440px] space-y-6 bg-white px-4 py-6 sm:px-8">
          {/* Unified Breadcrumb & Aligned Header */}
          <div className="space-y-2 border-b border-neutral-200 pb-4">
            <div className="flex items-center gap-1.5 text-[12px] text-neutral-500">
              <span>Contacts</span>
              <span>/</span>
              <span className="font-medium text-neutral-900">Employees</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950">
                Employees
              </h1>
              <button
                type="button"
                onClick={() => setFeedbackModalOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
              >
                <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
                <span>Give feedback</span>
              </button>
            </div>
          </div>

          {/* Workforce Banner — Pure White Token */}
            <div className="flex flex-col gap-5 rounded-xl border border-neutral-200 bg-white p-6 sm:flex-row sm:items-center">
              <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500">
                <Users className="h-8 w-8 text-emerald-700" />
              </div>
              <div className="flex-1">
                <h2 className="text-[17px] font-semibold text-neutral-950">
                  Pay and manage your team with Workforce
                </h2>
                <p className="mt-1 text-[13px] text-neutral-600">
                  Run payroll, track time, and handle HR for the employees you add. Automated
                  workflows handle the routine work.
                </p>
                <button
                  type="button"
                  onClick={() => setWorkforceModalOpen(true)}
                  className="mt-3.5 inline-flex h-8 items-center rounded-md bg-emerald-800 px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-emerald-900"
                >
                  Explore Workforce plans
                </button>
              </div>
            </div>

            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search by name"
                    className="h-9 w-60 rounded-md border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter employees by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as 'Active' | 'Inactive' | 'All');
                    setCurrentPage(1);
                  }}
                  className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="Active">Active ({activeCount})</option>
                  <option value="Inactive">Inactive ({inactiveCount})</option>
                  <option value="All">All ({employees.length})</option>
                </select>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-900 transition-colors hover:bg-neutral-50"
                >
                  <Plus className="h-3.5 w-3.5 text-neutral-600" />
                  <span>Add employee</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3.5 text-[13px] font-medium text-neutral-900 transition-colors hover:bg-neutral-50"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-600" />
                  <span>Customize</span>
                </button>
              </div>
            </div>

            <div className="text-[12.5px] text-neutral-600">
              Showing {filteredEmployees.length} of {employees.length} employee
              {employees.length === 1 ? '' : 's'} {' | '}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('All');
                  setCurrentPage(1);
                }}
                className="font-medium text-[#0056b3] hover:underline"
              >
                Show all employees
              </button>
            </div>

            {/* Employees Table */}
            <div className="overflow-visible rounded-lg border border-neutral-200 bg-white">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-neutral-200 bg-white text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    {visibleCols.name && <th className="px-4 py-3">Name</th>}
                    {visibleCols.email && <th className="px-4 py-3">Email address</th>}
                    {visibleCols.phone && <th className="px-4 py-3">Phone number</th>}
                    {visibleCols.status && <th className="px-4 py-3">Status</th>}
                    {visibleCols.hireDate && <th className="px-4 py-3">Hire date</th>}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-[13px]">
                  {paginatedEmployees.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-[13px] text-neutral-500"
                      >
                        No employees match the current filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedEmployees.map((emp) => {
                      const initial = (emp.firstName[0] || emp.displayName[0] || 'E').toUpperCase();
                      const menuOpen = openRowMenuId === emp.id;
                      return (
                        <tr
                          key={emp.id}
                          onClick={() => handleOpenProfile(emp)}
                          className="cursor-pointer transition-colors hover:bg-neutral-50/70"
                        >
                          {visibleCols.name && (
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-[13px] font-semibold text-neutral-700">
                                  {initial}
                                </div>
                                <div>
                                  <div className="font-medium text-neutral-950">
                                    {emp.lastName}, {emp.firstName}
                                  </div>
                                  <div className="text-[11.5px] text-neutral-500">
                                    {emp.jobTitle || '-'}
                                  </div>
                                </div>
                              </div>
                            </td>
                          )}
                          {visibleCols.email && (
                            <td className="px-4 py-3 text-neutral-700">
                              {emp.email || '-'}
                            </td>
                          )}
                          {visibleCols.phone && (
                            <td className="px-4 py-3 text-neutral-700">
                              {emp.phone || '-'}
                            </td>
                          )}
                          {visibleCols.status && (
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                                  emp.status === 'Active'
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'bg-neutral-100 text-neutral-600'
                                }`}
                              >
                                {emp.status}
                              </span>
                            </td>
                          )}
                          {visibleCols.hireDate && (
                            <td className="px-4 py-3 text-neutral-700">
                              {emp.hireDate || '-'}
                            </td>
                          )}
                          <td
                            className="relative px-4 py-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              aria-label={`Actions for ${emp.displayName}`}
                              onClick={() =>
                                setOpenRowMenuId(menuOpen ? null : emp.id)
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {menuOpen && (
                              <>
                                <div
                                  className="fixed inset-0 z-20"
                                  onClick={() => setOpenRowMenuId(null)}
                                />
                                <div className="absolute right-4 top-11 z-30 w-40 rounded-lg border border-neutral-200 bg-white py-1 text-left shadow-lg">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenProfile(emp)}
                                    className="block w-full px-3 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                  >
                                    View profile
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedEmployeeId(emp.id);
                                      setView('profile');
                                      setOpenRowMenuId(null);
                                      setEditDraft({ ...emp });
                                      setEditSection('job');
                                    }}
                                    className="block w-full px-3 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                  >
                                    Edit details
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      toggleEmployeeStatus(emp.id);
                                      setOpenRowMenuId(null);
                                    }}
                                    className="block w-full px-3 py-1.5 text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                  >
                                    {emp.status === 'Active' ? 'Make inactive' : 'Make active'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteEmployee(emp.id);
                                      setOpenRowMenuId(null);
                                    }}
                                    className="block w-full px-3 py-1.5 text-[12.5px] text-red-600 hover:bg-red-50"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex items-center justify-end gap-4 text-[12.5px] text-neutral-600">
              <span>
                {startIdx}-{endIdx} of {filteredEmployees.length} items
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
      ) : selectedEmployee ? (
        /* ---------- PROFILE VIEW ---------- */
        <div className="mx-auto w-full max-w-[1440px] bg-white px-4 py-6 sm:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
            <button
              type="button"
              onClick={() => setView('landing')}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-700 hover:text-neutral-950"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back to Employee list</span>
            </button>
            <button
              type="button"
              onClick={() => setFeedbackModalOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
            >
              <MessageSquare className="h-3.5 w-3.5 text-neutral-500" />
              <span>Give feedback</span>
            </button>
          </div>

          <div>
            {/* Profile Header */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-neutral-200 bg-white text-lg font-semibold text-neutral-700">
                  {(selectedEmployee.firstName[0] || 'E').toUpperCase()}
                </div>
                <div className="flex items-center gap-3">
                  <h1 className="text-[22px] font-medium text-neutral-950">
                    {selectedEmployee.firstName} {selectedEmployee.lastName}
                    {selectedEmployee.preferredFirstName
                      ? ` (${selectedEmployee.preferredFirstName})`
                      : ''}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                      selectedEmployee.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {selectedEmployee.status}
                  </span>
                </div>
              </div>

              <div className="relative flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setNotesModalOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>
                    Notes
                    {selectedEmployee.notes.length > 0
                      ? ` (${selectedEmployee.notes.length})`
                      : ''}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Employee profile actions"
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {profileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-10 z-30 w-44 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          openEditModal('employment');
                        }}
                        className="block w-full px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                      >
                        Edit employment
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleEmployeeStatus(selectedEmployee.id);
                          setProfileMenuOpen(false);
                        }}
                        className="block w-full px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                      >
                        {selectedEmployee.status === 'Active'
                          ? 'Mark inactive'
                          : 'Mark active'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteEmployee(selectedEmployee.id);
                          setProfileMenuOpen(false);
                          setView('landing');
                        }}
                        className="block w-full px-3 py-1.5 text-left text-[12.5px] text-red-600 hover:bg-red-50"
                      >
                        Delete employee
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Profile Tabs */}
            <div className="mb-6 flex flex-wrap gap-7 border-b border-neutral-200">
              {(
                [
                  { id: 'personal', label: 'Personal', hasCaret: false },
                  { id: 'job-pay', label: 'Job & pay', hasCaret: false },
                  { id: 'time-off', label: 'Time off', hasCaret: true },
                  { id: 'performance', label: 'Performance', hasCaret: true },
                  { id: 'documents', label: 'Documents', hasCaret: true },
                ] as { id: ProfileTabId; label: string; hasCaret: boolean }[]
              ).map((tab) => {
                const active = profileTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setProfileTab(tab.id)}
                    className={`inline-flex items-center gap-1 border-b-2 pb-3 text-[13px] font-medium transition-colors ${
                      active
                        ? 'border-neutral-950 text-neutral-950'
                        : 'border-transparent text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.hasCaret && <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>

            {/* Tab: Job & pay */}
            {profileTab === 'job-pay' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Employment details */}
                <div className="rounded-xl border border-neutral-200 bg-white p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-[16px] font-medium text-neutral-950">
                      Employment details
                    </h3>
                    <button
                      type="button"
                      onClick={() => openEditModal('employment')}
                      className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                      aria-label="Edit employment details"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Hire date</div>
                      <div className="mt-0.5 text-[13px] font-medium text-neutral-900">
                        {selectedEmployee.hireDate || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Employee ID</div>
                      <div
                        className={`mt-0.5 text-[13px] ${
                          selectedEmployee.employeeId
                            ? 'font-medium text-neutral-900'
                            : 'text-neutral-400'
                        }`}
                      >
                        {selectedEmployee.employeeId || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">
                        Name to print on checks
                      </div>
                      <div className="mt-0.5 text-[13px] font-medium text-neutral-900">
                        {selectedEmployee.printOnCheckName || selectedEmployee.displayName}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Job details */}
                <div className="rounded-xl border border-neutral-200 bg-white p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-[16px] font-medium text-neutral-950">Job details</h3>
                    <button
                      type="button"
                      onClick={() => openEditModal('job')}
                      className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                      aria-label="Edit job details"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Job title</div>
                      <div
                        className={`mt-0.5 text-[13px] ${
                          selectedEmployee.jobTitle
                            ? 'font-medium text-neutral-900'
                            : 'text-neutral-400'
                        }`}
                      >
                        {selectedEmployee.jobTitle || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Employment status</div>
                      <div className="mt-0.5 text-[13px] font-medium text-neutral-900">
                        {selectedEmployee.status}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Manager</div>
                      <div
                        className={`mt-0.5 text-[13px] ${
                          selectedEmployee.manager
                            ? 'font-medium text-neutral-900'
                            : 'text-neutral-400'
                        }`}
                      >
                        {selectedEmployee.manager || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Employment type</div>
                      <div
                        className={`mt-0.5 text-[13px] ${
                          selectedEmployee.employmentType
                            ? 'font-medium text-neutral-900'
                            : 'text-neutral-400'
                        }`}
                      >
                        {selectedEmployee.employmentType || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Department</div>
                      <div
                        className={`mt-0.5 text-[13px] ${
                          selectedEmployee.department
                            ? 'font-medium text-neutral-900'
                            : 'text-neutral-400'
                        }`}
                      >
                        {selectedEmployee.department || '-'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Background check */}
                <div className="flex flex-col rounded-xl border border-neutral-200 bg-white p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-[16px] font-medium text-neutral-950">
                      Background check
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCheckrModalOpen(true)}
                      className="inline-flex h-7 items-center gap-1 rounded border border-neutral-300 bg-white px-2.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      <span>Sign up</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mb-4 text-[13px] text-neutral-600">
                    Sign up to run your first background check. Starts at $29.99. Terms apply.
                  </p>
                  <div className="mt-auto flex items-center gap-1.5 text-[11.5px] text-neutral-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Powered by</span>
                    <strong className="text-neutral-900">checkr</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Personal */}
            {profileTab === 'personal' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Personal info */}
                <div className="rounded-xl border border-neutral-200 bg-white p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-[16px] font-medium text-neutral-950">Personal info</h3>
                    <button
                      type="button"
                      onClick={() => openEditModal('personal')}
                      className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                      aria-label="Edit personal info"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Title</div>
                      <div className="mt-0.5 text-[13px] text-neutral-900">
                        {selectedEmployee.title || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Gender</div>
                      <div className="mt-0.5 text-[13px] text-neutral-900">
                        {selectedEmployee.gender || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Name</div>
                      <div className="mt-0.5 text-[13px] font-medium text-neutral-900">
                        {selectedEmployee.firstName} {selectedEmployee.lastName}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">
                        Social Security number
                      </div>
                      <div className="mt-0.5 text-[13px] text-neutral-900">
                        {selectedEmployee.ssnMasked || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">
                        Preferred first name
                      </div>
                      <div className="mt-0.5 text-[13px] font-medium text-neutral-900">
                        {selectedEmployee.preferredFirstName || selectedEmployee.firstName}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-neutral-500">Birthdate</div>
                      <div className="mt-0.5 text-[13px] text-neutral-900">
                        {selectedEmployee.birthdate || '-'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact info */}
                <div className="flex flex-col rounded-xl border border-neutral-200 bg-white p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-[16px] font-medium text-neutral-950">Contact info</h3>
                    <button
                      type="button"
                      onClick={() => openEditModal('contact')}
                      className="inline-flex h-7 items-center rounded border border-neutral-300 bg-white px-2.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      {selectedEmployee.email || selectedEmployee.phone ? 'Edit' : 'Add'}
                    </button>
                  </div>
                  {selectedEmployee.email || selectedEmployee.phone || selectedEmployee.address ? (
                    <div className="space-y-3 text-[13px]">
                      <div>
                        <div className="text-[11.5px] text-neutral-500">Email</div>
                        <div className="font-medium text-neutral-900">
                          {selectedEmployee.email || '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11.5px] text-neutral-500">Phone</div>
                        <div className="font-medium text-neutral-900">
                          {selectedEmployee.phone || '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11.5px] text-neutral-500">Home address</div>
                        <div className="font-medium text-neutral-900">
                          {selectedEmployee.address || '-'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-500">
                        <Phone className="h-4 w-4" />
                      </div>
                      <p className="max-w-xs text-[13px] text-neutral-600">
                        Add {selectedEmployee.firstName}&apos;s contact info so you can reach out if
                        you need to.
                      </p>
                    </div>
                  )}
                </div>

                {/* Emergency contact */}
                <div className="flex flex-col rounded-xl border border-neutral-200 bg-white p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-[16px] font-medium text-neutral-950">
                      Emergency contact
                    </h3>
                    <button
                      type="button"
                      onClick={() => openEditModal('emergency')}
                      className="inline-flex h-7 items-center rounded border border-neutral-300 bg-white px-2.5 text-[12px] font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      {selectedEmployee.emergencyContactName ? 'Edit' : 'Add'}
                    </button>
                  </div>
                  {selectedEmployee.emergencyContactName ? (
                    <div className="grid grid-cols-2 gap-4 text-[13px]">
                      <div>
                        <div className="text-[11.5px] text-neutral-500">Name</div>
                        <div className="font-medium text-neutral-900">
                          {selectedEmployee.emergencyContactName}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11.5px] text-neutral-500">Relationship</div>
                        <div className="font-medium text-neutral-900">
                          {selectedEmployee.emergencyContactRelation || '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11.5px] text-neutral-500">Phone</div>
                        <div className="font-medium text-neutral-900">
                          {selectedEmployee.emergencyContactPhone || '-'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-500">
                        <Plus className="h-4 w-4" />
                      </div>
                      <p className="max-w-xs text-[13px] text-neutral-600">
                        Add someone to reach if there&apos;s an emergency, like a spouse, partner,
                        or friend.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Time off */}
            {profileTab === 'time-off' && (
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-emerald-700" />
                    <h3 className="text-[16px] font-medium text-neutral-950">Time off</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTimeOffModalOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add time off</span>
                  </button>
                </div>
                {selectedEmployee.timeOff.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-neutral-500">
                    No time off records logged yet for {selectedEmployee.displayName}.
                  </p>
                ) : (
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-neutral-200 text-[11px] font-semibold uppercase text-neutral-500">
                        <th className="py-2.5 pr-4">Policy</th>
                        <th className="py-2.5 pr-4">Dates</th>
                        <th className="py-2.5 pr-4 text-right">Hours</th>
                        <th className="py-2.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {selectedEmployee.timeOff.map((row) => (
                        <tr key={row.id}>
                          <td className="py-3 pr-4 font-medium">{row.type}</td>
                          <td className="py-3 pr-4 text-neutral-600">
                            {row.startDate} – {row.endDate}
                          </td>
                          <td className="py-3 pr-4 text-right tabular-nums">{row.hours}</td>
                          <td className="py-3 text-right">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Tab: Performance */}
            {profileTab === 'performance' && (
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-emerald-700" />
                    <h3 className="text-[16px] font-medium text-neutral-950">Performance</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPerfModalOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add review</span>
                  </button>
                </div>
                {selectedEmployee.performance.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-neutral-500">
                    No performance reviews recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedEmployee.performance.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-lg border border-neutral-200 bg-white p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-neutral-950">{rev.rating}</span>
                          <span className="text-[12px] text-neutral-500">
                            {rev.date} · Reviewed by {rev.reviewer}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] text-neutral-700">{rev.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Documents */}
            {profileTab === 'documents' && (
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-700" />
                    <h3 className="text-[16px] font-medium text-neutral-950">Documents</h3>
                  </div>
                  <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload document</span>
                    <input
                      type="file"
                      multiple
                      onChange={handleDocumentUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {selectedEmployee.documents.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-neutral-500">
                    No employee documents uploaded yet (W-4, I-9, offer letters).
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-100">
                    {selectedEmployee.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between py-3 text-[13px]"
                      >
                        <div>
                          <div className="font-medium text-neutral-950">{doc.name}</div>
                          <div className="text-[11.5px] text-neutral-500">
                            {doc.category} · Uploaded {doc.uploadedAt}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            saveEmployee({
                              ...selectedEmployee,
                              documents: selectedEmployee.documents.filter(
                                (d) => d.id !== doc.id
                              ),
                            })
                          }
                          className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                          aria-label={`Remove ${doc.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* ---------- CUSTOMIZE SLIDE-OVER DRAWER ---------- */}
      <AnimatePresence>
        {customizeOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCustomizeOpen(false)}
              className="fixed inset-0 bg-black/25"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-80 flex-col border-l border-neutral-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <h2 className="text-[16px] font-medium text-neutral-950">Customize</h2>
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-neutral-200">
                <div>
                  <button
                    type="button"
                    onClick={() => setAccOpen((p) => ({ ...p, rows: !p.rows }))}
                    className="flex w-full items-center justify-between px-6 py-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
                  >
                    <span>Rows</span>
                    <ChevronRight
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        accOpen.rows ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {accOpen.rows && (
                    <div className="space-y-2 px-6 pb-4">
                      {([10, 25, 50] as const).map((n) => (
                        <label
                          key={n}
                          className="flex cursor-pointer items-center gap-2.5 text-[13px] text-neutral-700"
                        >
                          <input
                            type="radio"
                            name="empRows"
                            checked={rowsPerPage === n}
                            onChange={() => {
                              setRowsPerPage(n);
                              setCurrentPage(1);
                            }}
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>{n} rows per page</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setAccOpen((p) => ({ ...p, columns: !p.columns }))}
                    className="flex w-full items-center justify-between px-6 py-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-50"
                  >
                    <span>Columns</span>
                    <ChevronRight
                      className={`h-4 w-4 text-neutral-500 transition-transform ${
                        accOpen.columns ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {accOpen.columns && (
                    <div className="space-y-2 px-6 pb-4">
                      {(
                        [
                          { key: 'name', label: 'Name' },
                          { key: 'email', label: 'Email address' },
                          { key: 'phone', label: 'Phone number' },
                          { key: 'status', label: 'Status' },
                          { key: 'hireDate', label: 'Hire date' },
                        ] as { key: keyof typeof visibleCols; label: string }[]
                      ).map((col) => (
                        <label
                          key={col.key}
                          className="flex cursor-pointer items-center gap-2.5 text-[13px] text-neutral-700"
                        >
                          <input
                            type="checkbox"
                            checked={visibleCols[col.key]}
                            onChange={() =>
                              setVisibleCols((prev) => ({
                                ...prev,
                                [col.key]: !prev[col.key],
                              }))
                            }
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span>{col.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- ADD EMPLOYEE MODAL ---------- */}
      <AnimatePresence>
        {addModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAddModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-8 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="absolute right-4 top-4 rounded p-1 text-neutral-500 hover:bg-neutral-100"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
              <h2 className="mb-6 text-[20px] font-medium text-neutral-950">
                Who&apos;s your new team member?
              </h2>
              <form onSubmit={handleAddEmployeeSubmit} className="space-y-4">
                {addError && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                    {addError}
                  </p>
                )}
                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-5">
                    <label className="mb-1 block text-[11.5px] font-medium text-neutral-600">
                      First name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newFirstName}
                      onChange={(e) => setNewFirstName(e.target.value)}
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-[11.5px] font-medium text-neutral-600">
                      M.I.
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={newMiddleInitial}
                      onChange={(e) => setNewMiddleInitial(e.target.value)}
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div className="col-span-5">
                    <label className="mb-1 block text-[11.5px] font-medium text-neutral-600">
                      Last name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newLastName}
                      onChange={(e) => setNewLastName(e.target.value)}
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-600">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="w-1/2">
                  <label className="mb-1 block text-[11.5px] font-medium text-neutral-600">
                    Hire date
                  </label>
                  <input
                    type="text"
                    placeholder="mm/dd/yyyy"
                    value={newHireDate}
                    onChange={(e) => setNewHireDate(e.target.value)}
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px] focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="flex justify-center pt-3">
                  <button
                    type="submit"
                    className="h-9 rounded-md bg-emerald-800 px-6 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Add employee
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- INLINE SECTION EDIT MODAL ---------- */}
      <AnimatePresence>
        {editSection && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditSection(null)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  {editSection === 'employment' && 'Edit employment details'}
                  {editSection === 'job' && 'Edit job details'}
                  {editSection === 'personal' && 'Edit personal info'}
                  {editSection === 'contact' && 'Edit contact info'}
                  {editSection === 'emergency' && 'Edit emergency contact'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditSection(null)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={saveEditSection} className="space-y-3">
                {editSection === 'employment' && (
                  <>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Hire date
                      </label>
                      <input
                        type="text"
                        value={editDraft.hireDate || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, hireDate: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Employee ID
                      </label>
                      <input
                        type="text"
                        value={editDraft.employeeId || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, employeeId: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Name to print on checks
                      </label>
                      <input
                        type="text"
                        value={editDraft.printOnCheckName || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({
                            ...p,
                            printOnCheckName: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                  </>
                )}

                {editSection === 'job' && (
                  <>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Job title
                      </label>
                      <input
                        type="text"
                        value={editDraft.jobTitle || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, jobTitle: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Manager
                      </label>
                      <input
                        type="text"
                        value={editDraft.manager || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, manager: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[12px] text-neutral-600">
                          Employment type
                        </label>
                        <select
                          value={editDraft.employmentType || ''}
                          onChange={(e) =>
                            setEditDraft((p) => ({
                              ...p,
                              employmentType: e.target.value,
                            }))
                          }
                          className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                        >
                          <option value="">Select...</option>
                          <option value="Full-time">Full-time</option>
                          <option value="Part-time">Part-time</option>
                          <option value="Contractor">Contractor</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[12px] text-neutral-600">
                          Department
                        </label>
                        <input
                          type="text"
                          value={editDraft.department || ''}
                          onChange={(e) =>
                            setEditDraft((p) => ({
                              ...p,
                              department: e.target.value,
                            }))
                          }
                          className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                        />
                      </div>
                    </div>
                  </>
                )}

                {editSection === 'personal' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">Title</label>
                      <input
                        type="text"
                        value={editDraft.title || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, title: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">Gender</label>
                      <input
                        type="text"
                        value={editDraft.gender || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, gender: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        First name
                      </label>
                      <input
                        type="text"
                        value={editDraft.firstName || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, firstName: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Last name
                      </label>
                      <input
                        type="text"
                        value={editDraft.lastName || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, lastName: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Preferred first name
                      </label>
                      <input
                        type="text"
                        value={editDraft.preferredFirstName || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({
                            ...p,
                            preferredFirstName: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Birthdate
                      </label>
                      <input
                        type="text"
                        placeholder="mm/dd/yyyy"
                        value={editDraft.birthdate || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, birthdate: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        SSN (last 4 digits / masked)
                      </label>
                      <input
                        type="text"
                        placeholder="***-**-1234"
                        value={editDraft.ssnMasked || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, ssnMasked: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                  </div>
                )}

                {editSection === 'contact' && (
                  <>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">Email</label>
                      <input
                        type="email"
                        value={editDraft.email || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, email: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Phone number
                      </label>
                      <input
                        type="text"
                        value={editDraft.phone || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, phone: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Home address
                      </label>
                      <input
                        type="text"
                        value={editDraft.address || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, address: e.target.value }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                  </>
                )}

                {editSection === 'emergency' && (
                  <>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Contact name
                      </label>
                      <input
                        type="text"
                        value={editDraft.emergencyContactName || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({
                            ...p,
                            emergencyContactName: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Relationship
                      </label>
                      <input
                        type="text"
                        value={editDraft.emergencyContactRelation || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({
                            ...p,
                            emergencyContactRelation: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-neutral-600">
                        Phone number
                      </label>
                      <input
                        type="text"
                        value={editDraft.emergencyContactPhone || ''}
                        onChange={(e) =>
                          setEditDraft((p) => ({
                            ...p,
                            emergencyContactPhone: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                      />
                    </div>
                  </>
                )}

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditSection(null)}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- NOTES MODAL ---------- */}
      <AnimatePresence>
        {notesModalOpen && selectedEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNotesModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-neutral-950">
                  Notes · {selectedEmployee.displayName}
                </h3>
                <button
                  type="button"
                  onClick={() => setNotesModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteInput.trim()) return;
                  addEmployeeNote(selectedEmployee.id, noteInput);
                  setNoteInput('');
                }}
                className="mb-4 space-y-2.5"
              >
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Write an internal HR or onboarding note..."
                  className="w-full rounded-md border border-neutral-300 bg-white p-2.5 text-[13px] focus:border-emerald-700 focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="h-8 rounded-md bg-emerald-800 px-3.5 text-[12.5px] font-medium text-white hover:bg-emerald-900"
                  >
                    Add note
                  </button>
                </div>
              </form>
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {selectedEmployee.notes.length === 0 ? (
                  <p className="text-[12.5px] text-neutral-500">No notes added yet.</p>
                ) : (
                  selectedEmployee.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-neutral-200 bg-white p-3 text-[12.5px]"
                    >
                      <p className="text-neutral-900">{n.text}</p>
                      <span className="mt-1 block text-[11px] text-neutral-400">
                        {n.createdAt.slice(0, 10)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- TIME OFF MODAL ---------- */}
      <AnimatePresence>
        {timeOffModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTimeOffModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Add time off</h3>
                <button
                  type="button"
                  onClick={() => setTimeOffModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAddTimeOff} className="space-y-3">
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">Policy</label>
                  <select
                    value={timeOffDraft.type}
                    onChange={(e) =>
                      setTimeOffDraft((p) => ({ ...p, type: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                  >
                    <option>Paid Time Off (PTO)</option>
                    <option>Sick Leave</option>
                    <option>Unpaid Leave</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      Start date
                    </label>
                    <input
                      type="text"
                      value={timeOffDraft.startDate}
                      onChange={(e) =>
                        setTimeOffDraft((p) => ({ ...p, startDate: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      End date
                    </label>
                    <input
                      type="text"
                      value={timeOffDraft.endDate}
                      onChange={(e) =>
                        setTimeOffDraft((p) => ({ ...p, endDate: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">Hours</label>
                  <input
                    type="number"
                    min="1"
                    value={timeOffDraft.hours}
                    onChange={(e) =>
                      setTimeOffDraft((p) => ({ ...p, hours: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTimeOffModalOpen(false)}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- PERFORMANCE REVIEW MODAL ---------- */}
      <AnimatePresence>
        {perfModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPerfModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Add performance review</h3>
                <button
                  type="button"
                  onClick={() => setPerfModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAddPerformance} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">Date</label>
                    <input
                      type="text"
                      value={perfDraft.date}
                      onChange={(e) =>
                        setPerfDraft((p) => ({ ...p, date: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] text-neutral-600">
                      Reviewer
                    </label>
                    <input
                      type="text"
                      value={perfDraft.reviewer}
                      onChange={(e) =>
                        setPerfDraft((p) => ({ ...p, reviewer: e.target.value }))
                      }
                      className="h-9 w-full rounded border border-neutral-300 bg-white px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">Rating</label>
                  <select
                    value={perfDraft.rating}
                    onChange={(e) =>
                      setPerfDraft((p) => ({ ...p, rating: e.target.value }))
                    }
                    className="h-9 w-full rounded border border-neutral-300 bg-white px-2.5 text-[13px]"
                  >
                    <option>Exceeds expectations</option>
                    <option>Meets expectations</option>
                    <option>Developing</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] text-neutral-600">Summary</label>
                  <textarea
                    rows={3}
                    required
                    value={perfDraft.summary}
                    onChange={(e) =>
                      setPerfDraft((p) => ({ ...p, summary: e.target.value }))
                    }
                    placeholder="Key accomplishments and goals..."
                    className="w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPerfModalOpen(false)}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Save review
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- WORKFORCE PLANS MODAL ---------- */}
      <AnimatePresence>
        {workforceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWorkforceModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-emerald-700" />
                  <h3 className="text-[17px] font-semibold">Workforce Payroll Plans</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setWorkforceModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-neutral-200 bg-white p-4">
                  <div className="font-semibold text-neutral-950">Payroll Core</div>
                  <div className="mt-1 text-xl font-semibold text-emerald-800">$45/mo</div>
                  <p className="mt-2 text-[12.5px] text-neutral-600">
                    Full-service payroll, automatic tax filings, and employee self-service.
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-700 bg-white p-4">
                  <div className="font-semibold text-neutral-950">Payroll Premium</div>
                  <div className="mt-1 text-xl font-semibold text-emerald-800">$85/mo</div>
                  <p className="mt-2 text-[12.5px] text-neutral-600">
                    Same-day direct deposit, time tracking, and dedicated HR support.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setWorkforceModalOpen(false)}
                  className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-[13px]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWorkforceModalOpen(false);
                    showToast('Workforce plan trial activated');
                  }}
                  className="h-9 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  Start free trial
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- CHECKR BACKGROUND CHECK MODAL ---------- */}
      <AnimatePresence>
        {checkrModalOpen && selectedEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCheckrModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Run Checkr background check</h3>
                <button
                  type="button"
                  onClick={() => setCheckrModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] text-neutral-600">
                Send a secure authorization link to{' '}
                <strong className="text-neutral-900">{selectedEmployee.displayName}</strong>{' '}
                to initiate a standard screening ($29.99).
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCheckrModalOpen(false)}
                  className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCheckrModalOpen(false);
                    showToast(
                      `Background check invite sent for ${selectedEmployee.displayName}`
                    );
                  }}
                  className="h-9 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                >
                  Send invite
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------- FEEDBACK MODAL ---------- */}
      <AnimatePresence>
        {feedbackModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFeedbackModalOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">Share feedback</h3>
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(false)}
                  className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedbackModalOpen(false);
                  setFeedbackText('');
                  showToast('Thank you for your feedback');
                }}
                className="space-y-3"
              >
                <textarea
                  rows={3}
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Tell us what could be improved on Employee Management..."
                  className="w-full rounded border border-neutral-300 bg-white p-2.5 text-[13px]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackModalOpen(false)}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-md bg-emerald-800 px-4 text-[13px] font-medium text-white hover:bg-emerald-900"
                  >
                    Submit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
