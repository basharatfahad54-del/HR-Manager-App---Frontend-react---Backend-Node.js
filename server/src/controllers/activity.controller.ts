import { listActivities } from '../services/activity.service.js';
import { asyncHandler, ok } from '../utils/http.js';

export const list = asyncHandler(async (req, res) => {
  const result = await listActivities(req.query);
  ok(res, result.items, { meta: result.meta });
});
