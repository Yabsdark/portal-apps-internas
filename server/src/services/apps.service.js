import { prisma } from "../config/db.js";
import { HttpError } from "../lib/http.js";
import { writeAudit } from "./audit.service.js";

function shapeApp(input, current = {}) {
  const launchType = input.launchType ?? current.launchType;
  const slug = input.slug ?? current.slug;
  const externalUrl = input.externalUrl === "" ? null : (input.externalUrl ?? current.externalUrl ?? null);

  if (launchType === "external" && !externalUrl) {
    throw new HttpError(400, "La URL es obligatoria para un programa externo");
  }

  return {
    name: input.name ?? current.name,
    slug,
    description: input.description ?? current.description ?? "",
    icon: input.icon ?? current.icon ?? "",
    launchType,
    isActive: input.isActive ?? current.isActive ?? true,
    externalUrl: launchType === "external" ? externalUrl : null,
    routePath: launchType === "internal" ? `/apps/${slug}` : null,
  };
}

export function listApps() {
  return prisma.app.findMany({ orderBy: { name: "asc" } });
}

export function listMyApps(userId) {
  return prisma.app.findMany({
    where: {
      isActive: true,
      permissions: { some: { userId } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createApp(actor, input) {
  const app = await prisma.app.create({ data: shapeApp(input) });
  await writeAudit(actor.id, "app.create", "app", app.id, app.slug);
  return app;
}

export async function updateApp(actor, appId, input) {
  const current = await prisma.app.findUnique({ where: { id: appId } });
  if (!current) throw new HttpError(404, "Programa no encontrado");

  const app = await prisma.app.update({
    where: { id: appId },
    data: shapeApp(input, current),
  });
  await writeAudit(actor.id, "app.update", "app", app.id, app.slug);
  return app;
}

export async function deleteApp(actor, appId) {
  const app = await prisma.app.findUnique({ where: { id: appId } });
  if (!app) throw new HttpError(404, "Programa no encontrado");

  await prisma.app.delete({ where: { id: appId } });
  await writeAudit(actor.id, "app.delete", "app", appId, app.slug);
}
