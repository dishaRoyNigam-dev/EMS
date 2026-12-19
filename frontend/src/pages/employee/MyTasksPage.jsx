import { useState } from 'react';
import { useMyTasks } from '../../features/tasks/hooks';
import TaskDetailModal from '../../features/tasks/TaskDetailModal';

const priorityColors = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
};

const statusColors = {
  pending: 'bg-slate-100 text-slate-700',
  'in-progress': 'bg-blue-100 text-blue-700',
  submitted: 'bg-purple-100 text-purple-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-500',
};

const fmt = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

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
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">My Tasks</h1>
        <p className="text-slate-500 text-sm mt-1">Tasks assigned to you</p>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {['all', 'pending', 'in-progress', 'submitted', 'overdue'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize ${
              filter === f
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {f.replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Cards */}
      {isLoading ? (
        <p className="text-slate-400">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-slate-400">
          No tasks in this category
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <button
              key={t._id}
              onClick={() => setDetailId(t._id)}
              className="bg-white rounded-2xl shadow-sm p-5 text-left hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-slate-800 line-clamp-2">{t.title}</h3>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2 mb-3">{t.description}</p>
              <div className="flex flex-wrap gap-2 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priorityColors[t.priority]}`}>
                  {t.priority}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[t.status]}`}>
                  {t.status}
                </span>
                {t.isOverdue && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                    ⚠️ Overdue
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 flex items-center justify-between">
                <span>By: {t.assignedBy?.firstName} {t.assignedBy?.lastName}</span>
                <span className={t.isOverdue ? 'text-red-600 font-medium' : ''}>
                  📅 {fmt(t.deadline)}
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