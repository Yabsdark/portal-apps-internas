import os from "node:os";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { conciliar, limitesSubida } from "../consiliaciones/run.js";

const { maxBytes, maxPdfs } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: maxPdfs + 2 },
});

async function requireConsiliaciones(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "consiliaciones" } });
    if (!app || !app.isActive) throw new HttpError(404, "Consiliaciones no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a Consiliaciones");
    next();
  } catch (error) {
    next(error);
  }
}

function recibir(req, res, next) {
  upload.fields([
    { name: "banco", maxCount: 1 },
    { name: "empresa", maxCount: 1 },
    { name: "pdfs", maxCount: maxPdfs },
  ])(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      next(new HttpError(400, "Un archivo supera 25 MB"));
      return;
    }
    next(error.status ? error : new HttpError(400, error.message || "No se pudieron recibir los archivos"));
  });
}

async function limpiar(req) {
  const grupos = Object.values(req.files || {});
  await Promise.all(grupos.flat().map((archivo) => import("node:fs/promises").then((fs) => fs.rm(archivo.path, { force: true }).catch(() => {}))));
}

export const consiliacionesRouter = Router();
consiliacionesRouter.use(requireAuth, requireConsiliaciones);

consiliacionesRouter.post("/conciliar", recibir, asyncHandler(async (req, res) => {
  try {
    const buffer = await conciliar(req.app.locals.env, {
      banco: req.files?.banco?.[0],
      empresa: req.files?.empresa?.[0],
      pdfs: req.files?.pdfs || [],
    });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=\"conciliacion.xlsx\"");
    res.send(buffer);
  } finally {
    await limpiar(req);
  }
}));
