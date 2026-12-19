import { z } from 'zod';

const addressSchema = z
  .object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    country: z.string().optional(),
  })
  .optional();

const salarySchema = z
  .object({
    basic: z.number().min(0).optional(),
    hra: z.number().min(0).optional(),
    allowances: z.number().min(0).optional(),
    deductions: z.number().min(0).optional(),
  })
  .optional();

const bankSchema = z
  .object({
    accountNumber: z.string().optional(),
    ifsc: z.string().optional(),
    bankName: z.string().optional(),
  })
  .optional();

export const createEmployeeSchema = z.object({
  body: z.object({
    // User account
    email: z.string().email('Invalid email'),
    password: z.string().min(6, 'Password min 6 chars'),
    role: z.enum(['admin', 'team_lead', 'employee']).default('employee'),

    // Employee profile
    employeeId: z.string().min(2).max(20),
    firstName: z.string().min(1).max(60),
    lastName: z.string().min(1).max(60),
    phone: z.string().max(20).optional(),
    dob: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    address: addressSchema,
    designation: z.string().max(100).optional(),
    departmentId: z.string().optional(),
    teamLeadId: z.string().optional(),
    joiningDate: z.string().optional(),
    employmentType: z
      .enum(['full-time', 'part-time', 'contract', 'intern'])
      .optional(),
    salary: salarySchema,
    bankDetails: bankSchema,
  }),
});

export const updateEmployeeSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid employee id'),
  }),
  body: z.object({
    firstName: z.string().min(1).max(60).optional(),
    lastName: z.string().min(1).max(60).optional(),
    phone: z.string().max(20).optional(),
    dob: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    address: addressSchema,
    designation: z.string().max(100).optional(),
    departmentId: z.string().optional(),
    teamLeadId: z.string().optional(),
    joiningDate: z.string().optional(),
    employmentType: z
      .enum(['full-time', 'part-time', 'contract', 'intern'])
      .optional(),
    salary: salarySchema,
    bankDetails: bankSchema,
    status: z
      .enum(['active', 'inactive', 'resigned', 'terminated'])
      .optional(),
    role: z.enum(['admin', 'team_lead', 'employee']).optional(),
  }),
});

export const listEmployeesSchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(10),
    search: z.string().optional(),
    departmentId: z.string().optional(),
    status: z
      .enum(['active', 'inactive', 'resigned', 'terminated'])
      .optional(),
    role: z.enum(['admin', 'team_lead', 'employee']).optional(),
  }),
});