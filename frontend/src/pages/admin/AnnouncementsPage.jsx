import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAnnouncements, useCreateAnnouncement, useDeleteAnnouncement } from '../../features/announcements/hooks';
import { useDepartments } from '../../features/employees/hooks';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';

const priorityColors = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-red-100 text-red-700',
};

export default function AdminAnnouncementsPage() {
  const { data: items = [], isLoading } = useAnnouncements();
  const { data: departments = [] } = useDepartments();
  const createM = useCreateAnnouncement();
  const deleteM = useDeleteAnnouncement();
  const [modalOpen, setModalOpen] = useState(false);
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const openCreate = () => { reset({ priority: 'medium' }); setModalOpen(true); };

  const onSubmit = async (values) => {
    try {
      await createM.mutateAsync(values);
      toast.push('Announcement posted', 'success');
      setModalOpen(false);
    } catch (err) { toast.push(err.response?.data?.message || 'Failed', 'error'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this announcement?')) return;
    try { await deleteM.mutateAsync(id); toast.push('Deleted', 'success'); }
    catch (err) { toast.push(err.response?.data?.message || 'Failed', 'error'); }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Announcements</h1>
          <p className="text-slate-500 text-sm mt-1">Broadcast updates to your team</p>
        </div>
        <Button onClick={openCreate}>+ New Announcement</Button>
      </div>

      {isLoading ? <p className="text-slate-400">Loading...</p> :
       items.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center text-slate-400">No announcements yet</div> :
       <div className="space-y-3">
         {items.map((a) => (
           <div key={a._id} className="bg-white rounded-2xl shadow-sm p-5">
             <div className="flex items-start justify-between gap-4">
               <div className="flex-1">
                 <div className="flex items-center gap-2 mb-2">
                   <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priorityColors[a.priority]}`}>{a.priority}</span>
                   {a.targetDepartment && (
                     <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-700">
                       {a.targetDepartment.name}
                     </span>
                   )}
                 </div>
                 <h3 className="font-semibold text-slate-800">{a.title}</h3>
                 <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{a.content}</p>
                 <p className="text-xs text-slate-400 mt-2">
                   Posted {new Date(a.createdAt).toLocaleDateString()}
                   {a.expiresAt && ` · Expires ${new Date(a.expiresAt).toLocaleDateString()}`}
                 </p>
               </div>
               <Button variant="ghost" size="sm" onClick={() => handleDelete(a._id)}>Delete</Button>
             </div>
           </div>
         ))}
       </div>}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Announcement">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Title *" required {...register('title', { required: true })} />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Content *</label>
            <textarea required rows={4} {...register('content', { required: true })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
              <select {...register('priority')} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Target Department</label>
              <select {...register('targetDepartment')} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="">All Employees</option>
                {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <Input label="Expires At (optional)" type="date" {...register('expiresAt')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Posting...' : 'Post'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}