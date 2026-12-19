import { useAllSalaries } from '../../features/settings/hooks';

const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

export default function AdminSalariesPage() {
  const { data: employees = [], isLoading } = useAllSalaries();

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Salaries</h1>
        <p className="text-slate-500 text-sm mt-1">Employee salary structure overview</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5 text-right">Basic</th>
                <th className="px-5 py-3.5 text-right">HRA</th>
                <th className="px-5 py-3.5 text-right">Allowances</th>
                <th className="px-5 py-3.5 text-right">Deductions</th>
                <th className="px-5 py-3.5 text-right">Net Salary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    Loading salaries...
                  </td>
                </tr>
              )}
              {!isLoading && employees.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    No salary records
                  </td>
                </tr>
              )}
              {employees.map((e) => (
                <tr key={e._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">
                      {e.firstName} {e.lastName}
                    </p>
                    <p className="text-xs text-slate-400 font-mono">{e.employeeId}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{e.departmentId?.name || '—'}</td>
                  <td className="px-5 py-3.5 text-right text-slate-600">{fmt(e.salary?.basic)}</td>
                  <td className="px-5 py-3.5 text-right text-slate-600">{fmt(e.salary?.hra)}</td>
                  <td className="px-5 py-3.5 text-right text-slate-600">{fmt(e.salary?.allowances)}</td>
                  <td className="px-5 py-3.5 text-right text-rose-600">-{fmt(e.salary?.deductions)}</td>
                  <td className="px-5 py-3.5 text-right font-semibold text-slate-900">
                    {fmt(e.salary?.netSalary)}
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
