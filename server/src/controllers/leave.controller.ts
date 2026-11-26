import * as leaveService from '../services/leave.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import { leaveApplySchema, leaveBalanceSchema, leaveListSchema, leaveReviewSchema } from '../validators/leave.js';

export const list = asyncHandler(async (req, res) => {
  const query = leaveListSchema.parse(req.query);
  const result = await leaveService.listLeaves(query, req.user!);
  ok(res, result.items, { meta: result.meta });
});

export const balances = asyncHandler(async (req, res) => {
  const query = leaveBalanceSchema.parse(req.query);
  ok(res, await leaveService.getBalances(query, req.user!));
});

export const apply = asyncHandler(async (req, res) => {
  const input = leaveApplySchema.parse(req.body);
  ok(res, await leaveService.applyLeave(input, req.user!), {
    status: 201,
    message: 'Leave request submitted',
  });
});

export const review = asyncHandler(async (req, res) => {
  const input = leaveReviewSchema.parse(req.body);
  ok(res, await leaveService.reviewLeave(String(req.params.id), input, req.user!), {
    message: `Leave request ${input.status.toLowerCase()}`,
  });
});

export const cancel = asyncHandler(async (req, res) => {
  ok(res, await leaveService.cancelLeave(String(req.params.id), req.user!), { message: 'Leave request cancelled' });
});
