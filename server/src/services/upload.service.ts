import { unlinkSync } from 'node:fs';
import path from 'node:path';
import { uploadDir } from '../config/upload.js';
import { prisma } from '../config/prisma.js';
import type { AuthUser } from '../types/domain.js';
import { PERMISSIONS, hasPermission } from '../types/domain.js';
import { Errors } from '../utils/http.js';
import { logActivity } from './access.js';

function removeUploadedFile(file: Express.Multer.File): void {
  try {
    unlinkSync(path.join(uploadDir, file.filename));
  } catch {
    // The request may have failed before multer wrote the file; nothing to do.
  }
}

export async function saveEmployeePhoto(
  file: Express.Multer.File | undefined,
  requestedEmployeeId: string | undefined,
  actor: AuthUser,
) {
  if (!file) throw Errors.badRequest('Choose an image to upload');

  try {
    const employeeId = requestedEmployeeId || actor.employeeId;
    if (!employeeId) throw Errors.notFound('No employee profile is linked to this account');

    const isSelf = employeeId === actor.employeeId;
    if (!isSelf && !hasPermission(actor.role, PERMISSIONS.EMPLOYEE_WRITE)) {
      throw Errors.forbidden('You can only upload a photo for your own profile');
    }

    const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) throw Errors.notFound('Employee not found');

    const photoUrl = `/uploads/${file.filename}`;
    await prisma.employee.update({ where: { id: employeeId }, data: { photoUrl } });
    await logActivity(actor.id, 'UPDATE', 'EmployeePhoto', employeeId, `Updated profile photo for ${employee.firstName} ${employee.lastName}`);

    return {
      employeeId,
      photoUrl,
      fullName: `${employee.firstName} ${employee.lastName}`,
    };
  } catch (error) {
    removeUploadedFile(file);
    throw error;
  }
}
