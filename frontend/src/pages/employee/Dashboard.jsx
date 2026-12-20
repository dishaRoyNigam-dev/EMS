import { useEmployeeDashboard } from '../../features/dashboard/hooks';
import { useAuth } from '../../context/AuthContext';

const fmtTime = (d) =>
  d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—';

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
};

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useEmployeeDashboard();

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-56 bg-slate-200 rounded-lg" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200/80" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-white rounded-2xl border border-slate-200/80" />
            <div className="h-64 bg-white rounded-2xl border border-slate-200/80" />
          </div>
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { todayAttendance, leaveBalance, tasks, announcements, upcomingHolidays } = data;
  const activeTasks = tasks.filter((t) => ['pending', 'in-progress'].includes(t.status));
  const overdueTasks = activeTasks.filter((t) => new Date(t.deadline) < new Date());
  const statusLabel = !todayAttendance?.checkIn
    ? 'Not Checked In'
    : todayAttendance?.checkOut
    ? 'Completed'
    : 'Working';

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Welcome back, {user?.employee?.firstName || user?.email}
        </h1>
        <p className="text-slate-500 text-sm mt-1">Here&apos;s your day at a glance</p>
      </div>

      {/* Today status */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 border-l-4 border-l-[#181548] shadow-xs p-5">
          <p className="text-xs font-medium text-slate-500">Today&apos;s Status</p>
          <p className="text-lg font-bold text-slate-900 mt-1.5">{statusLabel}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <p className="text-xs font-medium text-slate-500">Check In</p>
          <p className="text-lg font-bold text-slate-900 mt-1.5">{fmtTime(todayAttendance?.checkIn)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <p className="text-xs font-medium text-slate-500">Check Out</p>
          <p className="text-lg font-bold text-slate-900 mt-1.5">{fmtTime(todayAttendance?.checkOut)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <p className="text-xs font-medium text-slate-500">Hours Today</p>
          <p className="text-lg font-bold text-slate-900 mt-1.5">
            {todayAttendance?.workHours || 0}h
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Tasks */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">My Tasks</h2>
            <div className="flex gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[#181548]/10 text-[#181548] font-medium">
                {activeTasks.length} active
              </span>
              {overdueTasks.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 font-medium">
                  {overdueTasks.length} overdue
                </span>
              )}
            </div>
          </div>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No tasks assigned</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <div
                  key={t._id}
                  className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 truncate">{t.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize ${priorityColors[t.priority]}`}
                      >
                        {t.priority}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize ${statusColors[t.status]}`}
                      >
                        {t.status}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-xs shrink-0 ml-3 ${
                      new Date(t.deadline) < new Date() && t.status !== 'approved'
                        ? 'text-rose-600 font-medium'
                        : 'text-slate-500'
                    }`}
                  >
                    {fmtDate(t.deadline)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leave balance */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Leave Balance</h2>
          {leaveBalance ? (
            <div className="grid grid-cols-2 gap-3">
              <BalanceBox label="Casual" data={leaveBalance.casual} tone="brand" />
              <BalanceBox label="Sick" data={leaveBalance.sick} tone="rose" />
              <BalanceBox label="Earned" data={leaveBalance.earned} tone="emerald" />
              <BalanceBox label="Unpaid" data={leaveBalance.unpaid} tone="slate" />
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-6 text-center">No balance data</p>
          )}
        </div>

        {/* Announcements */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Recent Announcements</h2>
          {announcements.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No announcements</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a._id}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100"
                >
                  <p className="text-sm font-medium text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-1">{a.content}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {new Date(a.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming holidays */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Upcoming Holidays</h2>
          {upcomingHolidays.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No upcoming holidays</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingHolidays.map((h) => (
                <div
                  key={h._id}
                  className="flex items-center gap-3.5 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="w-11 h-11 bg-[#181548]/10 rounded-xl flex flex-col items-center justify-center text-[#181548] shrink-0">
                    <span className="text-sm font-bold leading-none">
                      {new Date(h.date).getDate()}
                    </span>
                    <span className="text-[10px] uppercase font-medium leading-none mt-0.5">
                      {new Date(h.date).toLocaleString('en', { month: 'short', timeZone: 'UTC' })}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 text-sm">{h.name}</p>
                    <p className="text-xs text-slate-500">{fmtDate(h.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BalanceBox({ label, data, tone }) {
  const tones = {
    brand: 'border-l-[#181548]',
    rose: 'border-l-rose-500',
    emerald: 'border-l-emerald-500',
    slate: 'border-l-slate-400',
  };
  return (
    <div className={`rounded-xl bg-slate-50/80 border border-slate-200/70 border-l-4 p-4 ${tones[tone]}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{data?.remaining ?? 0}</p>
      <p className="text-[11px] text-slate-500 mt-0.5">
        {data?.used ?? 0} used / {data?.total ?? 0} total
      </p>
    </div>
  );
}
