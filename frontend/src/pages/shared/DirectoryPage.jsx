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
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Directory</h1>
          <p className="text-slate-500 text-sm mt-1">Find colleagues across departments</p>
        </div>
        <input
          type="text"
          placeholder="Search by name, email, department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm w-full sm:w-80 focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        />
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          Loading directory...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          No employees found
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((e) => (
            <div
              key={e._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex items-center gap-4 hover:border-[#181548]/25 transition-colors"
            >
              <div className="w-12 h-12 rounded-full bg-[#181548]/10 text-[#181548] flex items-center justify-center font-semibold text-sm shrink-0">
                {e.firstName?.[0]}
                {e.lastName?.[0]}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900 truncate">
                  {e.firstName} {e.lastName}
                </p>
                <p className="text-xs text-slate-600 truncate">{e.designation || '—'}</p>
                <p className="text-xs text-slate-400 truncate mt-0.5">{e.email}</p>
                {e.departmentId?.name && (
                  <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                    {e.departmentId.name}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
