import { Router } from 'express';
import * as ctrl from '../controllers/leaveController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import {
  applyLeaveSchema,
  reviewLeaveSchema,
  listLeavesSchema,
  idParamSchema,
  balanceParamsSchema,
} from '../validators/leaveValidator.js';

const router = Router();

router.use(protect);

// Employee routes
router.post('/', validate(applyLeaveSchema), ctrl.applyLeave);
router.get('/my', ctrl.myLeaves);
router.get('/my/balance', ctrl.myBalance);
router.patch('/:id/cancel', validate(idParamSchema), ctrl.cancelLeave);

// Admin / Team Lead routes
router.get('/', requireRole('admin', 'team_lead'), validate(listLeavesSchema), ctrl.listLeaves);
router.patch(
  '/:id/review',
  requireRole('admin', 'team_lead'),
  validate(reviewLeaveSchema),
  ctrl.reviewLeave
);
router.get(
  '/balance/:employeeId',
  requireRole('admin', 'team_lead'),
  validate(balanceParamsSchema),
  ctrl.getEmployeeBalance
);
router.put(
  '/balance/:employeeId',
  requireRole('admin'),
  validate(balanceParamsSchema),
  ctrl.updateEmployeeBalance
);

export default router;