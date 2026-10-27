import { prisma } from "../config/db.js";

export async function ensureApp902() {
  const app = await prisma.app.upsert({
    where: { slug: "902" },
    update: {
      name: "90-2",
      description: "Sube los PDF de un estado y descarga el Excel.",
      launchType: "internal",
      routePath: "/apps/902",
      externalUrl: null,
      isActive: true,
    },
    create: {
      name: "90-2",
      slug: "902",
      description: "Sube los PDF de un estado y descarga el Excel.",
      icon: "file",
      launchType: "internal",
      routePath: "/apps/902",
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
