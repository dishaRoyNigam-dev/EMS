import { useAllSalaries } from '../../features/settings/hooks';

const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

export default function AdminSalariesPage() {
  const { data: employees = [], isLoading } = useAllSalaries();

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Salaries</h1>
        <p className="text-slate-500 text-sm mt-1">Employee salary structure overview</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr className="text-left text-slate-500">
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-4 py-3 font-medium text-right">Basic</th>
                <th className="px-4 py-3 font-medium text-right">HRA</th>
                <th className="px-4 py-3 font-medium text-right">Allowances</th>
                <th className="px-4 py-3 font-medium text-right">Deductions</th>
                <th className="px-4 py-3 font-medium text-right">Net Salary</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">Loading...</td></tr>}
              {!isLoading && employees.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">No data</td></tr>}
              {employees.map((e) => (
                <tr key={e._id} className="border-b border-slate-100">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{e.firstName} {e.lastName}</p>
                    <p className="text-xs text-slate-400">{e.employeeId}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{e.departmentId?.name || '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{fmt(e.salary?.basic)}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{fmt(e.salary?.hra)}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{fmt(e.salary?.allowances)}</td>
                  <td className="px-4 py-3 text-right text-red-600">-{fmt(e.salary?.deductions)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-800">{fmt(e.salary?.netSalary)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}