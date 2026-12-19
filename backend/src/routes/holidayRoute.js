import { Router } from 'express';
import * as ctrl from '../controllers/holidayController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', ctrl.listHolidays);
router.post('/', requireRole('admin'), ctrl.createHoliday);
router.put('/:id', requireRole('admin'), ctrl.updateHoliday);
router.delete('/:id', requireRole('admin'), ctrl.deleteHoliday);

export default router;