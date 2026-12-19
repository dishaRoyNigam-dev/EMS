import { useState } from 'react';
import { useMyTasks } from '../../features/tasks/hooks';
import TaskDetailModal from '../../features/tasks/TaskDetailModal';

const priorityColors = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-50 text-blue-700',
  high: 'bg-amber-50 text-amber-700',
  urgent: 'bg-rose-50 text-rose-700',
};

const statusColors = {
  pending: 'bg-slate-100 text-slate-700',
  'in-progress': 'bg-blue-50 text-blue-700',
  submitted: 'bg-violet-50 text-violet-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-rose-50 text-rose-700',
  cancelled: 'bg-slate-100 text-slate-500',
};

const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

export default function MyTasksPage() {
  const { data: tasks = [], isLoading } = useMyTasks();
  const [detailId, setDetailId] = useState(null);
  const [filter, setFilter] = useState('all');

  const filtered = tasks.filter((t) => {
    if (filter === 'all') return true;
    if (filter === 'overdue') return t.isOverdue;
    return t.status === filter;
  });

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Tasks</h1>
        <p className="text-slate-500 text-sm mt-1">Tasks assigned to you</p>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'in-progress', 'submitted', 'overdue'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors ${
              filter === f
                ? 'bg-[#181548] text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            {f.replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Cards */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          Loading tasks...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          No tasks in this category
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <button
              key={t._id}
              onClick={() => setDetailId(t._id)}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 text-left hover:border-[#181548]/30 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-slate-900 line-clamp-2">{t.title}</h3>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2 mb-3">{t.description}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${priorityColors[t.priority]}`}>
                  {t.priority}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[t.status]}`}>
                  {t.status}
                </span>
                {t.isOverdue && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/80">
                    Overdue
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 flex items-center justify-between pt-3 border-t border-slate-100">
                <span>
                  By: {t.assignedBy?.firstName} {t.assignedBy?.lastName}
                </span>
                <span className={t.isOverdue ? 'text-rose-600 font-medium' : ''}>
                  Due {fmt(t.deadline)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {detailId && <TaskDetailModal taskId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
