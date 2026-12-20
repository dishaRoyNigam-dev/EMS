import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { useToast } from '../../components/Toast';
import {
  useCreateEmployee,
  useUpdateEmployee,
  useDepartments,
  useTeamLeads,
} from './hooks';

const createSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z
    .string()
    .min(8, 'Min 8 characters')
    .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Needs a letter and a number'),
  employeeId: z.string().min(2, 'Required'),
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  phone: z.string().optional(),
  designation: z.string().optional(),
  departmentId: z.string().optional(),
  teamLeadId: z.string().optional(),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'intern']),
  role: z.enum(['admin', 'team_lead', 'employee']),
  joiningDate: z.string().optional(),
});

const updateSchema = createSchema.omit({ email: true, password: true, employeeId: true }).extend({
  status: z.enum(['active', 'inactive', 'resigned', 'terminated']).optional(),
});

export default function EmployeeFormModal({ open, onClose, editing }) {
  const isEdit = !!editing;
  const toast = useToast();
  const { data: departments = [] } = useDepartments();
  const { data: teamLeads = [] } = useTeamLeads();
  const createMutation = useCreateEmployee();
  const updateMutation = useUpdateEmployee();

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(isEdit ? updateSchema : createSchema),
    defaultValues: {
      employmentType: 'full-time',
      role: 'employee',
    },
  });

  const role = useWatch({ control, name: 'role' });

  useEffect(() => {
    if (open && isEdit) {
      reset({
        firstName: editing.firstName || '',
        lastName: editing.lastName || '',
        phone: editing.phone || '',
        designation: editing.designation || '',
        departmentId: editing.departmentId?._id || editing.departmentId || '',
        teamLeadId: editing.teamLeadId?._id || editing.teamLeadId || '',
        employmentType: editing.employmentType || 'full-time',
        role: editing.role || 'employee',
        status: editing.status || 'active',
        joiningDate: editing.joiningDate
          ? editing.joiningDate.slice(0, 10)
          : '',
      });
    } else if (open && !isEdit) {
      reset({
        email: '',
        password: '',
        employeeId: '',
        firstName: '',
        lastName: '',
        phone: '',
        designation: '',
        departmentId: '',
        teamLeadId: '',
        employmentType: 'full-time',
        role: 'employee',
        joiningDate: '',
      });
    }
  }, [open, editing, isEdit, reset]);

  const onSubmit = async (values) => {
    try {
      const payload = { ...values };
      // only plain employees report to a team lead
      if (payload.role !== 'employee') payload.teamLeadId = '';
      // '' means "clear" when editing, "not set" when creating
      ['teamLeadId', 'departmentId'].forEach((k) => {
        if (payload[k] === '') {
          if (isEdit) payload[k] = null;
          else delete payload[k];
        }
      });
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '') delete payload[k];
      });

      if (isEdit) {
        await updateMutation.mutateAsync({ id: editing._id, data: payload });
        toast.push('Employee updated', 'success');
      } else {
        await createMutation.mutateAsync(payload);
        toast.push('Employee created', 'success');
      }
      onClose();
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Employee' : 'Add Employee'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {!isEdit && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Email *"
              type="email"
              {...register('email')}
              error={errors.email?.message}
            />
            <Input
              label="Password *"
              type="password"
              {...register('password')}
              error={errors.password?.message}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="First Name *"
            {...register('firstName')}
            error={errors.firstName?.message}
          />
          <Input
            label="Last Name *"
            {...register('lastName')}
            error={errors.lastName?.message}
          />
        </div>

        {!isEdit && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Employee ID *"
              placeholder="EMP004"
              {...register('employeeId')}
              error={errors.employeeId?.message}
            />
            <Input
              label="Phone"
              {...register('phone')}
              error={errors.phone?.message}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Designation"
            {...register('designation')}
            error={errors.designation?.message}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Department
            </label>
            <select
              {...register('departmentId')}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Employment Type
            </label>
            <select
              {...register('employmentType')}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="full-time">Full-time</option>
              <option value="part-time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Role
            </label>
            <select
              {...register('role')}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="employee">Employee</option>
              <option value="team_lead">Team Lead</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {role === 'employee' && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Team Lead
            </label>
            <select
              {...register('teamLeadId')}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">No team lead (reports to Admin)</option>
              {teamLeads.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.firstName} {l.lastName} ({l.employeeId})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1">
              Leave requests and tasks follow this reporting line.
            </p>
          </div>
        )}

        {isEdit && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              {...register('status')}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="resigned">Resigned</option>
              <option value="terminated">Terminated</option>
            </select>
          </div>
        )}

        <Input
          label="Joining Date"
          type="date"
          {...register('joiningDate')}
          error={errors.joiningDate?.message}
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEdit ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}