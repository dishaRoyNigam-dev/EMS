import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as leaveApi from '../../api/leaveApi';

export const useMyLeaves = () =>
  useQuery({
    queryKey: ['leaves', 'my'],
    queryFn: () => leaveApi.getMyLeavesApi().then((r) => r.data.data),
  });

export const useMyBalance = () =>
  useQuery({
    queryKey: ['leaves', 'my-balance'],
    queryFn: () => leaveApi.getMyBalanceApi().then((r) => r.data),
  });

export const useAllLeaves = (params) =>
  useQuery({
    queryKey: ['leaves', 'all', params],
    queryFn: () => leaveApi.listLeavesApi(params).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

export const useApplyLeave = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: leaveApi.applyLeaveApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves'] });
    },
  });
};

export const useCancelLeave = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: leaveApi.cancelLeaveApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });
};

export const useReviewLeave = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => leaveApi.reviewLeaveApi(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });
};