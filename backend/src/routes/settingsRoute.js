import { Router } from 'express';
import * as ctrl from '../controllers/settingsController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', ctrl.getSettings);
router.put('/', requireRole('admin'), ctrl.updateSettings);

export default router;