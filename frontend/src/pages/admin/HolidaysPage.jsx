import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useHolidays, useCreateHoliday, useDeleteHoliday } from '../../features/holidays/hooks';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';

const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export default function AdminHolidaysPage() {
  const year = new Date().getFullYear();
  const { data, isLoading } = useHolidays(year);
  const holidays = data?.data || [];
  const createM = useCreateHoliday();
  const deleteM = useDeleteHoliday();
  const [modalOpen, setModalOpen] = useState(false);
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const openCreate = () => { reset({}); setModalOpen(true); };

  const onSubmit = async (values) => {
    try { await createM.mutateAsync(values); toast.push('Holiday added', 'success'); setModalOpen(false); }
    catch (err) { toast.push(err.response?.data?.message || 'Failed', 'error'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this holiday?')) return;
    try { await deleteM.mutateAsync(id); toast.push('Deleted', 'success'); }
    catch (err) { toast.push(err.response?.data?.message || 'Failed', 'error'); }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Holidays — {year}</h1>
          <p className="text-slate-500 text-sm mt-1">Company holiday calendar</p>
        </div>
        <Button onClick={openCreate}>+ Add Holiday</Button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr className="text-left text-slate-500">
              <th className="px-4 py-3 font-medium">Holiday</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400">Loading...</td></tr>}
            {!isLoading && holidays.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400">No holidays</td></tr>}
            {holidays.map((h) => (
              <tr key={h._id} className="border-b border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-800">{h.name}</td>
                <td className="px-4 py-3 text-slate-600">{fmtDate(h.date)}</td>
                <td className="px-4 py-3 text-slate-600">{h.description || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(h._id)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Holiday">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Name *" required {...register('name', { required: true })} />
          <Input label="Date *" type="date" required {...register('date', { required: true })} />
          <Input label="Description" {...register('description')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Add'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}