import { photoUpload } from '../config/upload.js';
import * as uploadService from '../services/upload.service.js';
import { asyncHandler, ok } from '../utils/http.js';

export const photo = asyncHandler(async (req, res) => {
  const requestedEmployeeId =
    typeof req.body?.employeeId === 'string' && req.body.employeeId.trim()
      ? req.body.employeeId.trim()
      : undefined;

  ok(
    res,
    await uploadService.saveEmployeePhoto(req.file, requestedEmployeeId, req.user!),
    { message: 'Photo uploaded successfully', status: 201 },
  );
});

export const photoMiddleware = photoUpload;
