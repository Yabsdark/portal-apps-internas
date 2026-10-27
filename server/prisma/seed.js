import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/db.js";

const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 8) {
  console.error("ADMIN_PASSWORD debe tener al menos 8 caracteres");
  process.exit(1);
}

const existing = await prisma.user.findUnique({ where: { username: "admin" } });
if (existing) {
  console.log("El usuario admin ya existe");
} else {
  await prisma.user.create({
    data: {
      username: "admin",
      displayName: "Administrador",
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
      mustChangePassword: false,
    },
  });
  console.log("Usuario admin creado");
}

await prisma.$disconnect();
