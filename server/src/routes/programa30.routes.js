import os from "node:os";
import fs from "node:fs/promises";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { cruzarPrograma30, limitesSubida } from "../programa30/run.js";

const { maxBytes } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: 3 },
});

async function requirePrograma30(req, res, next) {
  try {
    const app = await prisma.app.findUnique({ where: { slug: "30" } });
    if (!app || !app.isActive) throw new HttpError(404, "30 no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso a 30");
    next();
  } catch (error) {
    next(error);
  }
}

function recibir(req, res, next) {
  upload.fields([
    { name: "sumarias", maxCount: 1 },
    { name: "septiembre", maxCount: 1 },
    { name: "empresa", maxCount: 1 },
  ])(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      next(new HttpError(400, "Un Excel supera 40 MB"));
      return;
    }
    next(error.status ? error : new HttpError(400, error.message || "No se pudieron recibir los Excel"));
  });
}

function archivo(req, campo) {
  return req.files?.[campo]?.[0];
}

export const programa30Router = Router();
programa30Router.use(requireAuth, requirePrograma30);

programa30Router.post("/cruzar", recibir, asyncHandler(async (req, res) => {
  const subidos = [archivo(req, "sumarias"), archivo(req, "septiembre"), archivo(req, "empresa")].filter(Boolean);
  try {
    const buffer = await cruzarPrograma30(req.app.locals.env, {
      sumarias: archivo(req, "sumarias"),
      septiembre: archivo(req, "septiembre"),
      empresa: archivo(req, "empresa"),
    });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=\"30_Came_cruce.xlsx\"");
    res.send(buffer);
  } finally {
    await Promise.all(subidos.map((item) => fs.rm(item.path, { force: true }).catch(() => {})));
  }
}));
