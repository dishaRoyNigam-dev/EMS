import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../../api/settingsApi';
import * as salaryApi from '../../api/salaryApi';

export const useSettings = () =>
  useQuery({ queryKey: ['settings'], queryFn: () => api.getSettingsApi().then((r) => r.data.data) });

export const useUpdateSettings = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.updateSettingsApi, onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }) });
};

export const useMySalary = () =>
  useQuery({ queryKey: ['salary', 'my'], queryFn: () => salaryApi.getMySalaryApi().then((r) => r.data.data) });

export const useAllSalaries = () =>
  useQuery({ queryKey: ['salary', 'all'], queryFn: () => salaryApi.listSalariesApi().then((r) => r.data.data) });

export const useDirectory = () =>
  useQuery({ queryKey: ['directory'], queryFn: () => salaryApi.getDirectoryApi().then((r) => r.data.data) });