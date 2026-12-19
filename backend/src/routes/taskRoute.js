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
} from '../validators/taskValidator.js';

const router = Router();
router.use(protect);

// Employee view (own tasks)
router.get('/my', ctrl.myTasks);
router.patch('/:id/status', validate(updateStatusSchema), ctrl.updateStatus);
router.post('/:id/comments', validate(commentSchema), ctrl.addComment);
router.post('/:id/attachments', uploadTaskFiles, ctrl.addAttachments);

// Admin + Team Lead
router.get('/', requireRole('admin', 'team_lead'), validate(listTasksSchema), ctrl.listTasks);
router.get('/team', requireRole('team_lead'), ctrl.teamTasks);
router.post('/', requireRole('admin', 'team_lead'), validate(createTaskSchema), ctrl.createTask);
router.put('/:id', requireRole('admin', 'team_lead'), validate(updateTaskSchema), ctrl.updateTask);
router.patch('/:id/review', requireRole('admin', 'team_lead'), validate(reviewTaskSchema), ctrl.reviewTask);
router.patch('/:id/cancel', requireRole('admin', 'team_lead'), validate(idParamSchema), ctrl.cancelTask);

// Admin only
router.delete('/:id', requireRole('admin'), validate(idParamSchema), ctrl.deleteTask);

// Detail — anyone with access (controller checks)
router.get('/:id', validate(idParamSchema), ctrl.getTask);

export default router;