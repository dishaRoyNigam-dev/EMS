import { useState } from 'react';
import {
  useMyLeaves,
  useMyBalance,
  useApplyLeave,
  useCancelLeave,
} from '../../features/leaves/hooks';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';

const statusColors = {
  pending: 'bg-amber-50 text-amber-700 border border-amber-200/80',
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200/80',
  cancelled: 'bg-slate-100 text-slate-600 border border-slate-200/80',
};

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        timeZone: 'UTC',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

export default function MyLeavesPage() {
  const [applyOpen, setApplyOpen] = useState(false);
  const { data: leaves = [], isLoading } = useMyLeaves();
  const { data: balanceData } = useMyBalance();
  const cancelM = useCancelLeave();
  const toast = useToast();

  const balance = balanceData?.data;

  const handleCancel = async (id) => {
    if (!confirm('Cancel this leave request?')) return;
    try {
      await cancelM.mutateAsync(id);
      toast.push('Leave cancelled', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Leaves</h1>
          <p className="text-slate-500 text-sm mt-1">
            Apply, track and manage your leave requests
          </p>
        </div>
        <Button onClick={() => setApplyOpen(true)}>+ Apply Leave</Button>
      </div>

      {/* Balance cards */}
      {balance && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <BalanceCard label="Casual" bal={balance.casual} tone="brand" />
          <BalanceCard label="Sick" bal={balance.sick} tone="rose" />
          <BalanceCard label="Earned" bal={balance.earned} tone="emerald" />
          <BalanceCard label="Unpaid" bal={balance.unpaid} tone="slate" />
        </div>
      )}

      {/* History */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">From</th>
                <th className="px-5 py-3.5">To</th>
                <th className="px-5 py-3.5">Days</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    Loading leaves...
                  </td>
                </tr>
              )}
              {!isLoading && leaves.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    No leave requests yet
                  </td>
                </tr>
              )}
              {leaves.map((l) => (
                <tr key={l._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-slate-900 capitalize">{l.leaveType}</td>
                  <td className="px-5 py-3.5 text-slate-600">{fmtDate(l.startDate)}</td>
                  <td className="px-5 py-3.5 text-slate-600">{fmtDate(l.endDate)}</td>
                  <td className="px-5 py-3.5 text-slate-600 font-medium">{l.totalDays}</td>
                  <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate">{l.reason}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                        statusColors[l.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {l.status}
                    </span>
                    {l.reviewNote && (
                      <p className="text-xs text-slate-500 mt-1">&ldquo;{l.reviewNote}&rdquo;</p>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {l.status === 'pending' && l.awaiting && (
                      <span className="text-xs text-slate-400 mr-2">
                        {l.awaiting === 'team_lead' ? 'Awaiting team lead' : 'Awaiting admin'}
                      </span>
                    )}
                    {(l.status === 'pending' ||
                      (l.status === 'approved' && new Date(l.startDate) > new Date())) && (
                      <Button variant="ghost" size="sm" onClick={() => handleCancel(l._id)}>
                        Cancel
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ApplyLeaveModal open={applyOpen} onClose={() => setApplyOpen(false)} />
    </div>
  );
}

function BalanceCard({ label, bal, tone }) {
  const tones = {
    brand: 'border-l-[#181548]',
    rose: 'border-l-rose-500',
    emerald: 'border-l-emerald-500',
    slate: 'border-l-slate-400',
  };
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 border-l-4 shadow-xs p-5 ${tones[tone]}`}
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{bal.remaining}</p>
      <p className="text-xs text-slate-500 mt-0.5">
        {bal.used} used / {bal.total} total
      </p>
    </div>
  );
}

function ApplyLeaveModal({ open, onClose }) {
  const [form, setForm] = useState({
    leaveType: 'casual',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const applyM = useApplyLeave();
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await applyM.mutateAsync(form);
      toast.push('Leave applied', 'success');
      setForm({ leaveType: 'casual', startDate: '', endDate: '', reason: '' });
      onClose();
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Apply for Leave">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Leave Type *
          </label>
          <select
            value={form.leaveType}
            onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
          >
            <option value="casual">Casual</option>
            <option value="sick">Sick</option>
            <option value="earned">Earned</option>
            <option value="unpaid">Unpaid</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Start Date *"
            type="date"
            required
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
          <Input
            label="End Date *"
            type="date"
            required
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Reason *
          </label>
          <textarea
            required
            minLength={5}
            rows={3}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
            placeholder="Brief reason for leave..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={applyM.isPending}>
            {applyM.isPending ? 'Applying...' : 'Apply'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
