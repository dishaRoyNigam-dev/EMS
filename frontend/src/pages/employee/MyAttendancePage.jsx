import { useState } from 'react';
import {
  useTodayAttendance,
  useMyAttendance,
  useCheckIn,
  useCheckOut,
} from '../../features/attendance/hooks';
import Button from '../../components/Button';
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

export default function MyAttendancePage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data: todayData } = useTodayAttendance();
  const { data: myData, isLoading } = useMyAttendance({ month, year });
  const checkInM = useCheckIn();
  const checkOutM = useCheckOut();
  const toast = useToast();

  const today = todayData?.data;
  const records = myData?.data || [];
  const summary = myData?.summary;

  const handleCheckIn = async () => {
    try {
      await checkInM.mutateAsync({});
      toast.push('Checked in', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const handleCheckOut = async () => {
    try {
      await checkOutM.mutateAsync();
      toast.push('Checked out', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Attendance</h1>
        <p className="text-slate-500 text-sm mt-1">Track your daily check-ins and monthly logs</p>
      </div>

      {/* Check-in/out card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Today — {todayData?.date}
            </p>
            <div className="flex items-center gap-8 mt-3">
              <div>
                <p className="text-xs text-slate-500">Check In</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {fmt(today?.checkIn)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Check Out</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {fmt(today?.checkOut)}
                </p>
              </div>
              {today?.workHours > 0 && (
                <div>
                  <p className="text-xs text-slate-500">Hours</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">
                    {today.workHours}h
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {!today?.checkIn && (
              <Button onClick={handleCheckIn} disabled={checkInM.isPending}>
                {checkInM.isPending ? 'Checking in...' : 'Check In'}
              </Button>
            )}
            {today?.checkIn && !today?.checkOut && (
              <Button
                variant="danger"
                onClick={handleCheckOut}
                disabled={checkOutM.isPending}
              >
                {checkOutM.isPending ? 'Checking out...' : 'Check Out'}
              </Button>
            )}
            {today?.checkOut && (
              <span className="px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded-xl text-sm font-medium">
                Completed for today
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Month + year selector */}
      <div className="flex flex-wrap gap-3">
        <select
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {new Date(2000, m - 1, 1).toLocaleString('default', {
                month: 'long',
              })}
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          {[year - 1, year, year + 1].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {/* Summary cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <SummaryCard label="Present" value={summary.present} tone="emerald" />
          <SummaryCard label="Absent" value={summary.absent} tone="rose" />
          <SummaryCard label="Half-day" value={summary.halfDay} tone="amber" />
          <SummaryCard label="Leave" value={summary.leave} tone="blue" />
          <SummaryCard label="WFH" value={summary.wfh} tone="cyan" />
          <SummaryCard
            label="Total Hours"
            value={`${summary.totalHours}h`}
            tone="brand"
          />
        </div>
      )}

      {/* History table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Check In</th>
                <th className="px-5 py-3.5">Check Out</th>
                <th className="px-5 py-3.5">Hours</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                    No records for this month
                  </td>
                </tr>
              )}
              {records.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-slate-900">{r.date}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, tone }) {
  const tones = {
    emerald: 'border-l-emerald-500',
    rose: 'border-l-rose-500',
    amber: 'border-l-amber-500',
    blue: 'border-l-blue-500',
    cyan: 'border-l-cyan-500',
    brand: 'border-l-[#181548]',
  };
  return (
    <div
      className={`bg-white rounded-xl border border-slate-200/80 border-l-4 shadow-xs p-4 ${
        tones[tone] || tones.brand
      }`}
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}
