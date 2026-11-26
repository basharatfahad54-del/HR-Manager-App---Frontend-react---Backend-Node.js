import * as departmentService from '../services/department.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import { departmentCreateSchema, departmentListSchema, departmentUpdateSchema } from '../validators/department.js';

export const list = asyncHandler(async (req, res) => {
  const query = departmentListSchema.parse(req.query);
  const result = await departmentService.listDepartments(query);
  ok(res, result.items, { meta: result.meta });
});

export const options = asyncHandler(async (_req, res) => {
  ok(res, await departmentService.getDepartmentOptions());
});

export const get = asyncHandler(async (req, res) => {
  ok(res, await departmentService.getDepartment(String(req.params.id)));
});

export const create = asyncHandler(async (req, res) => {
  const input = departmentCreateSchema.parse(req.body);
  ok(res, await departmentService.createDepartment(input, req.user!), {
    status: 201,
    message: 'Department created successfully',
  });
});

export const update = asyncHandler(async (req, res) => {
  const input = departmentUpdateSchema.parse(req.body);
  ok(res, await departmentService.updateDepartment(String(req.params.id), input, req.user!), {
    message: 'Department updated successfully',
  });
});

export const remove = asyncHandler(async (req, res) => {
  await departmentService.deleteDepartment(String(req.params.id), req.user!);
  ok(res, { deleted: true }, { message: 'Department deleted successfully' });
});
