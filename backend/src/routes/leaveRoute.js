import { Router } from 'express';
import * as ctrl from '../controllers/leaveController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import {
  applyLeaveSchema,
  reviewLeaveSchema,
  listLeavesSchema,
  idParamSchema,
  myBalanceSchema,
  balanceParamsSchema,
  updateBalanceSchema,
} from '../validators/leaveValidator.js';

const router = Router();
router.use(protect);

const lead = requireRole('admin', 'team_lead');

// Everyone (own leaves)
router.post('/', validate(applyLeaveSchema), ctrl.applyLeave);
router.get('/my', ctrl.myLeaves);
router.get('/my/balance', validate(myBalanceSchema), ctrl.myBalance);
router.patch('/:id/cancel', validate(idParamSchema), ctrl.cancelLeave);

// Managers — who may approve WHOM is enforced in utils/permissions.js#canReviewLeave
router.get('/', lead, validate(listLeavesSchema), ctrl.listLeaves);
router.patch('/:id/review', lead, validate(reviewLeaveSchema), ctrl.reviewLeave);
router.get('/balance/:employeeId', lead, validate(balanceParamsSchema), ctrl.getEmployeeBalance);
router.put('/balance/:employeeId', requireRole('admin'), validate(updateBalanceSchema), ctrl.updateEmployeeBalance);

export default router;
