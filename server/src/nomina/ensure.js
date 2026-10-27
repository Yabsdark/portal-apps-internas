import { prisma } from "../config/db.js";

export async function ensureAppNomina() {
  const app = await prisma.app.upsert({
    where: { slug: "recalculo-nomina" },
    update: {
      name: "Recálculo de nómina",
      description: "Carga los PDF de nómina, los marca y descarga el Excel.",
      launchType: "internal",
      routePath: "/apps/recalculo-nomina",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "Recálculo de nómina",
      slug: "recalculo-nomina",
      description: "Carga los PDF de nómina, los marca y descarga el Excel.",
      icon: "file",
      launchType: "internal",
      routePath: "/apps/recalculo-nomina",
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
