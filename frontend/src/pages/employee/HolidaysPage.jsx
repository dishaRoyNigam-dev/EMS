import { useHolidays } from '../../features/holidays/hooks';

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { timeZone: 'UTC',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

export default function EmployeeHolidaysPage() {
  const year = new Date().getFullYear();
  const { data, isLoading } = useHolidays(year);
  const holidays = data?.data || [];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Holiday Calendar — {year}
        </h1>
        <p className="text-slate-500 text-sm mt-1">Observed company holidays for the year</p>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          Loading holidays...
        </div>
      ) : holidays.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          No holidays this year
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {holidays.map((h) => (
            <div
              key={h._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex items-center gap-4"
            >
              <div className="w-14 h-14 bg-[#181548]/10 rounded-xl flex flex-col items-center justify-center shrink-0">
                <span className="text-xl font-bold text-[#181548] leading-none">
                  {new Date(h.date).getDate()}
                </span>
                <span className="text-[10px] font-semibold text-[#181548]/80 uppercase mt-1 leading-none">
                  {new Date(h.date).toLocaleString('en', { month: 'short', timeZone: 'UTC' })}
                </span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">{h.name}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{fmtDate(h.date)}</p>
                {h.description && <p className="text-xs text-slate-400 mt-1">{h.description}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
