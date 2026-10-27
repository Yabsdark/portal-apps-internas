import { prisma } from "../config/db.js";

const descripcion = "Suma los gastos del Anexo 3 por concepto del SAT y clasifica los que no coinciden.";

export async function ensureAppDictamenes() {
  const app = await prisma.app.upsert({
    where: { slug: "dictamenes-anexo-3" },
    update: {
      name: "Dictámenes Anexo 3",
      description: descripcion,
      launchType: "internal",
      routePath: "/apps/dictamenes-anexo-3",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "Dictámenes Anexo 3",
      slug: "dictamenes-anexo-3",
      description: descripcion,
      icon: "file",
      launchType: "internal",
      routePath: "/apps/dictamenes-anexo-3",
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
