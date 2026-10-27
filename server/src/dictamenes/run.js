import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 40 * 1024 * 1024;
const TTL_MS = 2 * 60 * 60 * 1000;
const MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const TRABAJO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function limitesSubida() {
  return { maxBytes: MAX_BYTES };
}

function raizTrabajos() {
  return path.join(os.tmpdir(), "dictamenes-portal");
}

export async function listarHojas(env, archivo) {
  validarExcel(archivo);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dictamenes-hojas-"));
  try {
    const entrada = path.join(dir, "entrada.xlsx");
    await fs.copyFile(archivo.path, entrada);
    const info = JSON.parse(await correr(env, ["hojas", "--entrada", entrada]));
    return info.hojas || [];
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

export async function procesar(env, archivo, opciones) {
  validarExcel(archivo);
  const campos = normalizar(opciones);
  await barrer();
  const id = crypto.randomUUID();
  const dir = path.join(raizTrabajos(), id);
  await fs.mkdir(dir, { recursive: true });
  try {
    const entrada = path.join(dir, "entrada.xlsx");
    const salida = path.join(dir, "salida.xlsx");
    await fs.copyFile(archivo.path, entrada);
    const info = JSON.parse(await correr(env, [
      "procesar",
      "--entrada", entrada,
      "--salida", salida,
      "--hoja", campos.hoja,
      "--hoja-salida", campos.hojaSalida,
      "--columna-concepto", campos.columnaConcepto,
      "--columna-numero", campos.columnaNumero,
      "--columna-salida", campos.columnaSalida,
      "--fila-inicio", String(campos.filaInicio),
      "--fila-fin", String(campos.filaFin),
    ]));
    const nombre = nombreDescarga(archivo.originalname);
    if (info.necesitaClasificacion) {
      await fs.writeFile(path.join(dir, "meta.json"), JSON.stringify({
        creado: Date.now(),
        nombre,
        hojaSalida: info.hojaSalida,
        columnaConcepto: info.columnaConcepto,
        columnaSalida: info.columnaSalida,
        noMatch: info.noMatch || [],
        categorias: info.categorias || [],
      }));
      return {
        tipo: "clasificar",
        trabajo: id,
        noMatch: info.noMatch || [],
        categorias: info.categorias || [],
      };
    }
    const buffer = await fs.readFile(salida);
    await fs.rm(dir, { recursive: true, force: true });
    return { tipo: "archivo", buffer, nombre, mime: info.mime || MIME, aviso: info.aviso || "" };
  } catch (error) {
    await fs.rm(dir, { recursive: true, force: true });
    throw error;
  }
}

export async function clasificar(env, trabajo, clasificados) {
  const meta = await leerTrabajo(trabajo);
  const lista = validarClasificacion(meta, clasificados);
  const dir = path.join(raizTrabajos(), trabajo);
  const salida = path.join(dir, "salida.xlsx");
  const marcas = path.join(dir, "clasificados.json");
  await fs.writeFile(marcas, JSON.stringify(lista));
  await correr(env, [
    "clasificar",
    "--entrada", salida,
    "--hoja-salida", meta.hojaSalida,
    "--columna-concepto", meta.columnaConcepto,
    "--columna-salida", meta.columnaSalida,
    "--clasificados", marcas,
  ]);
  const buffer = await fs.readFile(salida);
  await fs.rm(dir, { recursive: true, force: true });
  return { buffer, nombre: meta.nombre, mime: MIME };
}

function validarExcel(archivo) {
  if (!archivo) throw new HttpError(400, "Sube un Excel");
  if (archivo.size > MAX_BYTES) throw new HttpError(400, "El Excel supera 40 MB");
  const nombre = path.basename(String(archivo.originalname || ""));
  if (!/\.xls[xm]$/i.test(nombre)) throw new HttpError(400, "Solo se aceptan archivos xlsx o xlsm");
}

function normalizar(opciones) {
  const hoja = texto(opciones.hoja, "Indica la hoja de entrada");
  const hojaSalida = texto(opciones.hojaSalida, "Indica la hoja de salida");
  const columnaConcepto = columna(opciones.columnaConcepto, "de concepto");
  const columnaNumero = columna(opciones.columnaNumero, "de importe");
  const columnaSalida = columna(opciones.columnaSalida, "de salida");
  const filaInicio = entero(opciones.filaInicio, "Fila inicial inválida");
  const filaFin = entero(opciones.filaFin, "Fila final inválida");
  if (filaInicio < 1 || filaFin < filaInicio || filaFin - filaInicio > 20000) {
    throw new HttpError(400, "El rango de filas no es válido");
  }
  return { hoja, hojaSalida, columnaConcepto, columnaNumero, columnaSalida, filaInicio, filaFin };
}

function texto(valor, mensaje) {
  const limpio = String(valor || "").trim();
  if (!limpio || limpio.length > 80) throw new HttpError(400, mensaje);
  return limpio;
}

function columna(valor, nombre) {
  const letra = String(valor || "").trim().toUpperCase();
  if (!/^[A-Z]{1,3}$/.test(letra)) throw new HttpError(400, `Columna ${nombre} inválida`);
  return letra;
}

function entero(valor, mensaje) {
  const numero = Number(valor);
  if (!Number.isInteger(numero)) throw new HttpError(400, mensaje);
  return numero;
}

function nombreDescarga(original) {
  const base = path.basename(String(original || "anexo.xlsx"));
  const ext = path.extname(base);
  const stem = base.slice(0, ext ? -ext.length : undefined).replace(/[^\w.\- ]/gu, "_").trim().slice(0, 60) || "anexo";
  return `${stem}-anexo3.xlsx`;
}

function validarClasificacion(meta, clasificados) {
  if (!Array.isArray(clasificados) || !clasificados.length) {
    throw new HttpError(400, "No hay conceptos para clasificar");
  }
  const guardados = new Map((meta.noMatch || []).map((item) => [item.texto, item.total]));
  const permitidas = new Set(meta.categorias || []);
  const vistos = new Set();
  const lista = [];
  for (const item of clasificados) {
    const concepto = String(item?.concepto || "").trim();
    const categoria = String(item?.categoria || "").trim();
    if (!guardados.has(concepto)) throw new HttpError(400, "Hay un concepto que no estaba pendiente");
    if (!permitidas.has(categoria)) throw new HttpError(400, "Elige una categoría OTROS válida");
    if (vistos.has(concepto)) throw new HttpError(400, "Concepto repetido");
    vistos.add(concepto);
    lista.push({ concepto, total: guardados.get(concepto), categoria });
  }
  if (vistos.size !== guardados.size) throw new HttpError(400, "Faltan conceptos por clasificar");
  return lista;
}

async function leerTrabajo(trabajo) {
  if (!TRABAJO.test(String(trabajo || ""))) throw new HttpError(400, "El trabajo no es válido");
  await barrer();
  const metaPath = path.join(raizTrabajos(), trabajo, "meta.json");
  try {
    return JSON.parse(await fs.readFile(metaPath, "utf8"));
  } catch {
    throw new HttpError(404, "El trabajo ya no está disponible. Vuelve a procesar el Excel.");
  }
}

async function barrer() {
  const raiz = raizTrabajos();
  await fs.mkdir(raiz, { recursive: true });
  const entradas = await fs.readdir(raiz, { withFileTypes: true });
  const ahora = Date.now();
  await Promise.all(entradas.map(async (entrada) => {
    if (!entrada.isDirectory() || !TRABAJO.test(entrada.name)) return;
    const dir = path.join(raiz, entrada.name);
    const stat = await fs.stat(dir).catch(() => null);
    if (stat && ahora - stat.mtimeMs > TTL_MS) {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }));
}

function correr(env, args) {
  const raiz = env.dictamenesRoot;
  const python = env.pythonDictamenes;
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_DICTAMENES o DICTAMENES_ROOT"));
  }
  const script = path.join(raiz, "src", "servicio_portal.py");
  return new Promise((resolve, reject) => {
    const child = spawn(python, [script, ...args], {
      cwd: raiz,
      env: { ...process.env, PYTHONPATH: path.join(raiz, "src") },
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 3 * 60 * 1000);
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(new HttpError(500, `No se pudo iniciar Python: ${error.message}`));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        const mensaje = stderr.trim().split("\n").filter(Boolean).at(-1) || "No se pudo procesar el Excel";
        reject(new HttpError(400, mensaje));
        return;
      }
      const linea = stdout.trim().split("\n").filter(Boolean).at(-1) || "";
      resolve(linea);
    });
  });
}
