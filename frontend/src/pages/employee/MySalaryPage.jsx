import { useMySalary } from '../../features/settings/hooks';

const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

export default function MySalaryPage() {
  const { data: emp, isLoading } = useMySalary();
  if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
  if (!emp) return <div className="p-8 text-slate-400">No salary data</div>;

  const s = emp.salary || {};

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">My Salary</h1>
      <div className="max-w-2xl bg-white rounded-2xl shadow-sm p-6">
        <div className="mb-6 pb-6 border-b border-slate-200">
          <p className="text-sm text-slate-500">Employee</p>
          <p className="text-xl font-bold text-slate-800">{emp.firstName} {emp.lastName}</p>
          <p className="text-sm text-slate-500">{emp.designation} · {emp.employeeId}</p>
        </div>

        <div className="space-y-3">
          <Row label="Basic Salary" value={fmt(s.basic)} />
          <Row label="HRA" value={fmt(s.hra)} />
          <Row label="Allowances" value={fmt(s.allowances)} />
          <Row label="Deductions" value={`-${fmt(s.deductions)}`} red />
          <div className="pt-3 border-t border-slate-200">
            <Row label="Net Salary" value={fmt(s.netSalary)} bold />
          </div>
        </div>

        {emp.bankDetails?.accountNumber && (
          <div className="mt-6 pt-6 border-t border-slate-200">
            <h2 className="text-sm font-semibold text-slate-700 mb-3">Bank Details</h2>
            <div className="space-y-2 text-sm">
              <p><span className="text-slate-500">Bank:</span> {emp.bankDetails.bankName || '—'}</p>
              <p><span className="text-slate-500">Account:</span> {emp.bankDetails.accountNumber || '—'}</p>
              <p><span className="text-slate-500">IFSC:</span> {emp.bankDetails.ifsc || '—'}</p>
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
      <span className={`text-sm ${bold ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>{label}</span>
      <span className={`${bold ? 'text-lg font-bold text-slate-800' : 'text-sm font-medium'} ${red ? 'text-red-600' : ''}`}>{value}</span>
    </div>
  );
}