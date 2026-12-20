import { Router } from 'express';
import * as ctrl from '../controllers/announcementController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import { createAnnouncementSchema, updateAnnouncementSchema } from '../validators/announcementValidator.js';
import { idParam } from '../validators/common.js';

const router = Router();
router.use(protect);

router.get('/', ctrl.listAnnouncements);
router.post('/', requireRole('admin'), validate(createAnnouncementSchema), ctrl.createAnnouncement);
router.put('/:id', requireRole('admin'), validate(updateAnnouncementSchema), ctrl.updateAnnouncement);
router.delete('/:id', requireRole('admin'), validate(idParam), ctrl.deleteAnnouncement);

export default router;
