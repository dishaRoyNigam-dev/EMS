import { Router } from 'express';
import * as ctrl from '../controllers/employeeController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  resetPasswordSchema,
  listEmployeesSchema,
} from '../validators/employeeValidator.js';
import { idParam } from '../validators/common.js';

const router = Router();
router.use(protect);

const lead = requireRole('admin', 'team_lead');
const admin = requireRole('admin');

// Specific routes FIRST so /:id doesn't swallow them
router.get('/directory', ctrl.getDirectory);
router.get('/salary/my', ctrl.getMySalary);
router.get('/salary', admin, ctrl.listSalaries);
router.get('/options', lead, ctrl.employeeOptions);
router.get('/team-leads', admin, ctrl.listTeamLeads);

router.get('/', lead, validate(listEmployeesSchema), ctrl.listEmployees);
router.post('/', admin, validate(createEmployeeSchema), ctrl.createEmployee);
router.get('/:id', lead, validate(idParam), ctrl.getEmployee);
router.put('/:id', admin, validate(updateEmployeeSchema), ctrl.updateEmployee);
router.patch('/:id/status', admin, validate(updateEmployeeStatusSchema), ctrl.updateEmployeeStatus);
router.patch('/:id/password', admin, validate(resetPasswordSchema), ctrl.resetEmployeePassword);
router.delete('/:id', admin, validate(idParam), ctrl.deleteEmployee);

export default router;
