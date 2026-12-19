import { Router } from 'express';
import healthRoute from './healthRoute.js';
import authRoute from './authRoute.js';
import departmentRoute from './departmentRoute.js';
import employeeRoute from './employeeRoute.js';
import attendanceRoute from './attendanceRoute.js';
import leaveRoute from './leaveRoute.js';
import taskRoute from './taskRoute.js';
import announcementRoute from './announcementRoute.js';
import holidayRoute from './holidayRoute.js';
import settingsRoute from './settingsRoute.js';
import dashboardRoute from './dashboardRoute.js';

const router = Router();

router.use('/health', healthRoute);
router.use('/auth', authRoute);
router.use('/departments', departmentRoute);
router.use('/employees', employeeRoute);
router.use('/attendance', attendanceRoute);
router.use('/leaves', leaveRoute);
router.use('/tasks', taskRoute);
router.use('/announcements', announcementRoute);
router.use('/holidays', holidayRoute);
router.use('/settings', settingsRoute);
router.use('/dashboard', dashboardRoute);

export default router;