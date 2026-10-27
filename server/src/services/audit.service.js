import { prisma } from "../config/db.js";

export function writeAudit(actorId, action, targetType, targetId, detail = "") {
  return prisma.auditLog.create({
    data: {
      actorId,
      action,
      targetType,
      targetId: targetId ?? null,
      detail,
    },
  });
}
