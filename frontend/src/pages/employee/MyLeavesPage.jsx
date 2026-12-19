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
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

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
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Leaves</h1>
          <p className="text-slate-500 text-sm mt-1">
            Apply, track and manage your leave requests
          </p>
        </div>
        <Button onClick={() => setApplyOpen(true)}>+ Apply Leave</Button>
      </div>

      {/* Balance cards */}
      {balance && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <BalanceCard label="Casual" bal={balance.casual} color="blue" />
          <BalanceCard label="Sick" bal={balance.sick} color="red" />
          <BalanceCard label="Earned" bal={balance.earned} color="green" />
          <BalanceCard label="Unpaid" bal={balance.unpaid} color="slate" />
        </div>
      )}

      {/* History */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr className="text-left text-slate-500">
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">From</th>
                <th className="px-4 py-3 font-medium">To</th>
                <th className="px-4 py-3 font-medium">Days</th>
                <th className="px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              )}
              {!isLoading && leaves.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No leave requests yet
                  </td>
                </tr>
              )}
              {leaves.map((l) => (
                <tr key={l._id} className="border-b border-slate-100">
                  <td className="px-4 py-3 text-slate-800 capitalize">{l.leaveType}</td>
                  <td className="px-4 py-3 text-slate-600">{fmtDate(l.startDate)}</td>
                  <td className="px-4 py-3 text-slate-600">{fmtDate(l.endDate)}</td>
                  <td className="px-4 py-3 text-slate-600">{l.totalDays}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{l.reason}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        statusColors[l.status]
                      }`}
                    >
                      {l.status}
                    </span>
                    {l.reviewNote && (
                      <p className="text-xs text-slate-500 mt-1">"{l.reviewNote}"</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.status === 'pending' && (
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

function BalanceCard({ label, bal, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700',
    red: 'bg-red-50 text-red-700',
    green: 'bg-green-50 text-green-700',
    slate: 'bg-slate-50 text-slate-700',
  };
  return (
    <div className={`rounded-xl p-4 ${colors[color]}`}>
      <p className="text-xs opacity-75 font-medium">{label}</p>
      <p className="text-2xl font-bold mt-1">{bal.remaining}</p>
      <p className="text-xs opacity-75 mt-0.5">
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
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Leave Type *
          </label>
          <select
            value={form.leaveType}
            onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Reason *
          </label>
          <textarea
            required
            minLength={5}
            rows={3}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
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