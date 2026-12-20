import { Router } from 'express';
import * as ctrl from '../controllers/settingsController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import { updateSettingsSchema } from '../validators/settingsValidator.js';

const router = Router();
router.use(protect);

router.get('/', ctrl.getSettingsHandler);
router.put('/', requireRole('admin'), validate(updateSettingsSchema), ctrl.updateSettings);

export default router;
