import { prisma } from "../config/db.js";

const descripcion = "Sube XML de CFDI y descarga el Excel con el vaciado de gastos.";

export async function ensureAppVaciado() {
  const app = await prisma.app.upsert({
    where: { slug: "vaciado-gastos" },
    update: {
      name: "Vaciado de gastos",
      description: descripcion,
      launchType: "internal",
      routePath: "/apps/vaciado-gastos",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "Vaciado de gastos",
      slug: "vaciado-gastos",
      description: descripcion,
      icon: "file",
      launchType: "internal",
      routePath: "/apps/vaciado-gastos",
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
