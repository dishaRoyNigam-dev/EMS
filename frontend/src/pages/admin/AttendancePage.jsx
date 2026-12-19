import { useState } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { useAllAttendance } from '../../features/attendance/hooks';
import { useEmployees } from '../../features/employees/hooks';
import { manualMarkApi, updateAttendanceApi } from '../../api/attendanceApi';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';

const statusColors = {
  present: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  absent: 'bg-rose-50 text-rose-700 border border-rose-200/80',
  'half-day': 'bg-amber-50 text-amber-700 border border-amber-200/80',
  leave: 'bg-blue-50 text-blue-700 border border-blue-200/80',
  holiday: 'bg-violet-50 text-violet-700 border border-violet-200/80',
  wfh: 'bg-cyan-50 text-cyan-700 border border-cyan-200/80',
};

const fmt = (d) =>
  d
    ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '—';

export default function AdminAttendancePage() {
  const [page, setPage] = useState(1);
  const [employeeId, setEmployeeId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [markModal, setMarkModal] = useState(false);
  const [editRecord, setEditRecord] = useState(null);

  const params = {
    page,
    limit: 10,
    ...(employeeId && { employeeId }),
    ...(from && { from }),
    ...(to && { to }),
    ...(status && { status }),
  };

  const { data, isLoading } = useAllAttendance(params);
  const { data: employeesData } = useEmployees({ limit: 100 });
  const employees = employeesData?.data || [];
  const records = data?.data || [];
  const pagination = data?.pagination;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance</h1>
          <p className="text-slate-500 text-sm mt-1">
            All employee attendance records
          </p>
        </div>
        <Button onClick={() => setMarkModal(true)}>+ Mark Attendance</Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-wrap gap-3">
        <select
          value={employeeId}
          onChange={(e) => {
            setEmployeeId(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Employees</option>
          {employees.map((e) => (
            <option key={e._id} value={e._id}>
              {e.firstName} {e.lastName} ({e.employeeId})
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Status</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="half-day">Half-day</option>
          <option value="leave">Leave</option>
          <option value="holiday">Holiday</option>
          <option value="wfh">WFH</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Check In</th>
                <th className="px-5 py-3.5">Check Out</th>
                <th className="px-5 py-3.5">Hours</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    No attendance records found
                  </td>
                </tr>
              )}
              {records.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-slate-900">
                    {r.employeeId?.firstName} {r.employeeId?.lastName}
                    <span className="text-xs font-normal text-slate-400 ml-2">
                      {r.employeeId?.employeeId}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{r.date}</td>
                  <td className="px-5 py-3.5 text-slate-600">{fmt(r.checkIn)}</td>
                  <td className="px-5 py-3.5 text-slate-600">{fmt(r.checkOut)}</td>
                  <td className="px-5 py-3.5 text-slate-600 font-medium">{r.workHours}h</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                        statusColors[r.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditRecord(r)}
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-sm bg-slate-50/50">
            <p className="text-slate-500 text-xs">
              Page {pagination.page} of {pagination.totalPages} —{' '}
              {pagination.total} total
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <MarkAttendanceModal
        open={markModal}
        onClose={() => setMarkModal(false)}
        employees={employees}
      />
      {editRecord && (
        <EditAttendanceModal
          record={editRecord}
          onClose={() => setEditRecord(null)}
        />
      )}
    </div>
  );
}

function MarkAttendanceModal({ open, onClose, employees }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState({
    employeeId: '',
    date: new Date().toISOString().slice(0, 10),
    checkIn: '',
    checkOut: '',
    status: 'present',
    note: '',
  });

  const createM = useMutation({
    mutationFn: manualMarkApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] });
      toast.push('Attendance marked', 'success');
      onClose();
      setForm({
        employeeId: '',
        date: new Date().toISOString().slice(0, 10),
        checkIn: '',
        checkOut: '',
        status: 'present',
        note: '',
      });
    },
    onError: (err) => {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (!payload.checkIn) delete payload.checkIn;
    if (!payload.checkOut) delete payload.checkOut;
    if (!payload.note) delete payload.note;
    createM.mutate(payload);
  };

  return (
    <Modal open={open} onClose={onClose} title="Mark Attendance">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Employee *
          </label>
          <select
            required
            value={form.employeeId}
            onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
          >
            <option value="">Select employee</option>
            {employees.map((e) => (
              <option key={e._id} value={e._id}>
                {e.firstName} {e.lastName} ({e.employeeId})
              </option>
            ))}
          </select>
        </div>

        <Input
          label="Date *"
          type="date"
          required
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Check In"
            type="datetime-local"
            value={form.checkIn}
            onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
          />
          <Input
            label="Check Out"
            type="datetime-local"
            value={form.checkOut}
            onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="half-day">Half-day</option>
            <option value="leave">Leave</option>
            <option value="holiday">Holiday</option>
            <option value="wfh">WFH</option>
          </select>
        </div>

        <Input
          label="Note"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={createM.isPending}>
            {createM.isPending ? 'Saving...' : 'Mark'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function EditAttendanceModal({ record, onClose }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState({
    checkIn: record.checkIn
      ? new Date(record.checkIn).toISOString().slice(0, 16)
      : '',
    checkOut: record.checkOut
      ? new Date(record.checkOut).toISOString().slice(0, 16)
      : '',
    status: record.status,
    note: record.note || '',
  });

  const updateM = useMutation({
    mutationFn: (data) => updateAttendanceApi(record._id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] });
      toast.push('Updated', 'success');
      onClose();
    },
    onError: (err) => {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateM.mutate({
      checkIn: form.checkIn || null,
      checkOut: form.checkOut || null,
      status: form.status,
      note: form.note,
    });
  };

  return (
    <Modal open={true} onClose={onClose} title={`Edit — ${record.date}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Check In"
            type="datetime-local"
            value={form.checkIn}
            onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
          />
          <Input
            label="Check Out"
            type="datetime-local"
            value={form.checkOut}
            onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="half-day">Half-day</option>
            <option value="leave">Leave</option>
            <option value="holiday">Holiday</option>
            <option value="wfh">WFH</option>
          </select>
        </div>
        <Input
          label="Note"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={updateM.isPending}>
            {updateM.isPending ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
