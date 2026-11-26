import * as profileService from '../services/profile.service.js';
import { asyncHandler, ok } from '../utils/http.js';
import { profileUpdateSchema } from '../services/profile.service.js';

export const get = asyncHandler(async (req, res) => {
  ok(res, await profileService.getProfile(req.user!));
});

export const update = asyncHandler(async (req, res) => {
  ok(res, await profileService.updateProfile(profileUpdateSchema.parse(req.body), req.user!), {
    message: 'Profile updated successfully',
  });
});

export const attendance = asyncHandler(async (req, res) => {
  ok(res, await profileService.getProfileAttendance(req.user!));
});

export const leaves = asyncHandler(async (req, res) => {
  ok(res, await profileService.getProfileLeaves(req.user!));
});

export const balances = asyncHandler(async (req, res) => {
  ok(res, await profileService.getProfileBalances(req.user!));
});
