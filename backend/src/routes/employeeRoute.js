import { Router } from 'express';
import * as ctrl from '../controllers/employeeController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  listEmployeesSchema,
} from '../validators/employeeValidator.js';
import { idParamSchema } from '../validators/departmentValidator.js';

const router = Router();
router.use(protect);

// Specific routes FIRST (so /:id doesn't swallow them)
router.get('/directory', ctrl.getDirectory);
router.get('/salary/my', ctrl.getMySalary);
router.get('/salary', requireRole('admin', 'team_lead'), ctrl.listSalaries);

// General list + CRUD
router.get('/', requireRole('admin', 'team_lead'), validate(listEmployeesSchema), ctrl.listEmployees);
router.post('/', requireRole('admin'), validate(createEmployeeSchema), ctrl.createEmployee);
router.get('/:id', requireRole('admin', 'team_lead'), validate(idParamSchema), ctrl.getEmployee);
router.put('/:id', requireRole('admin'), validate(updateEmployeeSchema), ctrl.updateEmployee);
router.patch('/:id/status', requireRole('admin'), validate(idParamSchema), ctrl.updateEmployeeStatus);
router.delete('/:id', requireRole('admin'), validate(idParamSchema), ctrl.deleteEmployee);

export default router;