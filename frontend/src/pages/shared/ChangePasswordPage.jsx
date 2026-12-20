import { useState } from 'react';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';
import { changePasswordApi } from '../../api/authApi';
import { setAccessToken } from '../../api/axios';

export default function ChangePasswordPage() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.newPassword !== form.confirm) return setError('New passwords do not match');
    if (form.newPassword.length < 8 || !/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) {
      return setError('Password must be 8+ characters with at least one letter and one number');
    }
    setSaving(true);
    try {
      const { data } = await changePasswordApi({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setAccessToken(data.accessToken); // keep this device signed in
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      toast.push('Password changed. Other devices were signed out.', 'success');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Change Password</h1>
        <p className="text-slate-500 text-sm mt-1">You will stay signed in here; other devices are signed out.</p>
      </div>
      <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          value={form.currentPassword}
          onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          value={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
        />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Update password'}
        </Button>
      </form>
    </div>
  );
}
