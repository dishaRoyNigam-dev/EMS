import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as taskApi from '../../api/taskApi';

export const useAllTasks = (params) =>
  useQuery({
    queryKey: ['tasks', 'all', params],
    queryFn: () => taskApi.listTasksApi(params).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

export const useMyTasks = () =>
  useQuery({
    queryKey: ['tasks', 'my'],
    queryFn: () => taskApi.myTasksApi().then((r) => r.data.data),
  });

export const useTask = (id) =>
  useQuery({
    queryKey: ['tasks', 'detail', id],
    queryFn: () => taskApi.getTaskApi(id).then((r) => r.data.data),
    enabled: !!id,
  });

export const useCreateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: taskApi.createTaskApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useUpdateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => taskApi.updateTaskApi(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useUpdateStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => taskApi.updateStatusApi(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useReviewTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => taskApi.reviewTaskApi(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useCancelTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: taskApi.cancelTaskApi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useAddComment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => taskApi.addCommentApi(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};

export const useUploadAttachments = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, formData }) => taskApi.uploadAttachmentsApi(id, formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
};