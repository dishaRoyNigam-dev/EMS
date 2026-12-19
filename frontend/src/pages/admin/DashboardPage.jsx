import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from 'recharts';
import { useAdminDashboard } from '../../features/dashboard/hooks';
import { useAuth } from '../../context/AuthContext';

const COLORS = ['#181548', '#4338ca', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6', '#ec4899'];

const taskLabels = {
  pending: 'Pending',
  'in-progress': 'In Progress',
  submitted: 'Submitted',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useAdminDashboard();

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-slate-200 rounded-lg" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200/80" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-72 bg-white rounded-2xl border border-slate-200/80" />
            <div className="h-72 bg-white rounded-2xl border border-slate-200/80" />
          </div>
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { stats, charts, recentAnnouncements, scope } = data;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">
          {scope === 'team' ? 'Your team at a glance' : 'Organization overview'} — Welcome back,{' '}
          <span className="font-medium text-slate-700">
            {user?.employee?.firstName || user?.email}
          </span>
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <StatCard label="Total Employees" value={stats.totalEmployees} tone="brand" />
        <StatCard label="Present Today" value={stats.presentToday} tone="emerald" />
        <StatCard label="On Leave Today" value={stats.onLeaveToday} tone="amber" />
        <StatCard label="Pending Leaves" value={stats.pendingLeaves} tone="orange" />
        <StatCard label="Open Tasks" value={stats.openTasks} tone="indigo" />
        <StatCard label="Awaiting Review" value={stats.submittedTasks} tone="violet" />
        <StatCard label="Overdue Tasks" value={stats.overdueTasks} tone="rose" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Attendance Trend (7 days)
          </h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={charts.attendanceTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" fontSize={12} stroke="#64748b" tickLine={false} />
              <YAxis fontSize={12} allowDecimals={false} stroke="#64748b" tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="present" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="leave" stroke="#4338ca" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="absent" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Department Distribution
          </h2>
          {charts.deptDistribution.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={charts.deptDistribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={82}
                  paddingAngle={2}
                  label={({ name, count }) => `${name}: ${count}`}
                  labelLine={false}
                >
                  {charts.deptDistribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Task Status</h2>
          {charts.taskDistribution.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart
                data={charts.taskDistribution.map((d) => ({
                  ...d,
                  label: taskLabels[d._id] || d._id,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" fontSize={12} stroke="#64748b" tickLine={false} />
                <YAxis fontSize={12} allowDecimals={false} stroke="#64748b" tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                  }}
                />
                <Bar dataKey="count" fill="#181548" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Recent Announcements
          </h2>
          {recentAnnouncements.length === 0 ? (
            <div className="h-[250px] flex items-center justify-center text-sm text-slate-400">
              No announcements yet
            </div>
          ) : (
            <div className="space-y-3">
              {recentAnnouncements.map((a) => (
                <div
                  key={a._id}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 hover:border-slate-200 transition-colors"
                >
                  <p className="font-medium text-slate-900 text-sm">{a.title}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {a.createdBy?.firstName} {a.createdBy?.lastName} ·{' '}
                    {new Date(a.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, tone }) {
  const tones = {
    brand: 'border-l-[#181548] text-[#181548]',
    emerald: 'border-l-emerald-500 text-emerald-700',
    amber: 'border-l-amber-500 text-amber-700',
    orange: 'border-l-orange-500 text-orange-700',
    indigo: 'border-l-indigo-600 text-indigo-700',
    violet: 'border-l-violet-600 text-violet-700',
    rose: 'border-l-rose-500 text-rose-700',
  };
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 border-l-4 shadow-xs p-5 ${tones[tone]}`}
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-2xl sm:text-3xl font-bold mt-1.5 text-slate-900">{value}</p>
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="h-[250px] flex items-center justify-center text-sm text-slate-400">
      No data yet
    </div>
  );
}
