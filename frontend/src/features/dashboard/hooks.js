import { useQuery } from '@tanstack/react-query';
import * as api from '../../api/dashboardApi';

export const useAdminDashboard = () =>
  useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: () => api.getAdminDashboardApi().then((r) => r.data.data),
  });

export const useEmployeeDashboard = () =>
  useQuery({
    queryKey: ['dashboard', 'employee'],
    queryFn: () => api.getEmployeeDashboardApi().then((r) => r.data.data),
  });