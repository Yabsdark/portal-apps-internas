import { prisma } from "../config/db.js";

export function usageReport({ userId, appId, from, to }) {
  const startedAt = {};
  if (from) startedAt.gte = new Date(`${from}T00:00:00`);
  if (to) startedAt.lte = new Date(`${to}T23:59:59.999`);

  return prisma.usageSession.findMany({
    where: {
      userId: userId || undefined,
      appId: appId || undefined,
      ...(from || to ? { startedAt } : {}),
    },
    include: {
      user: { select: { id: true, username: true, displayName: true } },
      app: { select: { id: true, name: true, slug: true } },
      idleEvents: { orderBy: { startedAt: "asc" } },
    },
    orderBy: { startedAt: "desc" },
    take: 500,
  });
}
