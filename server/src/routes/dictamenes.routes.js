import os from "node:os";
import fs from "node:fs/promises";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { clasificar, limitesSubida, listarHojas, procesar } from "../dictamenes/run.js";

const { maxBytes } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: 1 },
});

async function requireDictamenes(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "dictamenes-anexo-3" } });
    if (!app || !app.isActive) throw new HttpError(404, "Dictámenes Anexo 3 no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a Dictámenes Anexo 3");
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

async function borrarSubida(req) {
  if (req.file?.path) await fs.rm(req.file.path, { force: true }).catch(() => {});
}

function enviar(res, resultado) {
  const nombre = String(resultado.nombre || "anexo3.xlsx").replace(/["\r\n]/g, "");
  if (resultado.aviso) res.setHeader("X-Dictamenes-Aviso", encodeURIComponent(resultado.aviso));
  res.setHeader("Content-Type", resultado.mime);
  res.setHeader("Content-Disposition", `attachment; filename="${nombre}"`);
  res.send(resultado.buffer);
}

export const dictamenesRouter = Router();
dictamenesRouter.use(requireAuth, requireDictamenes);

dictamenesRouter.post("/hojas", recibir, asyncHandler(async (req, res) => {
  try {
    const hojas = await listarHojas(req.app.locals.env, req.file);
    res.json({ hojas });
  } finally {
    await borrarSubida(req);
  }
}));

dictamenesRouter.post("/procesar", recibir, asyncHandler(async (req, res) => {
  try {
    const resultado = await procesar(req.app.locals.env, req.file, req.body || {});
    if (resultado.tipo === "clasificar") {
      res.json({
        necesitaClasificacion: true,
        trabajo: resultado.trabajo,
        noMatch: resultado.noMatch,
        categorias: resultado.categorias,
      });
      return;
    }
    enviar(res, resultado);
  } finally {
    await borrarSubida(req);
  }
}));

dictamenesRouter.post("/clasificar", asyncHandler(async (req, res) => {
  const cuerpo = req.body || {};
  const resultado = await clasificar(req.app.locals.env, cuerpo.trabajo, cuerpo.clasificados);
  enviar(res, resultado);
}));
