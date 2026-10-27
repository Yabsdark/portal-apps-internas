import { PrismaClient } from "../../generated/tablero-client/index.js";

export const tableroDb = new PrismaClient();

export async function enableTableroWal() {
  await tableroDb.$queryRawUnsafe("PRAGMA journal_mode=WAL;");
}
