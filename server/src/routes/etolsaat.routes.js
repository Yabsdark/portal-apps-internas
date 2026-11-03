import os from "node:os";
import fs from "node:fs/promises";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { hojaEtolsaat, limitesSubida, procesarEtolsaat } from "../etolsaat/run.js";

const { maxBytes } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: 1 },
});

async function requireEtolsaat(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "90-etolsaat" } });
    if (!app || !app.isActive) throw new HttpError(404, "90-1 eTool SAT no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a 90-1 eTool SAT");
    next();
  } catch (error) {
    next(error);
  }
}

function recibir(req, res, next) {
  upload.single("excel")(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      next(new HttpError(400, "El Excel supera 40 MB"));
      return;
    }
    next(error.status ? error : new HttpError(400, error.message || "No se pudo recibir el Excel"));
  });
}

export const etolsaatRouter = Router();
etolsaatRouter.use(requireAuth, requireEtolsaat);

etolsaatRouter.post("/procesar", recibir, asyncHandler(async (req, res) => {
  try {
    const hoja = hojaEtolsaat(req.body?.hoja);
    const resultado = await procesarEtolsaat(req.app.locals.env, req.file, hoja);
    const nombre = resultado.nombre.replace(/["\r\n]/g, "");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${nombre}"`);
    res.send(resultado.buffer);
  } finally {
    if (req.file?.path) await fs.rm(req.file.path, { force: true }).catch(() => {});
  }
}));
