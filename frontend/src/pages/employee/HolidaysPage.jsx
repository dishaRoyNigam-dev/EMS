import { useHolidays } from '../../features/holidays/hooks';

const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

export default function EmployeeHolidaysPage() {
  const year = new Date().getFullYear();
  const { data, isLoading } = useHolidays(year);
  const holidays = data?.data || [];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Holiday Calendar — {year}</h1>
      {isLoading ? <p className="text-slate-400">Loading...</p> :
       holidays.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center text-slate-400">No holidays this year</div> :
       <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
         {holidays.map((h) => (
           <div key={h._id} className="bg-white rounded-2xl shadow-sm p-5 flex items-center gap-4">
             <div className="w-14 h-14 bg-indigo-100 rounded-xl flex flex-col items-center justify-center shrink-0">
               <span className="text-xl font-bold text-indigo-700">{new Date(h.date).getDate()}</span>
               <span className="text-[10px] text-indigo-600 uppercase">{new Date(h.date).toLocaleString('en', { month: 'short' })}</span>
             </div>
             <div>
               <h3 className="font-semibold text-slate-800">{h.name}</h3>
               <p className="text-sm text-slate-500">{fmtDate(h.date)}</p>
               {h.description && <p className="text-xs text-slate-400 mt-1">{h.description}</p>}
             </div>
           </div>
         ))}
       </div>}
    </div>
  );
}