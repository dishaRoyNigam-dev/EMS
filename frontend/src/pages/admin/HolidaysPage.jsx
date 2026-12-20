import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useHolidays, useCreateHoliday, useDeleteHoliday } from '../../features/holidays/hooks';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' });

export default function AdminHolidaysPage() {
  const year = new Date().getFullYear();
  const { data, isLoading } = useHolidays(year);
  const holidays = data?.data || [];
  const createM = useCreateHoliday();
  const deleteM = useDeleteHoliday();
  const [modalOpen, setModalOpen] = useState(false);
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const openCreate = () => {
    reset({});
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      await createM.mutateAsync(values);
      toast.push('Holiday added', 'success');
      setModalOpen(false);
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this holiday?')) return;
    try {
      await deleteM.mutateAsync(id);
      toast.push('Deleted', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Holidays — {year}</h1>
          <p className="text-slate-500 text-sm mt-1">Company holiday calendar</p>
        </div>
        <Button onClick={openCreate}>+ Add Holiday</Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Holiday</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Description</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-slate-400">
                    Loading holidays...
                  </td>
                </tr>
              )}
              {!isLoading && holidays.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-slate-400">
                    No holidays scheduled
                  </td>
                </tr>
              )}
              {holidays.map((h) => (
                <tr key={h._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-slate-900">{h.name}</td>
                  <td className="px-5 py-3.5 text-slate-600">{fmtDate(h.date)}</td>
                  <td className="px-5 py-3.5 text-slate-600">{h.description || '—'}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                      onClick={() => handleDelete(h._id)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Holiday">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Name *" required {...register('name', { required: true })} />
          <Input label="Date *" type="date" required {...register('date', { required: true })} />
          <Input label="Description" {...register('description')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Add'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
