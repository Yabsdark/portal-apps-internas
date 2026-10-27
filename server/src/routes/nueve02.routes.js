import os from "node:os";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { generarExcel, limitesSubida, listarEstados, tasaDesdeFormulario } from "../nueve02/run.js";

const { maxBytes, maxFiles } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: maxFiles },
  fileFilter(req, file, cb) {
    if (!String(file.originalname || "").toLowerCase().endsWith(".pdf")) {
      cb(new HttpError(400, "Solo se aceptan PDF"));
      return;
    }
    cb(null, true);
  },
});

async function require902(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "902" } });
    if (!app || !app.isActive) throw new HttpError(404, "90-2 no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a 90-2");
    next();
  } catch (error) {
    next(error);
  }
}

function subirPdfs(req, res, next) {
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

export const nueve02Router = Router();
nueve02Router.use(requireAuth, require902);

nueve02Router.get("/estados", asyncHandler(async (req, res) => {
  const estados = await listarEstados(req.app.locals.env);
  res.json({ estados });
}));

nueve02Router.post("/procesar", subirPdfs, asyncHandler(async (req, res) => {
  try {
    const buffer = await generarExcel(req.app.locals.env, {
      estado: req.body?.estado,
      tasa: tasaDesdeFormulario(req.body?.tasa),
      archivos: req.files || [],
    });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=\"plantilla_90_2.xlsx\"");
    res.send(buffer);
  } finally {
    await Promise.all((req.files || []).map((file) => import("node:fs/promises").then((fs) => fs.rm(file.path, { force: true }).catch(() => {}))));
  }
}));
