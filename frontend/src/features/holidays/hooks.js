import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../../api/holidayApi';

export const useHolidays = (year) =>
  useQuery({ queryKey: ['holidays', year], queryFn: () => api.listHolidaysApi({ year }).then((r) => r.data) });

export const useCreateHoliday = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.createHolidayApi, onSuccess: () => qc.invalidateQueries({ queryKey: ['holidays'] }) });
};

export const useDeleteHoliday = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.deleteHolidayApi, onSuccess: () => qc.invalidateQueries({ queryKey: ['holidays'] }) });
};