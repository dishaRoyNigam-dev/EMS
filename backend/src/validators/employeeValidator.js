import { z } from 'zod';
import { objectId, nullableObjectId, password, pagination, dateOnly } from './common.js';

const str = (max) => z.string().trim().max(max);

const addressSchema = z
  .object({
    street: str(200).optional(),
    city: str(100).optional(),
    state: str(100).optional(),
    pincode: str(12).optional(),
    country: str(100).optional(),
  })
  .optional();

const money = z.coerce.number().min(0).max(1e9);
const salarySchema = z
  .object({
    basic: money.optional(),
    hra: money.optional(),
    allowances: money.optional(),
    deductions: money.optional(),
  })
  .optional();

const bankSchema = z
  .object({
    accountNumber: str(30).optional(),
    ifsc: str(15).optional(),
    bankName: str(100).optional(),
  })
  .optional();

const role = z.enum(['admin', 'team_lead', 'employee']);
const empStatus = z.enum(['active', 'inactive', 'resigned', 'terminated']);
const employmentType = z.enum(['full-time', 'part-time', 'contract', 'intern']);

const profileFields = {
  firstName: str(60).min(1),
  lastName: str(60).min(1),
  phone: str(20),
  dob: dateOnly,
  gender: z.enum(['male', 'female', 'other']),
  designation: str(100),
  joiningDate: dateOnly,
  employmentType,
};

export const createEmployeeSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email('Invalid email'),
    password,
    role: role.default('employee'),
    employeeId: z.string().trim().toUpperCase().min(2).max(20),
    firstName: profileFields.firstName,
    lastName: profileFields.lastName,
    phone: profileFields.phone.optional(),
    dob: profileFields.dob.optional(),
    gender: profileFields.gender.optional(),
    address: addressSchema,
    designation: profileFields.designation.optional(),
    departmentId: nullableObjectId('department').optional(),
    teamLeadId: nullableObjectId('team lead').optional(),
    joiningDate: profileFields.joiningDate.optional(),
    employmentType: employmentType.optional(),
    salary: salarySchema,
    bankDetails: bankSchema,
  }),
});

export const updateEmployeeSchema = z.object({
  params: z.object({ id: objectId('employee id') }),
  body: z.object({
    firstName: profileFields.firstName.optional(),
    lastName: profileFields.lastName.optional(),
    phone: profileFields.phone.optional(),
    dob: profileFields.dob.optional(),
    gender: profileFields.gender.optional(),
    address: addressSchema,
    designation: profileFields.designation.optional(),
    departmentId: nullableObjectId('department').optional(),
    teamLeadId: nullableObjectId('team lead').optional(),
    joiningDate: profileFields.joiningDate.optional(),
    employmentType: employmentType.optional(),
    salary: salarySchema,
    bankDetails: bankSchema,
    status: empStatus.optional(),
    role: role.optional(),
  }),
});

export const updateEmployeeStatusSchema = z.object({
  params: z.object({ id: objectId('employee id') }),
  body: z.object({ isActive: z.boolean() }),
});

export const resetPasswordSchema = z.object({
  params: z.object({ id: objectId('employee id') }),
  body: z.object({ newPassword: password }),
});

export const listEmployeesSchema = z.object({
  query: z.object({
    ...pagination,
    search: z.string().trim().max(100).optional(),
    departmentId: objectId('department').optional(),
    status: empStatus.optional(),
    role: role.optional(),
  }),
});
