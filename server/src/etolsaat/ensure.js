import { prisma } from "../config/db.js";

const descripcion = "Sube el Excel de eTool SAT y descarga el papel de trabajo 90-1.";

export async function ensureAppEtolsaat() {
  const app = await prisma.app.upsert({
    where: { slug: "90-etolsaat" },
    update: {
      name: "90-1 eTool SAT",
      description: descripcion,
      launchType: "internal",
      routePath: "/apps/90-etolsaat",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "90-1 eTool SAT",
      slug: "90-etolsaat",
      description: descripcion,
      icon: "file",
      launchType: "internal",
      routePath: "/apps/90-etolsaat",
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
