import * as employeeService from '../services/employee.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import { employeeCreateSchema, employeeListSchema, employeeUpdateSchema } from '../validators/employee.js';

export const list = asyncHandler(async (req, res) => {
  const query = employeeListSchema.parse(req.query);
  const result = await employeeService.listEmployees(query, req.user!);
  ok(res, result.items, { meta: result.meta });
});

export const options = asyncHandler(async (_req, res) => {
  const result = await employeeService.listEmployees(
    { page: 1, limit: 100, sort: 'firstName', order: 'asc' },
    _req.user!,
  );
  ok(res, result.items.map(({ id, employeeId, fullName, designation, departmentName }) => ({
    id,
    employeeId,
    fullName,
    designation,
    departmentName,
  })));
});

export const get = asyncHandler(async (req, res) => {
  ok(res, await employeeService.getEmployee(String(req.params.id), req.user!));
});

export const create = asyncHandler(async (req, res) => {
  const input = employeeCreateSchema.parse(req.body);
  ok(res, await employeeService.createEmployee(input, req.user!), {
    status: 201,
    message: 'Employee created successfully',
  });
});

export const update = asyncHandler(async (req, res) => {
  const input = employeeUpdateSchema.parse(req.body);
  ok(res, await employeeService.updateEmployee(String(req.params.id), input, req.user!), {
    message: 'Employee updated successfully',
  });
});

export const remove = asyncHandler(async (req, res) => {
  await employeeService.deleteEmployee(String(req.params.id), req.user!);
  ok(res, { deleted: true }, { message: 'Employee deleted successfully' });
});
