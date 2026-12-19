import { Router } from 'express';
import * as ctrl from '../controllers/departmentController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';
import validate from '../middlewares/validate.js';
import {
  createDepartmentSchema,
  updateDepartmentSchema,
  idParamSchema,
} from '../validators/departmentValidator.js';

const router = Router();

router.use(protect);

router.get('/', ctrl.listDepartments);
router.get('/:id', validate(idParamSchema), ctrl.getDepartment);

router.post(
  '/',
  requireRole('admin'),
  validate(createDepartmentSchema),
  ctrl.createDepartment
);
router.put(
  '/:id',
  requireRole('admin'),
  validate(updateDepartmentSchema),
  ctrl.updateDepartment
);
router.delete(
  '/:id',
  requireRole('admin'),
  validate(idParamSchema),
  ctrl.deleteDepartment
);

export default router;