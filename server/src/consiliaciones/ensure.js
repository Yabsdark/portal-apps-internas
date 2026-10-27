import { prisma } from "../config/db.js";

const descripcion = "Concilia el estado de cuenta del banco con las facturas y descarga el Excel.";

export async function ensureAppConsiliaciones() {
  const app = await prisma.app.upsert({
    where: { slug: "consiliaciones" },
    update: {
      name: "Consiliaciones",
      description: descripcion,
      launchType: "internal",
      routePath: "/apps/consiliaciones",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "Consiliaciones",
      slug: "consiliaciones",
      description: descripcion,
      icon: "file",
      launchType: "internal",
      routePath: "/apps/consiliaciones",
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
