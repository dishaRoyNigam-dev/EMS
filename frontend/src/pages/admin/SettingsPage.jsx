import { useState } from 'react';
import { useSettings, useUpdateSettings } from '../../features/settings/hooks';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';

export default function AdminSettingsPage() {
  const { data: settings, isLoading } = useSettings();

  if (isLoading || !settings) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto text-slate-400">
        Loading settings...
      </div>
    );
  }

  return <AdminSettingsForm key={JSON.stringify(settings)} settings={settings} />;
}

function AdminSettingsForm({ settings }) {
  const updateM = useUpdateSettings();
  const toast = useToast();
  const [form, setForm] = useState({
    companyName: settings.companyName || '',
    workStartTime: settings.workStartTime || '09:00',
    workEndTime: settings.workEndTime || '18:00',
    casual: settings.leavePolicy?.casual ?? 12,
    sick: settings.leavePolicy?.sick ?? 10,
    earned: settings.leavePolicy?.earned ?? 15,
  });

  const handleSave = async () => {
    try {
      await updateM.mutateAsync({
        companyName: form.companyName,
        workStartTime: form.workStartTime,
        workEndTime: form.workEndTime,
        leavePolicy: {
          casual: Number(form.casual),
          sick: Number(form.sick),
          earned: Number(form.earned),
        },
      });
      toast.push('Settings saved', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-slate-500 text-sm mt-1">
          Configure company details, working hours, and leave policies
        </p>
      </div>

      <div className="max-w-2xl bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 mb-3">Company Info</h2>
          <Input
            label="Company Name"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
        </div>
        <div className="pt-4 border-t border-slate-100">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Working Hours</h2>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Time"
              type="time"
              value={form.workStartTime}
              onChange={(e) => setForm({ ...form, workStartTime: e.target.value })}
            />
            <Input
              label="End Time"
              type="time"
              value={form.workEndTime}
              onChange={(e) => setForm({ ...form, workEndTime: e.target.value })}
            />
          </div>
        </div>
        <div className="pt-4 border-t border-slate-100">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            Default Leave Policy (per year)
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Casual"
              type="number"
              value={form.casual}
              onChange={(e) => setForm({ ...form, casual: e.target.value })}
            />
            <Input
              label="Sick"
              type="number"
              value={form.sick}
              onChange={(e) => setForm({ ...form, sick: e.target.value })}
            />
            <Input
              label="Earned"
              type="number"
              value={form.earned}
              onChange={(e) => setForm({ ...form, earned: e.target.value })}
            />
          </div>
        </div>
        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <Button onClick={handleSave} disabled={updateM.isPending}>
            {updateM.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </div>
  );
}
