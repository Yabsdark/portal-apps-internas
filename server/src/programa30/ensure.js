import { prisma } from "../config/db.js";

const descripcion = "Cruza las sumarias CAME, la balanza al 30 de septiembre y la balanza final de la empresa.";

export async function ensureAppPrograma30() {
  const app = await prisma.app.upsert({
    where: { slug: "30" },
    update: {
      name: "30",
      description: descripcion,
      icon: "30",
      launchType: "internal",
      routePath: "/apps/30",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "30",
      slug: "30",
      description: descripcion,
      icon: "30",
      launchType: "internal",
      routePath: "/apps/30",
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
