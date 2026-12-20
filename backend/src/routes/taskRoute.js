import { Router } from 'express';
import * as ctrl from '../controllers/taskController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import { uploadTaskFiles } from '../middlewares/upload.js';
import {
  createTaskSchema,
  updateTaskSchema,
  updateStatusSchema,
  reviewTaskSchema,
  commentSchema,
  listTasksSchema,
  idParamSchema,
  downloadSchema,
} from '../validators/taskValidator.js';

const router = Router();
router.use(protect);

const lead = requireRole('admin', 'team_lead');

// Everyone (receive / work / comment)
router.get('/my', ctrl.myTasks);
router.patch('/:id/status', validate(updateStatusSchema), ctrl.updateStatus);
router.post('/:id/comments', validate(commentSchema), ctrl.addComment);
// authorize BEFORE multer so unauthorised callers never write files
router.post('/:id/attachments', validate(idParamSchema), ctrl.authorizeUpload, uploadTaskFiles, ctrl.addAttachments);
router.get('/:id/attachments/:filename', validate(downloadSchema), ctrl.downloadAttachment);

// Admin + Team Lead (assign / manage / review) — fine-grained rules live in utils/permissions.js
router.get('/', lead, validate(listTasksSchema), ctrl.listTasks);
router.get('/team', requireRole('team_lead'), ctrl.teamTasks);
router.post('/', lead, validate(createTaskSchema), ctrl.createTask);
router.put('/:id', lead, validate(updateTaskSchema), ctrl.updateTask);
router.patch('/:id/review', lead, validate(reviewTaskSchema), ctrl.reviewTask);
router.patch('/:id/cancel', lead, validate(idParamSchema), ctrl.cancelTask);

// Admin only
router.delete('/:id', requireRole('admin'), validate(idParamSchema), ctrl.deleteTask);

// Detail — controller checks visibility
router.get('/:id', validate(idParamSchema), ctrl.getTask);

export default router;
