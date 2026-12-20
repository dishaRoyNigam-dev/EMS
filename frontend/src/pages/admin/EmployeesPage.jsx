import { useState } from 'react';
import { useEmployees, useToggleEmployeeStatus, useDepartments } from '../../features/employees/hooks';
import Button from '../../components/Button';
import EmployeeFormModal from '../../features/employees/EmployeeFormModal';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../context/AuthContext';

const statusBadge = {
  active: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  inactive: 'bg-slate-100 text-slate-600 border border-slate-200/80',
  resigned: 'bg-amber-50 text-amber-700 border border-amber-200/80',
  terminated: 'bg-rose-50 text-rose-700 border border-rose-200/80',
};

export default function EmployeesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const params = {
    page,
    limit: 10,
    ...(search && { search }),
    ...(departmentId && { departmentId }),
    ...(status && { status }),
  };

  const { data, isLoading } = useEmployees(params);
  const { data: departments = [] } = useDepartments();
  const toggleStatus = useToggleEmployeeStatus();
  const toast = useToast();
  const isAdmin = useAuth().user?.role === 'admin';

  const employees = data?.data || [];
  const pagination = data?.pagination;

  const onSearchChange = (v) => {
    setSearch(v);
    setPage(1);
  };
  const onDeptChange = (v) => {
    setDepartmentId(v);
    setPage(1);
  };
  const onStatusChange = (v) => {
    setStatus(v);
    setPage(1);
  };

  const handleToggle = async (emp) => {
    try {
      await toggleStatus.mutateAsync({
        id: emp._id,
        isActive: !emp.isActive,
      });
      toast.push(
        emp.isActive ? 'Employee deactivated' : 'Employee activated',
        'success'
      );
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employees</h1>
          <p className="text-slate-500 text-sm mt-1">
            {isAdmin ? 'Manage all employees in the organisation' : 'Your team'}
          </p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            + Add Employee
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search by name, email, ID..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm w-full sm:w-64 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        />
        <select
          value={departmentId}
          onChange={(e) => onDeptChange(e.target.value)}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548]"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="resigned">Resigned</option>
          <option value="terminated">Terminated</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Designation</th>
                <th className="px-5 py-3.5">Team Lead</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    Loading employees...
                  </td>
                </tr>
              )}
              {!isLoading && employees.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    No employees found
                  </td>
                </tr>
              )}
              {employees.map((emp) => (
                <tr key={emp._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#181548]/10 text-[#181548] flex items-center justify-center text-xs font-semibold shrink-0">
                        {emp.firstName?.[0]}
                        {emp.lastName?.[0]}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">
                          {emp.firstName} {emp.lastName}
                        </p>
                        <p className="text-xs text-slate-500">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 font-mono text-xs">{emp.employeeId}</td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {emp.departmentId?.name || '—'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {emp.designation || '—'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {emp.teamLeadId
                      ? `${emp.teamLeadId.firstName} ${emp.teamLeadId.lastName}`
                      : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 capitalize">
                    {emp.role?.replace('_', ' ')}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                        statusBadge[emp.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {emp.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                    {isAdmin && (<>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(emp);
                        setModalOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggle(emp)}
                    >
                      {emp.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                    </>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-sm bg-slate-50/50">
            <p className="text-slate-500 text-xs">
              Page {pagination.page} of {pagination.totalPages} —{' '}
              {pagination.total} total
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <EmployeeFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
      />
    </div>
  );
}
