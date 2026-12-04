import React, { useState } from 'react';
import { Check, Info, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { AttendanceRecord, EmployeeRecord, LeaveRequest } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEMO_TODAY_ISO, formatDateDDMMYYYY } from '../../utils/formatters';

type HrTab = 'employees' | 'attendance' | 'shifts' | 'leaves';

export const HrManagementPage: React.FC<{ initialTab: HrTab }> = ({ initialTab }) => {
  const {
    state,
    activeFacility,
    canDo,
    addEmployee,
    updateAttendance,
    createLeaveRequest,
    updateLeaveStatus,
  } = useErp();

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empDesig, setEmpDesig] = useState('Baking Line Operator');
  const [empDept, setEmpDept] = useState<EmployeeRecord['department']>('Production');
  const [empFac, setEmpFac] = useState<'FAC-A' | 'FAC-B'>('FAC-A');

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveEmpId, setLeaveEmpId] = useState(state.employees[0].id);
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('Casual Leave');
  const [leaveStart, setLeaveStart] = useState('2026-12-08');
  const [leaveEnd, setLeaveEnd] = useState('2026-12-08');
  const [leaveReason, setLeaveReason] = useState('');

  if (initialTab === 'attendance') {
    const scopedEmployees = state.employees.filter((e) => activeFacility === 'ALL' || e.facilityId === activeFacility);
    return (
      <div>
        <PageHeader
          title="Daily Workforce Attendance"
          description="Track shift-wise attendance across 50+ plant employees. Biometric hardware sync is shown as a future integration placeholder."
          breadcrumbs={[{ label: 'HR & Administration' }, { label: 'Attendance' }]}
        />

        <div className="mb-5 p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2.5 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#1F6FEB] shrink-0" />
          <span>
            <strong>Future Integration Placeholder:</strong> Biometric fingerprint &amp; RFID turnstile device agent integration is planned for backend deployment; manual attendance toggles are active in this demo.
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="p-3">Emp Code</th>
                <th className="p-3">Employee Name</th>
                <th className="p-3">Dept / Plant</th>
                <th className="p-3">Status ({formatDateDDMMYYYY(DEMO_TODAY_ISO)})</th>
                <th className="p-3 text-right">Mark Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedEmployees.slice(0, 20).map((emp) => {
                const att = state.attendance.find((a) => a.employeeId === emp.id && a.date === DEMO_TODAY_ISO);
                return (
                  <tr key={emp.id}>
                    <td className="p-3 font-mono font-semibold">{emp.empCode}</td>
                    <td className="p-3 font-medium text-slate-900">{emp.name}</td>
                    <td className="p-3 text-slate-600">
                      {emp.department} · {emp.facilityId}
                    </td>
                    <td className="p-3">
                      <StatusBadge status={att?.status ?? 'Present'} />
                    </td>
                    <td className="p-3 text-right">
                      <select
                        value={att?.status ?? 'Present'}
                        onChange={(e) => updateAttendance(emp.id, e.target.value as AttendanceRecord['status'])}
                        className="text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value="Present">Present</option>
                        <option value="Late Arrival">Late Arrival</option>
                        <option value="Half Day">Half Day</option>
                        <option value="Leave">Leave</option>
                        <option value="Absent">Absent</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (initialTab === 'shifts') {
    return (
      <div>
        <PageHeader
          title="Shift Roster & Plant Timing Management"
          description="Rotating morning, evening, and night baking shift schedules across Factory A and Factory B."
          breadcrumbs={[{ label: 'HR & Administration' }, { label: 'Shift Management' }]}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.shifts
            .filter((s) => activeFacility === 'ALL' || s.facilityId === activeFacility)
            .map((sh) => {
              const staffCount = state.employees.filter((e) => e.shiftId === sh.id).length;
              return (
                <div key={sh.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#1F6FEB]">{sh.facilityId}</span>
                    <span className="text-xs font-mono text-slate-500">
                      {sh.startTime} – {sh.endTime}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{sh.name}</h3>
                  <p className="text-xs text-slate-600">Supervisor: {sh.supervisorName}</p>
                  <p className="text-xs font-semibold text-slate-800 pt-2 border-t border-slate-100 tabular-nums">
                    Assigned Workforce: {staffCount} Employees
                  </p>
                </div>
              );
            })}
        </div>
      </div>
    );
  }

  if (initialTab === 'leaves') {
    const cols: TableColumn<LeaveRequest>[] = [
      {
        key: 'emp',
        header: 'Employee',
        render: (r) => state.employees.find((e) => e.id === r.employeeId)?.name ?? r.employeeId,
      },
      { key: 'type', header: 'Leave Type', render: (r) => r.leaveType },
      {
        key: 'dates',
        header: 'Duration',
        render: (r) => `${formatDateDDMMYYYY(r.startDate)} → ${formatDateDDMMYYYY(r.endDate)}`,
      },
      { key: 'reason', header: 'Reason', render: (r) => r.reason },
      { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'act',
        header: 'Approval',
        align: 'right',
        render: (r) =>
          canDo('leave_management', 'approve') && r.status === 'Pending' ? (
            <div className="inline-flex gap-1.5">
              <button
                type="button"
                onClick={() => updateLeaveStatus(r.id, 'Approved')}
                className="p-1.5 text-[#1A7F37] bg-emerald-50 border border-emerald-200 rounded"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateLeaveStatus(r.id, 'Rejected')}
                className="p-1.5 text-[#CF222E] bg-red-50 border border-red-200 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <span className="text-xs text-slate-400">{r.reviewedBy ?? '—'}</span>
          ),
      },
    ];

    return (
      <div>
        <PageHeader
          title="Leave Management"
          description="Submit and approve employee leave applications across departments."
          breadcrumbs={[{ label: 'HR & Administration' }, { label: 'Leave Management' }]}
          actions={
            <button
              type="button"
              onClick={() => setLeaveModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Apply Leave</span>
            </button>
          }
        />

        <DataTable
          data={state.leaves}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search reason or leave type..."
          searchFilter={(r, q) => r.reason.toLowerCase().includes(q) || r.leaveType.toLowerCase().includes(q)}
        />

        <Modal open={leaveModalOpen} onClose={() => setLeaveModalOpen(false)} title="Submit Leave Request" maxWidthClass="max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!leaveReason.trim()) {
                toast.error('Please enter a leave reason.');
                return;
              }
              createLeaveRequest({
                employeeId: leaveEmpId,
                leaveType,
                startDate: leaveStart,
                endDate: leaveEnd,
                reason: leaveReason,
              });
              setLeaveModalOpen(false);
              setLeaveReason('');
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Employee</label>
              <select value={leaveEmpId} onChange={(e) => setLeaveEmpId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                {state.employees.map((e) => <option key={e.id} value={e.id}>{e.empCode} — {e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Leave Type</label>
              <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as LeaveRequest['leaveType'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                <option value="Casual Leave">Casual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Earned Leave">Earned Leave</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                <input type="date" required value={leaveStart} onChange={(e) => setLeaveStart(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
                <input type="date" required value={leaveEnd} onChange={(e) => setLeaveEnd(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
              <textarea rows={2} required value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLeaveModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Submit</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // Employee Master Directory
  const empCols: TableColumn<EmployeeRecord>[] = [
    { key: 'code', header: 'Emp ID', render: (r) => <span className="font-mono font-semibold">{r.empCode}</span> },
    {
      key: 'name',
      header: 'Employee',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500">{r.designation}</p>
        </div>
      ),
    },
    { key: 'dept', header: 'Department', render: (r) => r.department },
    { key: 'fac', header: 'Plant', render: (r) => <span className="font-mono text-xs">{r.facilityId}</span> },
    { key: 'join', header: 'Joined', render: (r) => formatDateDDMMYYYY(r.joiningDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.employmentStatus} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Employee Master Directory (50+ Workforce)"
        description="Manage plant operators, QA chemists, warehouse staff, route drivers, and administrative personnel across both facilities."
        breadcrumbs={[{ label: 'HR & Administration' }, { label: 'Employee Management' }]}
        actions={
          canDo('employee_management', 'create') && (
            <button
              type="button"
              onClick={() => setEmpModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Employee</span>
            </button>
          )
        }
      />

      <DataTable
        data={state.employees.filter((e) => activeFacility === 'ALL' || e.facilityId === activeFacility)}
        columns={empCols}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search employee name, code, or department..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) ||
          r.empCode.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q)
        }
      />

      <Modal open={empModalOpen} onClose={() => setEmpModalOpen(false)} title="Add Employee Record">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!empName.trim() || !empEmail.includes('@')) {
              toast.error('Valid employee name and email are required.');
              return;
            }
            addEmployee({
              name: empName,
              phone: empPhone || '+91 98450 99000',
              email: empEmail,
              designation: empDesig,
              department: empDept,
              facilityId: empFac,
              joiningDate: DEMO_TODAY_ISO,
              employmentStatus: 'Active',
              shiftId: empFac === 'FAC-A' ? 'SHF-A1' : 'SHF-B1',
              reportingManager: empFac === 'FAC-A' ? 'Vikramaditya Rao' : 'Ananya Deshpande',
            });
            setEmpModalOpen(false);
            setEmpName('');
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
              <input type="text" required value={empName} onChange={(e) => setEmpName(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
              <input type="email" required value={empEmail} onChange={(e) => setEmpEmail(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input type="text" value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select value={empDept} onChange={(e) => setEmpDept(e.target.value as EmployeeRecord['department'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                <option value="Production">Production</option>
                <option value="Warehouse">Warehouse</option>
                <option value="Quality">Quality</option>
                <option value="Dispatch">Dispatch</option>
                <option value="Sales">Sales</option>
                <option value="Finance">Finance</option>
                <option value="HR & Admin">HR &amp; Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Facility</label>
              <select value={empFac} onChange={(e) => setEmpFac(e.target.value as 'FAC-A' | 'FAC-B')} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                <option value="FAC-A">Factory A</option>
                <option value="FAC-B">Factory B</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
            <input type="text" value={empDesig} onChange={(e) => setEmpDesig(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEmpModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Save Employee</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
