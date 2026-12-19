import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../../api/announcementApi';

export const useAnnouncements = () =>
  useQuery({ queryKey: ['announcements'], queryFn: () => api.listAnnouncementsApi().then((r) => r.data.data) });

export const useCreateAnnouncement = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.createAnnouncementApi, onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements'] }) });
};

export const useUpdateAnnouncement = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.updateAnnouncementApi(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements'] }),
  });
};

export const useDeleteAnnouncement = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.deleteAnnouncementApi, onSuccess: () => qc.invalidateQueries({ queryKey: ['announcements'] }) });
};