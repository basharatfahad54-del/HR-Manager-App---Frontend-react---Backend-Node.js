import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { hasPermission, type AuthUser, type Permission } from '../types/domain.js';
import { Errors } from '../utils/http.js';
import { verifyAccessToken } from '../utils/tokens.js';

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.header('Authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) throw Errors.unauthorized('A bearer token is required');

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { employee: { select: { departmentId: true } } },
    });
    if (!user || !user.isActive) throw Errors.unauthorized('Your account is inactive or no longer exists');

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role as AuthUser['role'],
      employeeId: user.employeeId,
      departmentId: user.employee?.departmentId ?? null,
      isActive: user.isActive,
      isGuest: payload.guest === true,
    };
    next();
  } catch (error) {
    if (error instanceof Error && error.name === 'JsonWebTokenError') {
      next(Errors.unauthorized('Invalid authentication token'));
      return;
    }
    if (error instanceof Error && error.name === 'TokenExpiredError') {
      next(Errors.unauthorized('Authentication token has expired'));
      return;
    }
    next(error);
  }
}

export function authorize(...permissions: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(Errors.unauthorized());
      return;
    }
    if (!permissions.some((permission) => hasPermission(req.user!.role as AuthUser['role'], permission))) {
      next(Errors.forbidden('Your role does not have access to this resource'));
      return;
    }
    next();
  };
}

/** Guest tokens unlock read-only demo browsing; mutations still need a real account. */
export function requireAccount(req: Request, _res: Response, next: NextFunction): void {
  if (req.user?.isGuest) {
    next(Errors.forbidden('Sign in to make changes'));
    return;
  }
  next();
}
