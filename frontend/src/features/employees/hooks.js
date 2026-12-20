import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as empApi from '../../api/employeeApi';
import * as deptApi from '../../api/departmentApi';

export const useEmployees = (params) =>
  useQuery({
    queryKey: ['employees', params],
    queryFn: () => empApi.listEmployees(params).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

export const useEmployee = (id) =>
  useQuery({
    queryKey: ['employee', id],
    queryFn: () => empApi.getEmployee(id).then((r) => r.data.data),
    enabled: !!id,
  });

export const useCreateEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: empApi.createEmployee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
};

export const useUpdateEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => empApi.updateEmployee(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['employee', id] });
    },
  });
};

export const useToggleEmployeeStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }) => empApi.updateEmployeeStatus(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
};

export const useDeleteEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: empApi.deleteEmployee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
};

export const useDepartments = () =>
  useQuery({
    queryKey: ['departments'],
    queryFn: () => deptApi.listDepartments().then((r) => r.data.data),
  });

export const useCreateDepartment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deptApi.createDepartment,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['departments'] }),
  });
};

export const useUpdateDepartment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => deptApi.updateDepartment(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['departments'] }),
  });
};

export const useDeleteDepartment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deptApi.deleteDepartment,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['departments'] }),
  });
};

// Light, role-scoped list for pickers: admin → everyone active, team lead → self + own team
export const useEmployeeOptions = () =>
  useQuery({
    queryKey: ['employees', 'options'],
    queryFn: () => empApi.getEmployeeOptions().then((r) => r.data.data),
    staleTime: 60_000,
  });

export const useTeamLeads = () =>
  useQuery({
    queryKey: ['employees', 'team-leads'],
    queryFn: () => empApi.getTeamLeads().then((r) => r.data.data),
  });
