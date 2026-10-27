import os from "node:os";
import fs from "node:fs/promises";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { limitesSubida, opcionNomina, procesarNomina, umaNomina } from "../nomina/run.js";

const { maxBytes, maxFiles } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: maxFiles },
});

async function requireNomina(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "recalculo-nomina" } });
    if (!app || !app.isActive) throw new HttpError(404, "Recálculo de nómina no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a Recálculo de nómina");
    next();
  } catch (error) {
    next(error);
  }
}

function recibir(req, res, next) {
  upload.array("pdfs", maxFiles)(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      next(new HttpError(400, "Un PDF supera 25 MB"));
      return;
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_COUNT") {
      next(new HttpError(400, `Máximo ${maxFiles} PDF`));
      return;
    }
    next(error.status ? error : new HttpError(400, error.message || "No se pudieron recibir los PDF"));
  });
}

export const nominaRouter = Router();
nominaRouter.use(requireAuth, requireNomina);

nominaRouter.post("/procesar", recibir, asyncHandler(async (req, res) => {
  try {
    const buffer = await procesarNomina(req.app.locals.env, {
      archivos: req.files || [],
      opcion: opcionNomina(req.body?.opcion || 4),
      uma: umaNomina(req.body?.uma),
    });
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", "attachment; filename=\"nomina.zip\"");
    res.send(buffer);
  } finally {
    await Promise.all((req.files || []).map((archivo) => fs.rm(archivo.path, { force: true }).catch(() => {})));
  }
}));
