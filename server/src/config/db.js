import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

export async function enableWal() {
  await prisma.$queryRawUnsafe("PRAGMA journal_mode=WAL;");
}
