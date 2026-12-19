import { Router } from 'express';
import * as ctrl from '../controllers/dashboardController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(protect);

router.get('/admin', requireRole('admin', 'team_lead'), ctrl.overviewDashboard);
router.get('/employee', ctrl.employeeDashboard);

export default router;