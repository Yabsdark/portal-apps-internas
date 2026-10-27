import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";
import { HttpError } from "../lib/http.js";

export async function login(username, password) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) throw new HttpError(401, "Usuario o contraseña incorrectos");

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw new HttpError(401, "Usuario o contraseña incorrectos");
  if (!user.isActive) throw new HttpError(403, "La cuenta está desactivada");

  return user;
}

export async function changePassword(user, currentPassword, newPassword) {
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) throw new HttpError(400, "La contraseña actual no coincide");

  const passwordHash = await bcrypt.hash(newPassword, 12);
  return prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, mustChangePassword: false },
  });
}
