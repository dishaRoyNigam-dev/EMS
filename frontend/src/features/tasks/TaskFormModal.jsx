import { useState } from 'react';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';
import { useCreateTask, useUpdateTask } from './hooks';
import { useEmployees } from '../employees/hooks';

export default function TaskFormModal({ open, onClose, editing }) {
  const instanceKey = `${open ? 'open' : 'closed'}-${editing?._id || 'create'}`;

  return (
    <TaskFormModalContent
      key={instanceKey}
      open={open}
      onClose={onClose}
      editing={editing}
    />
  );
}

function TaskFormModalContent({ open, onClose, editing }) {
  const isEdit = !!editing;
  const toast = useToast();
  const { data: empData } = useEmployees({ limit: 100 });
  const employees = empData?.data || [];
  const createM = useCreateTask();
  const updateM = useUpdateTask();

  const [form, setForm] = useState(() => isEdit ? {
    title: editing.title || '',
    description: editing.description || '',
    assignedTo: editing.assignedTo?._id || editing.assignedTo || '',
    priority: editing.priority || 'medium',
    deadline: editing.deadline
      ? new Date(editing.deadline).toISOString().slice(0, 16)
      : '',
    estimatedHours: editing.estimatedHours || '',
  } : {
    title: '',
    description: '',
    assignedTo: '',
    priority: 'medium',
    deadline: '',
    estimatedHours: '',
  });

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : undefined,
        estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : undefined,
      };
      if (isEdit) {
        await updateM.mutateAsync({ id: editing._id, data: payload });
        toast.push('Task updated', 'success');
      } else {
        await createM.mutateAsync(payload);
        toast.push('Task created & assigned', 'success');
      }
      onClose();
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Task' : 'Create Task'} size="lg">
      <form onSubmit={handleSubmitForm} className="space-y-4">
        <Input
          label="Title *"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description *</label>
          <textarea
            required
            minLength={5}
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Assign To *</label>
            <select
              required
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.firstName} {e.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Deadline *"
            type="datetime-local"
            required
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
          />
          <Input
            label="Estimated Hours"
            type="number"
            min="0"
            value={form.estimatedHours}
            onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={createM.isPending || updateM.isPending}>
            {createM.isPending || updateM.isPending ? 'Saving...' : isEdit ? 'Update' : 'Assign'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}