import { Router } from 'express';
import * as ctrl from '../controllers/announcementController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', ctrl.listAnnouncements);
router.post('/', requireRole('admin'), ctrl.createAnnouncement);
router.put('/:id', requireRole('admin'), ctrl.updateAnnouncement);
router.delete('/:id', requireRole('admin'), ctrl.deleteAnnouncement);

export default router;