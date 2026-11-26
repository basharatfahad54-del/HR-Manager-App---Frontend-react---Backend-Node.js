import { getDashboard } from '../services/dashboard.service.js';
import { asyncHandler, ok } from '../utils/http.js';

export const get = asyncHandler(async (req, res) => {
  ok(res, await getDashboard(req.user!));
});
