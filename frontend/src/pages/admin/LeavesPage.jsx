import { useState } from 'react';
import { useAllLeaves, useReviewLeave } from '../../features/leaves/hooks';
import { useEmployees } from '../../features/employees/hooks';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { useToast } from '../../components/Toast';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function AdminLeavesPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [reviewLeave, setReviewLeave] = useState(null);

  const params = {
    page,
    limit: 10,
    ...(status && { status }),
    ...(leaveType && { leaveType }),
    ...(employeeId && { employeeId }),
  };

  const { data, isLoading } = useAllLeaves(params);
  const { data: employeesData } = useEmployees({ limit: 100 });
  const employees = employeesData?.data || [];
  const leaves = data?.data || [];
  const pagination = data?.pagination;

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Leave Requests</h1>
        <p className="text-slate-500 text-sm mt-1">
          Review and manage all employee leave requests
        </p>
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
              {e.firstName} {e.lastName}
            </option>
          ))}
        </select>
        <select
          value={leaveType}
          onChange={(e) => {
            setLeaveType(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        >
          <option value="">All Types</option>
          <option value="casual">Casual</option>
          <option value="sick">Sick</option>
          <option value="earned">Earned</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr className="text-left text-slate-500">
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">From</th>
                <th className="px-4 py-3 font-medium">To</th>
                <th className="px-4 py-3 font-medium">Days</th>
                <th className="px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              )}
              {!isLoading && leaves.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    No leave requests
                  </td>
                </tr>
              )}
              {leaves.map((l) => (
                <tr key={l._id} className="border-b border-slate-100">
                  <td className="px-4 py-3 text-slate-800">
                    {l.employeeId?.firstName} {l.employeeId?.lastName}
                  </td>
                  <td className="px-4 py-3 text-slate-600 capitalize">{l.leaveType}</td>
                  <td className="px-4 py-3 text-slate-600">{fmtDate(l.startDate)}</td>
                  <td className="px-4 py-3 text-slate-600">{fmtDate(l.endDate)}</td>
                  <td className="px-4 py-3 text-slate-600">{l.totalDays}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{l.reason}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        statusColors[l.status]
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.status === 'pending' && (
                      <Button variant="ghost" size="sm" onClick={() => setReviewLeave(l)}>
                        Review
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t flex items-center justify-between text-sm">
            <p className="text-slate-500">
              Page {pagination.page} of {pagination.totalPages} — {pagination.total} total
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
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

      {reviewLeave && (
        <ReviewModal leave={reviewLeave} onClose={() => setReviewLeave(null)} />
      )}
    </div>
  );
}

function ReviewModal({ leave, onClose }) {
  const [note, setNote] = useState('');
  const reviewM = useReviewLeave();
  const toast = useToast();

  const submit = async (action) => {
    if (action === 'reject' && !note.trim()) {
      toast.push('Rejection reason required', 'error');
      return;
    }
    try {
      await reviewM.mutateAsync({ id: leave._id, data: { action, reviewNote: note || undefined } });
      toast.push(action === 'approve' ? 'Leave approved' : 'Leave rejected', 'success');
      onClose();
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <Modal open={true} onClose={onClose} title="Review Leave Request" size="md">
      <div className="space-y-4">
        <div className="p-4 bg-slate-50 rounded-lg text-sm space-y-1">
          <p>
            <span className="text-slate-500">Employee:</span>{' '}
            <span className="font-medium">
              {leave.employeeId?.firstName} {leave.employeeId?.lastName}
            </span>
          </p>
          <p>
            <span className="text-slate-500">Type:</span>{' '}
            <span className="font-medium capitalize">{leave.leaveType}</span>
          </p>
          <p>
            <span className="text-slate-500">Dates:</span>{' '}
            <span className="font-medium">
              {fmtDate(leave.startDate)} → {fmtDate(leave.endDate)} ({leave.totalDays} days)
            </span>
          </p>
          <p>
            <span className="text-slate-500">Reason:</span> {leave.reason}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Review note (required if rejecting)
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            placeholder="Add a note..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => submit('reject')} disabled={reviewM.isPending}>
            Reject
          </Button>
          <Button onClick={() => submit('approve')} disabled={reviewM.isPending}>
            Approve
          </Button>
        </div>
      </div>
    </Modal>
  );
}