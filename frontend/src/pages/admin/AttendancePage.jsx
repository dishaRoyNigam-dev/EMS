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
  present: 'bg-green-100 text-green-700',
  absent: 'bg-red-100 text-red-700',
  'half-day': 'bg-yellow-100 text-yellow-700',
  leave: 'bg-blue-100 text-blue-700',
  holiday: 'bg-purple-100 text-purple-700',
  wfh: 'bg-cyan-100 text-cyan-700',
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
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Attendance</h1>
          <p className="text-slate-500 text-sm mt-1">
            All employee attendance records
          </p>
        </div>
        <Button onClick={() => setMarkModal(true)}>+ Mark Attendance</Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={employeeId}
          onChange={(e) => {
            setEmployeeId(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr className="text-left text-slate-500">
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Check In</th>
                <th className="px-4 py-3 font-medium">Check Out</th>
                <th className="px-4 py-3 font-medium">Hours</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No records
                  </td>
                </tr>
              )}
              {records.map((r) => (
                <tr key={r._id} className="border-b border-slate-100">
                  <td className="px-4 py-3 text-slate-800">
                    {r.employeeId?.firstName} {r.employeeId?.lastName}
                    <span className="text-xs text-slate-400 ml-2">
                      {r.employeeId?.employeeId}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.date}</td>
                  <td className="px-4 py-3 text-slate-600">{fmt(r.checkIn)}</td>
                  <td className="px-4 py-3 text-slate-600">{fmt(r.checkOut)}</td>
                  <td className="px-4 py-3 text-slate-600">{r.workHours}h</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        statusColors[r.status] || 'bg-slate-100'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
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
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-sm">
            <p className="text-slate-500">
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
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Employee *
          </label>
          <select
            required
            value={form.employeeId}
            onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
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