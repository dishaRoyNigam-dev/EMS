import { useState } from 'react';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import { useToast } from '../../components/Toast';
import {
  useTask,
  useUpdateStatus,
  useReviewTask,
  useAddComment,
  useUploadAttachments,
} from './hooks';
import api from '../../api/axios';

const priorityColors = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
};

const statusColors = {
  pending: 'bg-slate-100 text-slate-700',
  'in-progress': 'bg-blue-100 text-blue-700',
  submitted: 'bg-purple-100 text-purple-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-500',
};

const fmt = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export default function TaskDetailModal({ taskId, onClose }) {
  const { data: task, isLoading } = useTask(taskId);
  const [comment, setComment] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [rating, setRating] = useState(5);
  const updateStatusM = useUpdateStatus();
  const reviewM = useReviewTask();
  const commentM = useAddComment();
  const uploadM = useUploadAttachments();
  const toast = useToast();

  if (isLoading || !task) {
    return (
      <Modal open={true} onClose={onClose} title="Task Details">
        <p className="text-slate-500">Loading...</p>
      </Modal>
    );
  }

  // Every button below is driven by what the SERVER says this user may do
  const perm = task.permissions || {};
  const isOverdue = task.isOverdue;

  const download = async (a) => {
    try {
      const res = await api.get(a.url, { responseType: 'blob' });
      const href = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = href;
      link.download = a.name;
      link.click();
      URL.revokeObjectURL(href);
    } catch {
      toast.push('Could not download file', 'error');
    }
  };

  const doStatus = async (status) => {
    try {
      await updateStatusM.mutateAsync({ id: task._id, data: { status } });
      toast.push(`Status: ${status}`, 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const doReview = async (action) => {
    if (action === 'reject' && !reviewNote.trim()) {
      toast.push('Rejection note required', 'error');
      return;
    }
    try {
      await reviewM.mutateAsync({
        id: task._id,
        data: {
          action,
          note: reviewNote || undefined,
          rating: action === 'approve' ? rating : undefined,
        },
      });
      toast.push(action === 'approve' ? 'Task approved ✅' : 'Task rejected', 'success');
      setReviewNote('');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const doComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await commentM.mutateAsync({ id: task._id, data: { text: comment.trim() } });
      setComment('');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const doUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    const fd = new FormData();
    for (const f of files) fd.append('files', f);
    try {
      await uploadM.mutateAsync({ id: task._id, formData: fd });
      toast.push('Files uploaded', 'success');
    } catch (err) {
      toast.push(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <Modal open={true} onClose={onClose} title={task.title} size="lg">
      <div className="space-y-5">
        {/* Meta */}
        <div className="flex flex-wrap gap-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[task.priority]}`}>
            {task.priority}
          </span>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[task.status]}`}>
            {task.status}
          </span>
          {isOverdue && (
            <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
              ⚠️ Overdue
            </span>
          )}
        </div>

        <p className="text-sm text-slate-700 whitespace-pre-wrap">{task.description}</p>

        <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 rounded-lg p-4">
          <div>
            <p className="text-xs text-slate-500">Assigned To</p>
            <p className="font-medium">
              {task.assignedTo?.firstName} {task.assignedTo?.lastName}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Assigned By</p>
            <p className="font-medium">
              {task.assignedBy?.firstName} {task.assignedBy?.lastName}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Deadline</p>
            <p className={`font-medium ${isOverdue ? 'text-red-600' : ''}`}>
              {fmt(task.deadline)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Created</p>
            <p className="font-medium">{fmt(task.createdAt)}</p>
          </div>
        </div>

        {/* Assignee actions */}
        {perm.canStart && (
          <Button onClick={() => doStatus('in-progress')} disabled={updateStatusM.isPending}>
            Start Task (In Progress)
          </Button>
        )}
        {perm.canSubmit && (
          <Button onClick={() => doStatus('submitted')} disabled={updateStatusM.isPending}>
            Submit for Review
          </Button>
        )}
        {perm.canResume && (
          <Button onClick={() => doStatus('in-progress')} disabled={updateStatusM.isPending}>
            Resume (In Progress)
          </Button>
        )}

        {/* Submission info */}
        {task.submission?.submittedAt && (
          <div className="p-4 bg-purple-50 rounded-lg">
            <p className="text-sm font-medium text-purple-800">Submitted</p>
            <p className="text-xs text-purple-700 mt-1">
              {fmt(task.submission.submittedAt)}
            </p>
            {task.submission.note && (
              <p className="text-sm text-purple-900 mt-2">"{task.submission.note}"</p>
            )}
          </div>
        )}

        {/* Review panel (assigner/admin) */}
        {perm.canReview && (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg space-y-3">
            <p className="text-sm font-medium text-yellow-800">Review Submission</p>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Note (required if rejecting)
              </label>
              <textarea
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm text-slate-700">Rating:</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} ⭐
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button variant="danger" onClick={() => doReview('reject')} disabled={reviewM.isPending}>
                Reject
              </Button>
              <Button onClick={() => doReview('approve')} disabled={reviewM.isPending}>
                Approve
              </Button>
            </div>
          </div>
        )}

        {/* Review result */}
        {task.review?.reviewedAt && (
          <div
            className={`p-4 rounded-lg ${
              task.status === 'approved' ? 'bg-green-50' : 'bg-red-50'
            }`}
          >
            <p className="text-sm font-medium">
              {task.status === 'approved' ? '✅ Approved' : '❌ Rejected'} by{' '}
              {task.review.reviewedBy?.firstName} {task.review.reviewedBy?.lastName}
            </p>
            <p className="text-xs text-slate-500 mt-1">{fmt(task.review.reviewedAt)}</p>
            {task.review.note && (
              <p className="text-sm mt-2">"{task.review.note}"</p>
            )}
            {task.review.rating && (
              <p className="text-sm mt-1">Rating: {'⭐'.repeat(task.review.rating)}</p>
            )}
          </div>
        )}

        {/* Attachments upload (assignee) */}
        {perm.canUpload && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Upload Attachments (max 5, 10MB each)
            </label>
            <input type="file" multiple onChange={doUpload} className="text-sm" />
          </div>
        )}

        {/* Attachments list */}
        {task.submission?.attachments?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Attachments</p>
            <ul className="space-y-1 text-sm">
              {task.submission.attachments.map((a, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => download(a)}
                    className="text-indigo-600 hover:underline"
                  >
                    📎 {a.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Comments */}
        <div>
          <p className="text-sm font-medium text-slate-700 mb-2">
            Comments ({task.comments?.length || 0})
          </p>
          <div className="space-y-2 max-h-60 overflow-y-auto mb-3">
            {task.comments?.map((c) => (
              <div key={c._id} className="bg-slate-50 rounded-lg p-3 text-sm">
                <p className="font-medium text-slate-800">
                  {c.author?.firstName} {c.author?.lastName}
                </p>
                <p className="text-slate-600 mt-1">{c.text}</p>
                <p className="text-xs text-slate-400 mt-1">{fmt(c.createdAt)}</p>
              </div>
            ))}
            {(!task.comments || task.comments.length === 0) && (
              <p className="text-sm text-slate-400">No comments yet</p>
            )}
          </div>

          {perm.canComment && (
            <form onSubmit={doComment} className="flex gap-2">
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <Button type="submit" disabled={commentM.isPending}>
                Post
              </Button>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}