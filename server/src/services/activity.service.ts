import { prisma } from '../config/prisma.js';
import { pagination, paginationMeta } from '../utils/http.js';

export async function listActivities(query: Record<string, unknown>) {
  const { page, limit, skip } = pagination(query, 10);
  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { actor: { select: { id: true, email: true } } },
    }),
    prisma.activityLog.count(),
  ]);
  return { items, meta: paginationMeta(page, limit, total) };
}
