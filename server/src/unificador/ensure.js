import { prisma } from "../config/db.js";

export async function ensureAppUnificador() {
  const app = await prisma.app.upsert({
    where: { slug: "unificador" },
    update: {
      name: "Unificador",
      description: "Descarga para Windows 11 o para Ubuntu y Zorin, y pide la licencia con el ID del equipo.",
      launchType: "internal",
      routePath: "/apps/unificador",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "Unificador",
      slug: "unificador",
      description: "Descarga para Windows 11 o para Ubuntu y Zorin, y pide la licencia con el ID del equipo.",
      icon: "file",
      launchType: "internal",
      routePath: "/apps/unificador",
      isActive: true,
    },
  });

  const admins = await prisma.user.findMany({
    where: { role: "admin", isActive: true },
    select: { id: true },
  });
  const tablero = await prisma.app.findUnique({
    where: { slug: "tablero" },
    include: { permissions: { select: { userId: true } } },
  });
  const userIds = new Set([
    ...admins.map((admin) => admin.id),
    ...(tablero?.permissions || []).map((permission) => permission.userId),
  ]);
  for (const userId of userIds) {
    await prisma.permission.upsert({
      where: { userId_appId: { userId, appId: app.id } },
      update: {},
      create: { userId, appId: app.id },
    });
  }
  return app;
}
