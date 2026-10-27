import os from "node:os";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { limitesSubida, vaciar } from "../vaciado/run.js";

const { maxBytes, maxFiles } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: maxFiles },
});

async function requireVaciado(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "vaciado-gastos" } });
    if (!app || !app.isActive) throw new HttpError(404, "Vaciado de gastos no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a Vaciado de gastos");
    next();
  } catch (error) {
    next(error);
  }
}

function recibir(req, res, next) {
  upload.array("xmls", maxFiles)(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      next(new HttpError(400, "Un XML supera 25 MB"));
      return;
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_COUNT") {
      next(new HttpError(400, `Máximo ${maxFiles} XML`));
      return;
    }
    next(error.status ? error : new HttpError(400, error.message || "No se pudieron recibir los XML"));
  });
}

export const vaciadoRouter = Router();
vaciadoRouter.use(requireAuth, requireVaciado);

vaciadoRouter.post("/vaciar", recibir, asyncHandler(async (req, res) => {
  try {
    const buffer = await vaciar(req.app.locals.env, req.files || []);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=\"vaciado_cfdi.xlsx\"");
    res.send(buffer);
  } finally {
    await Promise.all((req.files || []).map((archivo) => import("node:fs/promises").then((fs) => fs.rm(archivo.path, { force: true }).catch(() => {}))));
  }
}));
