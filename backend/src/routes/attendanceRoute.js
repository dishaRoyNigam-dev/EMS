import { Router } from 'express';
import * as ctrl from '../controllers/attendanceController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import {
  checkInSchema,
  manualMarkSchema,
  updateAttendanceSchema,
  listAttendanceSchema,
  myAttendanceSchema,
  idParamSchema,
} from '../validators/attendanceValidator.js';

const router = Router();

router.use(protect);

// Employee routes
router.post('/check-in', validate(checkInSchema), ctrl.checkIn);
router.post('/check-out', ctrl.checkOut);
router.get('/today', ctrl.getToday);
router.get('/my', validate(myAttendanceSchema), ctrl.myAttendance);

// Admin routes
router.get(
  '/',
  requireRole('admin', 'team_lead'),
  validate(listAttendanceSchema),
  ctrl.listAttendance
);
router.post('/', requireRole('admin'), validate(manualMarkSchema), ctrl.manualMark);
router.put(
  '/:id',
  requireRole('admin'),
  validate(updateAttendanceSchema),
  ctrl.updateAttendance
);
router.delete(
  '/:id',
  requireRole('admin'),
  validate(idParamSchema),
  ctrl.deleteAttendance
);

export default router;