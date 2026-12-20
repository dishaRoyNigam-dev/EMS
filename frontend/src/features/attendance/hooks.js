import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as attApi from '../../api/attendanceApi';

export const useTodayAttendance = () =>
  useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: () => attApi.getTodayApi().then((r) => r.data),
    refetchInterval: 60000,
  });

export const useMyAttendance = (params) =>
  useQuery({
    queryKey: ['attendance', 'my', params],
    queryFn: () => attApi.getMyAttendanceApi(params).then((r) => r.data),
  });

export const useAllAttendance = (params) =>
  useQuery({
    queryKey: ['attendance', 'all', params],
    queryFn: () => attApi.listAttendanceApi(params).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

export const useCheckIn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: attApi.checkInApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
};

export const useCheckOut = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: attApi.checkOutApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
};