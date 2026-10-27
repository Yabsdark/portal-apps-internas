import { prisma } from "../config/db.js";
import { HttpError } from "../lib/http.js";
import { writeAudit } from "./audit.service.js";

export function listPermissions(userId) {
  return prisma.permission.findMany({
    where: { userId },
    include: { app: true },
    orderBy: { grantedAt: "asc" },
  });
}

export async function replacePermissions(actor, userId, appIds) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, "Usuario no encontrado");

  const uniqueIds = [...new Set(appIds)];
  if (uniqueIds.length > 0) {
    const found = await prisma.app.count({ where: { id: { in: uniqueIds } } });
    if (found !== uniqueIds.length) {
      throw new HttpError(400, "Hay programas que no existen");
    }
  }

  await prisma.$transaction([
    prisma.permission.deleteMany({ where: { userId } }),
    ...(uniqueIds.length
      ? [
          prisma.permission.createMany({
            data: uniqueIds.map((appId) => ({
              userId,
              appId,
              grantedBy: actor.id,
            })),
          }),
        ]
      : []),
  ]);

  await writeAudit(actor.id, "permission.replace", "user", userId, uniqueIds.join(","));
  return listPermissions(userId);
}
