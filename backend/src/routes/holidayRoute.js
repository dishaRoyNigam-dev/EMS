import { Router } from 'express';
import * as ctrl from '../controllers/holidayController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import {
  createHolidaySchema,
  updateHolidaySchema,
  listHolidaysSchema,
  idParamSchema,
} from '../validators/holidayValidator.js';

const router = Router();
router.use(protect);

router.get('/', validate(listHolidaysSchema), ctrl.listHolidays);
router.post('/', requireRole('admin'), validate(createHolidaySchema), ctrl.createHoliday);
router.put('/:id', requireRole('admin'), validate(updateHolidaySchema), ctrl.updateHoliday);
router.delete('/:id', requireRole('admin'), validate(idParamSchema), ctrl.deleteHoliday);

export default router;
