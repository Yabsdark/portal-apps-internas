import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 80 * 1024 * 1024;
const MAX_FILES = 40;
const EXTENSIONES = new Set([".pdf", ".xlsx", ".xlsm", ".xls", ".docx", ".doc", ".xml", ".png", ".jpg", ".jpeg", ".webp"]);

export function limitesSubida() {
  return { maxBytes: MAX_BYTES, maxFiles: MAX_FILES };
}

export async function capacidades(env) {
  const texto = await correr(env, ["capacidades"]);
  return JSON.parse(texto);
}

export async function procesar(env, { comando, args, preparar }) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "unificador-"));
  try {
    const extra = await preparar(dir);
    const info = JSON.parse(await correr(env, [comando, ...args, ...extra]));
    const buffer = await fs.readFile(info.archivo);
    return {
      buffer,
      nombre: info.nombre || "resultado",
      mime: info.mime || "application/octet-stream",
    };
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

export function rutaRelativa(valor) {
  const partes = String(valor || "")
    .replaceAll("\\", "/")
    .split("/")
    .filter((parte) => parte && parte !== "." && parte !== "..");
  if (!partes.length) throw new HttpError(400, "Ruta de archivo inválida");
  return partes.join("/");
}

export function nombreSeguro(original, usados, extensiones = EXTENSIONES) {
  const base = path.basename(String(original || "archivo"));
  const ext = path.extname(base).toLowerCase();
  if (!extensiones.has(ext)) throw new HttpError(400, `Tipo no aceptado: ${base}`);
  const stem = base.slice(0, -ext.length).replace(/[^\w.\- ]/gu, "_").trim() || "archivo";
  let candidato = `${stem}${ext}`;
  let indice = 2;
  while (usados.has(candidato.toLowerCase())) {
    candidato = `${stem}-${indice}${ext}`;
    indice += 1;
  }
  usados.add(candidato.toLowerCase());
  return candidato;
}

export async function guardarSubida(archivo, destino) {
  if (archivo.size > MAX_BYTES) throw new HttpError(400, "Un archivo supera 80 MB");
  await fs.mkdir(path.dirname(destino), { recursive: true });
  await fs.rename(archivo.path, destino).catch(async () => {
    await fs.copyFile(archivo.path, destino);
    await fs.rm(archivo.path, { force: true });
  });
}

function correr(env, args) {
  const raiz = env.unificadorRoot;
  const python = env.pythonUnificador;
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_UNIFICADOR o UNIFICADOR_ROOT"));
  }
  const script = path.join(raiz, "Src", "servicio_portal.py");
  return new Promise((resolve, reject) => {
    const child = spawn(python, [script, ...args], {
      cwd: raiz,
      env: { ...process.env, PYTHONPATH: raiz },
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 10 * 60 * 1000);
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
        const mensaje = stderr.trim().split("\n").filter(Boolean).at(-1) || "No se pudo procesar";
        reject(new HttpError(400, mensaje));
        return;
      }
      const linea = stdout.trim().split("\n").filter(Boolean).at(-1) || "";
      resolve(linea);
    });
  });
}
