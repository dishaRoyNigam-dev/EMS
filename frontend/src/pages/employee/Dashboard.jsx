import { useEmployeeDashboard } from '../../features/dashboard/hooks';
import { useAuth } from '../../context/AuthContext';

const fmtTime = (d) =>
  d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—';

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
};

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useEmployeeDashboard();

  if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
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
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome, {user?.employee?.firstName || user?.email} 👋
        </h1>
        <p className="text-slate-500 text-sm mt-1">Here's your day at a glance</p>
      </div>

      {/* Today status */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-slate-500">Today's Status</p>
          <p className="text-lg font-bold text-slate-800 mt-1">{statusLabel}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-slate-500">Check In</p>
          <p className="text-lg font-bold text-slate-800 mt-1">{fmtTime(todayAttendance?.checkIn)}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-slate-500">Check Out</p>
          <p className="text-lg font-bold text-slate-800 mt-1">{fmtTime(todayAttendance?.checkOut)}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-slate-500">Hours Today</p>
          <p className="text-lg font-bold text-slate-800 mt-1">
            {todayAttendance?.workHours || 0}h
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Tasks */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">My Tasks</h2>
            <div className="flex gap-2 text-xs">
              <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                {activeTasks.length} active
              </span>
              {overdueTasks.length > 0 && (
                <span className="px-2 py-1 rounded-full bg-red-100 text-red-700">
                  {overdueTasks.length} overdue
                </span>
              )}
            </div>
          </div>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-400">No tasks assigned</p>
          ) : (
            <div className="space-y-2">
              {tasks.map((t) => (
                <div
                  key={t._id}
                  className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800 truncate">{t.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${priorityColors[t.priority]}`}
                      >
                        {t.priority}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${statusColors[t.status]}`}
                      >
                        {t.status}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-xs shrink-0 ml-2 ${
                      new Date(t.deadline) < new Date() && t.status !== 'approved'
                        ? 'text-red-600 font-medium'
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
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="font-semibold text-slate-800 mb-4">Leave Balance</h2>
          {leaveBalance ? (
            <div className="grid grid-cols-2 gap-3">
              <BalanceBox label="Casual" data={leaveBalance.casual} color="blue" />
              <BalanceBox label="Sick" data={leaveBalance.sick} color="red" />
              <BalanceBox label="Earned" data={leaveBalance.earned} color="green" />
              <BalanceBox label="Unpaid" data={leaveBalance.unpaid} color="slate" />
            </div>
          ) : (
            <p className="text-sm text-slate-400">No balance data</p>
          )}
        </div>

        {/* Announcements */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="font-semibold text-slate-800 mb-4">Recent Announcements</h2>
          {announcements.length === 0 ? (
            <p className="text-sm text-slate-400">No announcements</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div key={a._id} className="border-l-4 border-indigo-500 pl-3 py-1">
                  <p className="text-sm font-medium text-slate-800">{a.title}</p>
                  <p className="text-xs text-slate-500 line-clamp-2">{a.content}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(a.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming holidays */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="font-semibold text-slate-800 mb-4">Upcoming Holidays</h2>
          {upcomingHolidays.length === 0 ? (
            <p className="text-sm text-slate-400">No upcoming holidays</p>
          ) : (
            <div className="space-y-2">
              {upcomingHolidays.map((h) => (
                <div
                  key={h._id}
                  className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0"
                >
                  <div className="w-10 h-10 bg-indigo-100 rounded-lg flex flex-col items-center justify-center text-indigo-700 shrink-0">
                    <span className="text-sm font-bold leading-none">
                      {new Date(h.date).getDate()}
                    </span>
                    <span className="text-[9px] uppercase leading-none mt-0.5">
                      {new Date(h.date).toLocaleString('en', { month: 'short' })}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-800 text-sm">{h.name}</p>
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

function BalanceBox({ label, data, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700',
    red: 'bg-red-50 text-red-700',
    green: 'bg-green-50 text-green-700',
    slate: 'bg-slate-50 text-slate-700',
  };
  return (
    <div className={`rounded-xl p-3 ${colors[color]}`}>
      <p className="text-xs opacity-75 font-medium">{label}</p>
      <p className="text-2xl font-bold mt-0.5">{data?.remaining ?? 0}</p>
      <p className="text-[10px] opacity-75">
        {data?.used ?? 0} used / {data?.total ?? 0} total
      </p>
    </div>
  );
}