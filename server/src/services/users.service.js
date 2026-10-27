import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";
import { HttpError } from "../lib/http.js";
import { writeAudit } from "./audit.service.js";

async function assertKeepsAnAdmin(user, nextRole, nextActive) {
  const staysAdmin = (nextRole ?? user.role) === "admin" && (nextActive ?? user.isActive);
  if (user.role !== "admin" || staysAdmin) return;

  const admins = await prisma.user.count({
    where: { role: "admin", isActive: true, NOT: { id: user.id } },
  });
  if (admins < 1) {
    throw new HttpError(400, "Debe quedar al menos un administrador activo");
  }
}

export async function listUsers() {
  return prisma.user.findMany({ orderBy: { displayName: "asc" } });
}

export async function createUser(actor, input) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      username: input.username,
      displayName: input.displayName,
      passwordHash,
      role: input.role,
      mustChangePassword: true,
    },
  });
  await writeAudit(actor.id, "user.create", "user", user.id, user.username);
  return user;
}

export async function updateUser(actor, userId, input) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, "Usuario no encontrado");

  if (actor.id === user.id && input.isActive === false) {
    throw new HttpError(400, "No puedes desactivar tu propia cuenta");
  }
  if (actor.id === user.id && input.role && input.role !== "admin") {
    throw new HttpError(400, "No puedes quitarte el rol de administrador");
  }

  await assertKeepsAnAdmin(user, input.role, input.isActive);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      username: input.username,
      displayName: input.displayName,
      role: input.role,
      isActive: input.isActive,
    },
  });
  await writeAudit(actor.id, "user.update", "user", userId, updated.username);
  return updated;
}

export async function deleteUser(actor, userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, "Usuario no encontrado");
  if (actor.id === user.id) throw new HttpError(400, "No puedes eliminar tu propia cuenta");

  await assertKeepsAnAdmin(user, "user", false);
  await prisma.user.delete({ where: { id: userId } });
  await writeAudit(actor.id, "user.delete", "user", userId, user.username);
}

export async function resetPassword(actor, userId, password) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, "Usuario no encontrado");

  const passwordHash = await bcrypt.hash(password, 12);
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, mustChangePassword: true },
  });
  await writeAudit(actor.id, "user.reset_password", "user", userId, user.username);
  return updated;
}
