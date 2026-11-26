import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/index.js';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const Errors = {
  badRequest: (message = 'Invalid request', details?: unknown) => new AppError(400, 'BAD_REQUEST', message, details),
  unauthorized: (message = 'Authentication required') => new AppError(401, 'UNAUTHORIZED', message),
  forbidden: (message = 'You do not have permission to perform this action') =>
    new AppError(403, 'FORBIDDEN', message),
  notFound: (message = 'Resource not found') => new AppError(404, 'NOT_FOUND', message),
  conflict: (message = 'Resource already exists') => new AppError(409, 'CONFLICT', message),
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
};

export type ApiFailure = {
  success: false;
  error: { code: string; message: string; details?: unknown };
};

export function ok<T>(
  res: Response,
  data: T,
  options: { message?: string; meta?: Record<string, unknown>; status?: number } = {},
): Response {
  const body: ApiSuccess<T> = { success: true, data, ...options };
  return res.status(options.status ?? 200).json(body);
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): Response {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: error.flatten() },
    } satisfies ApiFailure);
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      error: { code: error.code, message: error.message, details: error.details },
    } satisfies ApiFailure);
  }

  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    return res.status(400).json({
      success: false,
      error: {
        code: tooLarge ? 'FILE_TOO_LARGE' : 'INVALID_UPLOAD',
        message: tooLarge ? 'Image must be 5 MB or smaller' : 'Invalid photo upload',
        details: { field: error.field },
      },
    } satisfies ApiFailure);
  }

  // The test suite uses a separately generated SQLite client, so its error
  // class is not `instanceof` the PostgreSQL client's error class. Match by
  // code as well to keep error mapping consistent across both providers.
  const prismaError = error as { code?: unknown; meta?: unknown };
  const isPrismaError =
    error instanceof Prisma.PrismaClientKnownRequestError ||
    (typeof error === 'object' && error !== null && typeof prismaError.code === 'string');
  if (isPrismaError) {
    if (prismaError.code === 'P2002') {
      const meta = prismaError.meta as { target?: string[] | string } | undefined;
      const target = Array.isArray(meta?.target) ? meta.target.join(', ') : (meta?.target ?? 'field');
      return res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE_VALUE', message: `A record with this ${target} already exists` },
      } satisfies ApiFailure);
    }
    if (prismaError.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found' },
      } satisfies ApiFailure);
    }
    if (prismaError.code === 'P2003') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REFERENCE', message: 'A referenced record does not exist' },
      } satisfies ApiFailure);
    }
  }

  console.error('Unhandled error:', error);
  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  } satisfies ApiFailure);
}

export function pagination(query: Record<string, unknown>, defaultLimit = 10) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function paginationMeta(page: number, limit: number, total: number) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export function parseId(value: string, label = 'id'): string {
  if (!value || typeof value !== 'string') throw Errors.badRequest(`Invalid ${label}`);
  return value;
}
