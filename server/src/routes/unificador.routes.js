import os from "node:os";
import path from "node:path";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { writeAudit } from "../services/audit.service.js";
import {
  capacidades,
  guardarSubida,
  limitesSubida,
  nombreSeguro,
  procesar,
  rutaRelativa,
} from "../unificador/run.js";
import {
  codigoMaquina,
  diasLicencia,
  emitirLicencia,
  listarSolicitudes,
  nombrePaquete,
  paqueteDisponible,
  publico,
  rutaPaquete,
  sistemaDe,
  solicitudesDe,
} from "../unificador/licencias.js";

const { maxBytes, maxFiles } = limitesSubida();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxBytes, files: maxFiles + 1 },
});

async function requireUnificador(req, res, next) {
  try {
    if (req.user?.role === "admin" && req.path.startsWith("/admin")) {
      next();
      return;
    }
    const app = await prisma.app.findUnique({ where: { slug: "unificador" } });
    if (!app || !app.isActive) throw new HttpError(404, "Unificador no está disponible");
    const permission = await prisma.permission.findUnique({
      where: { userId_appId: { userId: req.user.id, appId: app.id } },
    });
    if (!permission) throw new HttpError(403, "Sin acceso al Unificador");
    next();
  } catch (error) {
    next(error);
  }
}

function recibir(campos) {
  return (req, res, next) => {
    upload.fields(campos)(req, res, (error) => {
      if (!error) return next();
      if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
        next(new HttpError(400, "Un archivo supera 80 MB"));
        return;
      }
      if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_COUNT") {
        next(new HttpError(400, `Máximo ${maxFiles} archivos`));
        return;
      }
      next(error.status ? error : new HttpError(400, error.message || "No se pudieron recibir los archivos"));
    });
  };
}

function enviar(res, resultado) {
  const nombre = String(resultado.nombre || "resultado").replace(/["\r\n]/g, "");
  res.setHeader("Content-Type", resultado.mime);
  res.setHeader("Content-Disposition", `attachment; filename="${nombre}"`);
  res.send(resultado.buffer);
}

async function limpiar(req) {
  const grupos = Object.values(req.files || {});
  const archivos = grupos.flat();
  await Promise.all(archivos.map((archivo) => import("node:fs/promises").then((fs) => fs.rm(archivo.path, { force: true }).catch(() => {}))));
}

export const unificadorRouter = Router();
unificadorRouter.use(requireAuth, requireUnificador);

unificadorRouter.get("/capacidades", asyncHandler(async (req, res) => {
  res.json(await capacidades(req.app.locals.env));
}));

unificadorRouter.post("/unir", recibir([{ name: "archivos", maxCount: maxFiles }]), asyncHandler(async (req, res) => {
  try {
    const archivos = req.files?.archivos || [];
    if (!archivos.length) throw new HttpError(400, "Sube al menos un archivo");
    let orden = [];
    try {
      orden = JSON.parse(req.body?.orden || "[]");
    } catch {
      throw new HttpError(400, "El orden de los archivos no es válido");
    }
    if (!Array.isArray(orden) || !orden.length) throw new HttpError(400, "Indica el orden de los archivos");
    const hoja = String(req.body?.hoja || "portada").trim() || "portada";
    const resultado = await procesar(req.app.locals.env, {
      comando: "unir",
      args: [],
      preparar: async (dir) => {
        const usados = new Set();
        const guardados = [];
        for (const archivo of archivos) {
          const nombre = nombreSeguro(archivo.originalname, usados);
          const destino = path.join(dir, nombre);
          await guardarSubida(archivo, destino);
          guardados.push(destino);
        }
        const grupos = new Map();
        for (const item of orden) {
          const indice = Number(item?.indice);
          if (!Number.isInteger(indice) || indice < 0 || indice >= guardados.length) {
            throw new HttpError(400, "Hay un archivo fuera de la lista");
          }
          const grupo = String(item?.grupo || "1");
          const lista = grupos.get(grupo) || [];
          lista.push({
            ruta: guardados[indice],
            tipo: item?.tipo || undefined,
            hojas: item?.hojas ? [String(item.hojas)] : [],
            paginas: String(item?.paginas || ""),
          });
          grupos.set(grupo, lista);
        }
        const manifiesto = {
          hoja,
          grupos: [...grupos.entries()].map(([nombre, items]) => ({ nombre, items })),
        };
        const manifiestoPath = path.join(dir, "manifiesto.json");
        await import("node:fs/promises").then((fs) => fs.writeFile(manifiestoPath, JSON.stringify(manifiesto)));
        return ["--manifiesto", manifiestoPath, "--salida", path.join(dir, "salida.bin")];
      },
    });
    enviar(res, resultado);
  } finally {
    await limpiar(req);
  }
}));

unificadorRouter.post("/carpeta", recibir([{ name: "archivos", maxCount: maxFiles }]), asyncHandler(async (req, res) => {
  try {
    const archivos = req.files?.archivos || [];
    if (!archivos.length) throw new HttpError(400, "Sube una carpeta con PDF");
    let rutas = [];
    try {
      rutas = JSON.parse(req.body?.rutas || "[]");
    } catch {
      throw new HttpError(400, "Las rutas de la carpeta no son válidas");
    }
    if (!Array.isArray(rutas) || rutas.length !== archivos.length) {
      throw new HttpError(400, "Faltan las rutas relativas de la carpeta");
    }
    const resultado = await procesar(req.app.locals.env, {
      comando: "carpeta",
      args: [],
      preparar: async (dir) => {
        const entrada = path.join(dir, "entrada");
        const usados = new Map();
        for (let i = 0; i < archivos.length; i += 1) {
          const relativo = rutaRelativa(rutas[i] || archivos[i].originalname);
          if (!relativo.toLowerCase().endsWith(".pdf")) throw new HttpError(400, "La carpeta solo acepta PDF");
          const destino = path.resolve(entrada, relativo);
          const raiz = path.resolve(entrada);
          if (destino !== raiz && !destino.startsWith(`${raiz}${path.sep}`)) {
            throw new HttpError(400, "Ruta de archivo inválida");
          }
          const carpeta = path.dirname(destino);
          const usadosCarpeta = usados.get(carpeta) || new Set();
          const nombre = nombreSeguro(path.basename(relativo), usadosCarpeta);
          usados.set(carpeta, usadosCarpeta);
          await guardarSubida(archivos[i], path.join(carpeta, nombre));
        }
        return ["--entrada", entrada, "--salida", path.join(dir, "salida.pdf")];
      },
    });
    enviar(res, resultado);
  } finally {
    await limpiar(req);
  }
}));

unificadorRouter.post("/anexos", recibir([{ name: "archivos", maxCount: maxFiles }]), asyncHandler(async (req, res) => {
  try {
    const archivos = req.files?.archivos || [];
    if (!archivos.length) throw new HttpError(400, "Sube los PDF y los Excel");
    const hoja = String(req.body?.hoja || "portada").trim() || "portada";
    const modo = ["suffix", "same", "contains"].includes(req.body?.modo) ? req.body.modo : "suffix";
    const sufijos = String(req.body?.sufijos || "_CONC,_CONC_DOL");
    const excelPrimero = req.body?.excelPrimero === "1" || req.body?.excelPrimero === "true" ? "1" : "0";
    const resultado = await procesar(req.app.locals.env, {
      comando: "anexos",
      args: [],
      preparar: async (dir) => {
        const entrada = path.join(dir, "entrada");
        const usados = new Set();
        for (const archivo of archivos) {
          const nombre = nombreSeguro(archivo.originalname, usados, new Set([".pdf", ".xlsx", ".xlsm", ".xls"]));
          await guardarSubida(archivo, path.join(entrada, nombre));
        }
        return [
          "--entrada", entrada,
          "--salida", path.join(dir, "salida.bin"),
          "--hoja", hoja,
          "--modo", modo,
          "--sufijos", sufijos,
          "--excel-primero", excelPrimero,
        ];
      },
    });
    enviar(res, resultado);
  } finally {
    await limpiar(req);
  }
}));

unificadorRouter.post("/herramienta", recibir([
  { name: "archivo", maxCount: 1 },
  { name: "imagen", maxCount: 1 },
]), asyncHandler(async (req, res) => {
  try {
    const archivo = req.files?.archivo?.[0];
    if (!archivo) throw new HttpError(400, "Sube un PDF");
    const accion = String(req.body?.accion || "");
    let params = {};
    try {
      params = JSON.parse(req.body?.params || "{}");
    } catch {
      throw new HttpError(400, "Los parámetros no son válidos");
    }
    const resultado = await procesar(req.app.locals.env, {
      comando: "herramienta",
      args: [],
      preparar: async (dir) => {
        const entrada = path.join(dir, nombreSeguro(archivo.originalname, new Set(), new Set([".pdf"])));
        await guardarSubida(archivo, entrada);
        const paramsPath = path.join(dir, "params.json");
        await import("node:fs/promises").then((fs) => fs.writeFile(paramsPath, JSON.stringify(params)));
        const extra = ["--accion", accion, "--entrada", entrada, "--salida", path.join(dir, "salida.bin"), "--params", paramsPath];
        const imagen = req.files?.imagen?.[0];
        if (imagen) {
          const destino = path.join(dir, nombreSeguro(imagen.originalname, new Set(), new Set([".png", ".jpg", ".jpeg", ".webp"])));
          await guardarSubida(imagen, destino);
          extra.push("--imagen", destino);
        }
        return extra;
      },
    });
    enviar(res, resultado);
  } finally {
    await limpiar(req);
  }
}));

unificadorRouter.get("/descarga", asyncHandler(async (req, res) => {
  const sistema = sistemaDe(req.query.sistema || "windows");
  if (!paqueteDisponible(sistema)) {
    const cual = sistema === "linux" ? "Linux (Ubuntu y Zorin)" : "Windows 11";
    throw new HttpError(404, `El programa para ${cual} todavía no está publicado en el servidor`);
  }
  res.download(rutaPaquete(sistema), nombrePaquete(sistema));
}));

unificadorRouter.get("/mi-licencia", asyncHandler(async (req, res) => {
  const filas = await solicitudesDe(req.user.id);
  res.json({
    descarga: paqueteDisponible("windows"),
    windows: paqueteDisponible("windows"),
    linux: paqueteDisponible("linux"),
    solicitudes: filas.map(publico),
  });
}));

unificadorRouter.post("/solicitar", asyncHandler(async (req, res) => {
  const machineCode = codigoMaquina(req.body?.codigo);
  const vigente = await prisma.licenciaUnificador.findFirst({
    where: { machineCode, status: "activa" },
    orderBy: { issuedAt: "desc" },
  });
  if (vigente) {
    const fila = await prisma.licenciaUnificador.update({
      where: { id: vigente.id },
      data: { userId: req.user.id },
    });
    res.json({ solicitud: publico(fila) });
    return;
  }
  const fila = await prisma.licenciaUnificador.create({
    data: {
      userId: req.user.id,
      machineCode,
      licensee: req.user.displayName,
      status: "pendiente",
    },
  });
  res.status(201).json({ solicitud: publico(fila) });
}));

unificadorRouter.get("/admin/solicitudes", requireRole("admin"), asyncHandler(async (req, res) => {
  const filas = await listarSolicitudes();
  res.json({ solicitudes: filas.map(publico) });
}));

unificadorRouter.post("/admin/activar", requireRole("admin"), asyncHandler(async (req, res) => {
  const machineCode = codigoMaquina(req.body?.codigo);
  const days = diasLicencia(req.body?.dias);
  const licensee = String(req.body?.nombre || "").trim();
  if (!licensee) throw new HttpError(400, "Escribe el nombre de quien recibe la licencia");
  const token = await emitirLicencia(req.app.locals.env, { licensee, days, machine: machineCode });
  const existente = req.body?.id
    ? await prisma.licenciaUnificador.findUnique({ where: { id: String(req.body.id) } })
    : await prisma.licenciaUnificador.findFirst({
      where: { machineCode, status: "pendiente" },
      orderBy: { createdAt: "desc" },
    });
  const data = {
    machineCode,
    licensee,
    days,
    token,
    status: "activa",
    issuedAt: new Date(),
  };
  const fila = existente
    ? await prisma.licenciaUnificador.update({
      where: { id: existente.id },
      data,
      include: { user: { select: { id: true, username: true, displayName: true } } },
    })
    : await prisma.licenciaUnificador.create({
      data,
      include: { user: { select: { id: true, username: true, displayName: true } } },
    });
  await writeAudit(
    req.user.id,
    "unificador.licencia.activar",
    "LicenciaUnificador",
    fila.id,
    `${licensee} · ${machineCode} · ${days} días`,
  );
  res.json({ solicitud: publico(fila) });
}));

unificadorRouter.post("/admin/revocar", requireRole("admin"), asyncHandler(async (req, res) => {
  const id = String(req.body?.id || "");
  if (!id) throw new HttpError(400, "Falta la solicitud");
  const existente = await prisma.licenciaUnificador.findUnique({ where: { id } });
  if (!existente) throw new HttpError(404, "Esa solicitud no existe");
  const fila = await prisma.licenciaUnificador.update({
    where: { id },
    data: { status: "revocada" },
    include: { user: { select: { id: true, username: true, displayName: true } } },
  });
  await writeAudit(req.user.id, "unificador.licencia.revocar", "LicenciaUnificador", fila.id, fila.machineCode);
  res.json({ solicitud: publico(fila) });
}));
