import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { listBackups, loadBackup, readState, saveBackup, writeState } from "../tablero/state.js";

async function requireTablero(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "tablero" } });
    if (!app || !app.isActive) throw new HttpError(404, "Tablero no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a Tablero");
    next();
  } catch (error) {
    next(error);
  }
}

export const tableroRouter = Router();
tableroRouter.use(requireAuth, requireTablero);

tableroRouter.get("/estado", asyncHandler(async (req, res) => {
  const state = await readState();
  if (!state) return res.status(404).json({ empty: true });
  res.json(state);
}));

tableroRouter.put("/estado", asyncHandler(async (req, res) => {
  const result = await writeState(req.body, { baseRevision: req.body?.baseRevision ?? 0 });
  if (result.conflict) return res.status(409).json(result.current);
  if (!result.ok) return res.status(400).json(result);
  const state = await readState();
  res.json(state);
}));

tableroRouter.get("/respaldos", asyncHandler(async (req, res) => {
  res.json({ carpeta: "/home/ti/Documentos/Respaldos-Tablero", files: listBackups() });
}));

tableroRouter.post("/respaldos", asyncHandler(async (req, res) => {
  const result = saveBackup(req.body);
  if (!result.ok) return res.status(400).json(result);
  res.json(result);
}));

tableroRouter.get("/respaldos/:name", asyncHandler(async (req, res) => {
  const result = loadBackup(req.params.name);
  if (!result.ok) return res.status(400).json(result);
  res.json({ ok: true, name: req.params.name, data: result.data });
}));
