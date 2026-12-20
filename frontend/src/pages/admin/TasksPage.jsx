import { useState } from 'react';
import { useAllTasks } from '../../features/tasks/hooks';
import { useEmployeeOptions } from '../../features/employees/hooks';
import Button from '../../components/Button';
import TaskFormModal from '../../features/tasks/TaskFormModal';
import TaskDetailModal from '../../features/tasks/TaskDetailModal';

const statusColors = {
  pending: 'bg-slate-100 text-slate-700 border border-slate-200/80',
  'in-progress': 'bg-blue-50 text-blue-700 border border-blue-200/80',
  submitted: 'bg-violet-50 text-violet-700 border border-violet-200/80',
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200/80',
  cancelled: 'bg-slate-100 text-slate-500 border border-slate-200/80',
};

const priorityColors = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-50 text-blue-700',
  high: 'bg-amber-50 text-amber-700',
  urgent: 'bg-rose-50 text-rose-700',
};

const fmt = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—';

export default function AdminTasksPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [overdue, setOverdue] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [detailId, setDetailId] = useState(null);

  const params = {
    page,
    limit: 10,
    ...(status && { status }),
    ...(priority && { priority }),
    ...(assignedTo && { assignedTo }),
    ...(overdue && { overdue }),
  };

  const { data, isLoading } = useAllTasks(params);
  const { data: employees = [] } = useEmployeeOptions();
  const tasks = data?.data || [];
  const pagination = data?.pagination;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tasks</h1>
          <p className="text-slate-500 text-sm mt-1">Assign, track and review tasks</p>
        </div>
        <Button onClick={() => { setEditTask(null); setCreateOpen(true); }}>
          + Create Task
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-wrap gap-3">
        <select
          value={assignedTo}
          onChange={(e) => { setAssignedTo(e.target.value); setPage(1); }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Assignees</option>
          {employees.map((e) => (
            <option key={e._id} value={e._id}>
              {e.firstName} {e.lastName}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="submitted">Submitted</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={priority}
          onChange={(e) => { setPriority(e.target.value); setPage(1); }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select
          value={overdue}
          onChange={(e) => { setOverdue(e.target.value); setPage(1); }}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">Any Due</option>
          <option value="true">Overdue Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Title</th>
                <th className="px-5 py-3.5">Assignee</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">Deadline</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-400">Loading tasks...</td></tr>
              )}
              {!isLoading && tasks.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-400">No tasks found</td></tr>
              )}
              {tasks.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => setDetailId(t._id)}
                      className="text-[#181548] hover:underline font-medium text-left"
                    >
                      {t.title}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {t.assignedTo?.firstName} {t.assignedTo?.lastName}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${priorityColors[t.priority]}`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className={`px-5 py-3.5 ${t.isOverdue ? 'text-rose-600 font-medium' : 'text-slate-600'}`}>
                    {fmt(t.deadline)} {t.isOverdue && '· Overdue'}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[t.status]}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                    {t.permissions?.canEdit && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setEditTask(t); setCreateOpen(true); }}
                      >
                        Edit
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => setDetailId(t._id)}>
                      View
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

      <TaskFormModal open={createOpen} onClose={() => setCreateOpen(false)} editing={editTask} />
      {detailId && <TaskDetailModal taskId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
