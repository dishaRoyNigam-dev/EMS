import { useState } from 'react';
import { useAllLeaves, useReviewLeave } from '../../features/leaves/hooks';
import { useEmployeeOptions } from '../../features/employees/hooks';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { useToast } from '../../components/Toast';

const statusColors = {
  pending: 'bg-amber-50 text-amber-700 border border-amber-200/80',
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200/80',
  cancelled: 'bg-slate-100 text-slate-600 border border-slate-200/80',
};

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        timeZone: 'UTC',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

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
  const { data: employees = [] } = useEmployeeOptions();
  const leaves = data?.data || [];
  const pagination = data?.pagination;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Leave Requests</h1>
        <p className="text-slate-500 text-sm mt-1">
          Review and manage all employee leave requests
        </p>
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
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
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
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">From</th>
                <th className="px-5 py-3.5">To</th>
                <th className="px-5 py-3.5">Days</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    Loading leave requests...
                  </td>
                </tr>
              )}
              {!isLoading && leaves.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    No leave requests
                  </td>
                </tr>
              )}
              {leaves.map((l) => (
                <tr key={l._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-slate-900">
                    {l.employeeId?.firstName} {l.employeeId?.lastName}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 capitalize">{l.leaveType}</td>
                  <td className="px-5 py-3.5 text-slate-600">{fmtDate(l.startDate)}</td>
                  <td className="px-5 py-3.5 text-slate-600">{fmtDate(l.endDate)}</td>
                  <td className="px-5 py-3.5 text-slate-600 font-medium">{l.totalDays}</td>
                  <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate">{l.reason}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                        statusColors[l.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {l.canReview ? (
                      <Button variant="ghost" size="sm" onClick={() => setReviewLeave(l)}>
                        Review
                      </Button>
                    ) : l.status === 'pending' ? (
                      <span className="text-xs text-slate-400">
                        {l.awaiting === 'admin' ? 'Awaiting admin' : 'Awaiting team lead'}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-sm bg-slate-50/50">
            <p className="text-slate-500 text-xs">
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
        <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-sm space-y-1.5">
          <p>
            <span className="text-slate-500">Employee:</span>{' '}
            <span className="font-medium text-slate-900">
              {leave.employeeId?.firstName} {leave.employeeId?.lastName}
            </span>
          </p>
          <p>
            <span className="text-slate-500">Type:</span>{' '}
            <span className="font-medium capitalize text-slate-900">{leave.leaveType}</span>
          </p>
          <p>
            <span className="text-slate-500">Dates:</span>{' '}
            <span className="font-medium text-slate-900">
              {fmtDate(leave.startDate)} → {fmtDate(leave.endDate)} ({leave.totalDays} days)
            </span>
          </p>
          <p>
            <span className="text-slate-500">Reason:</span>{' '}
            <span className="text-slate-700">{leave.reason}</span>
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Review note (required if rejecting)
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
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
