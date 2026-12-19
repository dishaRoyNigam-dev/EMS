import { useMySalary } from '../../features/settings/hooks';

const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

export default function MySalaryPage() {
  const { data: emp, isLoading } = useMySalary();
  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto text-slate-400">
        Loading salary details...
      </div>
    );
  }
  if (!emp) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto text-slate-400">
        No salary data
      </div>
    );
  }

  const s = emp.salary || {};

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Salary</h1>
        <p className="text-slate-500 text-sm mt-1">Monthly compensation breakdown</p>
      </div>

      <div className="max-w-2xl bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
        <div className="mb-6 pb-6 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Employee</p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {emp.firstName} {emp.lastName}
            </p>
            <p className="text-sm text-slate-500 mt-0.5">
              {emp.designation || 'Employee'} ·{' '}
              <span className="font-mono text-xs">{emp.employeeId}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">Net Salary</p>
            <p className="text-2xl font-bold text-[#181548] mt-0.5">{fmt(s.netSalary)}</p>
          </div>
        </div>

        <div className="space-y-3">
          <Row label="Basic Salary" value={fmt(s.basic)} />
          <Row label="HRA" value={fmt(s.hra)} />
          <Row label="Allowances" value={fmt(s.allowances)} />
          <Row label="Deductions" value={`-${fmt(s.deductions)}`} red />
          <div className="pt-3 border-t border-slate-100">
            <Row label="Net Salary" value={fmt(s.netSalary)} bold />
          </div>
        </div>

        {emp.bankDetails?.accountNumber && (
          <div className="mt-6 pt-6 border-t border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Bank Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm bg-slate-50/80 border border-slate-100 rounded-xl p-4">
              <div>
                <span className="text-xs text-slate-500 block">Bank</span>
                <span className="font-medium text-slate-900">{emp.bankDetails.bankName || '—'}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Account</span>
                <span className="font-medium font-mono text-slate-900">
                  {emp.bankDetails.accountNumber || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">IFSC</span>
                <span className="font-medium font-mono text-slate-900">
                  {emp.bankDetails.ifsc || '—'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, bold, red }) {
  return (
    <div className="flex justify-between items-center">
      <span className={`text-sm ${bold ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
        {label}
      </span>
      <span
        className={`${bold ? 'text-lg font-bold text-slate-900' : 'text-sm font-medium text-slate-800'} ${
          red ? 'text-rose-600' : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
}
