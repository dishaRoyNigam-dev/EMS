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
      toast.push('Checked in ✅', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const handleCheckOut = async () => {
    try {
      await checkOutM.mutateAsync();
      toast.push('Checked out ✅', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">My Attendance</h1>

      {/* Check-in/out card */}
      <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-sm text-slate-500">Today — {todayData?.date}</p>
            <div className="flex items-center gap-6 mt-2">
              <div>
                <p className="text-xs text-slate-400">Check In</p>
                <p className="text-lg font-semibold text-slate-800">
                  {fmt(today?.checkIn)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Check Out</p>
                <p className="text-lg font-semibold text-slate-800">
                  {fmt(today?.checkOut)}
                </p>
              </div>
              {today?.workHours > 0 && (
                <div>
                  <p className="text-xs text-slate-400">Hours</p>
                  <p className="text-lg font-semibold text-slate-800">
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
              <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium">
                ✓ Completed for today
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Month + year selector */}
      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
          <SummaryCard label="Present" value={summary.present} color="green" />
          <SummaryCard label="Absent" value={summary.absent} color="red" />
          <SummaryCard label="Half-day" value={summary.halfDay} color="yellow" />
          <SummaryCard label="Leave" value={summary.leave} color="blue" />
          <SummaryCard label="WFH" value={summary.wfh} color="cyan" />
          <SummaryCard
            label="Total Hours"
            value={`${summary.totalHours}h`}
            color="slate"
          />
        </div>
      )}

      {/* History table */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr className="text-left text-slate-500">
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Check In</th>
                <th className="px-4 py-3 font-medium">Check Out</th>
                <th className="px-4 py-3 font-medium">Hours</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No records for this month
                  </td>
                </tr>
              )}
              {records.map((r) => (
                <tr key={r._id} className="border-b border-slate-100">
                  <td className="px-4 py-3 text-slate-800">{r.date}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color }) {
  const colors = {
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    blue: 'bg-blue-50 text-blue-700',
    cyan: 'bg-cyan-50 text-cyan-700',
    slate: 'bg-slate-50 text-slate-700',
  };
  return (
    <div className={`rounded-xl p-4 ${colors[color] || colors.slate}`}>
      <p className="text-xs opacity-75">{label}</p>
      <p className="text-xl font-bold mt-1">{value}</p>
    </div>
  );
}