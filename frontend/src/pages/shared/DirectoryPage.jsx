import { useState } from 'react';
import { useDirectory } from '../../features/settings/hooks';

export default function DirectoryPage() {
  const { data: employees = [], isLoading } = useDirectory();
  const [search, setSearch] = useState('');

  const filtered = employees.filter((e) => {
    const q = search.toLowerCase();
    return (
      `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
      (e.email || '').toLowerCase().includes(q) ||
      (e.designation || '').toLowerCase().includes(q) ||
      (e.departmentId?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Directory</h1>
      <input
        type="text"
        placeholder="Search by name, email, department..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-6 px-3 py-2 border border-slate-300 rounded-lg text-sm w-80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />

      {isLoading ? <p className="text-slate-400">Loading...</p> :
       filtered.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center text-slate-400">No employees found</div> :
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
         {filtered.map((e) => (
           <div key={e._id} className="bg-white rounded-2xl shadow-sm p-5 flex items-center gap-4">
             <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold shrink-0">
               {e.firstName?.[0]}{e.lastName?.[0]}
             </div>
             <div className="min-w-0 flex-1">
               <p className="font-semibold text-slate-800 truncate">{e.firstName} {e.lastName}</p>
               <p className="text-xs text-slate-500 truncate">{e.designation || '—'}</p>
               <p className="text-xs text-slate-400 truncate">{e.email}</p>
               {e.departmentId?.name && (
                 <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">
                   {e.departmentId.name}
                 </span>
               )}
             </div>
           </div>
         ))}
       </div>}
    </div>
  );
}