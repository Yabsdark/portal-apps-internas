import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 30;

export function limitesSubida() {
  return { maxBytes: MAX_BYTES, maxFiles: MAX_FILES };
}

export async function listarEstados(env) {
  const texto = await correr(env, ["--listar"]);
  const estados = JSON.parse(texto.stdout);
  if (!Array.isArray(estados)) throw new HttpError(500, "La lista de estados no es válida");
  return estados;
}

export async function generarExcel(env, { estado, tasa, archivos }) {
  if (!estado || !String(estado).trim()) throw new HttpError(400, "Elige un estado");
  if (!archivos?.length) throw new HttpError(400, "Sube al menos un PDF");
  if (archivos.length > MAX_FILES) throw new HttpError(400, `Máximo ${MAX_FILES} PDF`);

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "902-"));
  try {
    const usados = new Set();
    for (const archivo of archivos) {
      const nombre = nombrePdf(archivo.originalname, usados);
      if (archivo.size > MAX_BYTES) throw new HttpError(400, "Un PDF supera 25 MB");
      await fs.rename(archivo.path, path.join(dir, nombre));
    }
    const salida = path.join(dir, "plantilla_90_2.xlsx");
    await correr(env, [
      "--estado", String(estado).trim(),
      "--carpeta", dir,
      "--salida", salida,
      "--tasa", String(tasa),
    ]);
    return await fs.readFile(salida);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

export function tasaDesdeFormulario(valor) {
  const numero = Number(String(valor ?? "").replace("%", "").trim());
  if (!Number.isFinite(numero) || numero <= 0) return 0.03;
  return numero > 1 ? numero / 100 : numero;
}

function nombrePdf(original, usados) {
  const base = path.basename(original || "archivo.pdf");
  if (!base.toLowerCase().endsWith(".pdf")) {
    throw new HttpError(400, "Solo se aceptan PDF");
  }
  let candidato = base.replace(/[^\w.\- ]/gu, "_").trim() || "archivo.pdf";
  if (!candidato.toLowerCase().endsWith(".pdf")) candidato += ".pdf";
  let indice = 2;
  while (usados.has(candidato.toLowerCase())) {
    candidato = `${path.parse(base).name}-${indice}.pdf`;
    indice += 1;
  }
  usados.add(candidato.toLowerCase());
  return candidato;
}

function correr(env, args) {
  const raiz = env.noventa902Root;
  const python = env.python902;
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_902 o NOVENTA_902_ROOT"));
  }
  const src = path.join(raiz, "src");
  return new Promise((resolve, reject) => {
    const child = spawn(python, ["-m", "servicio", ...args], {
      cwd: src,
      env: { ...process.env, PYTHONPATH: src },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      reject(new HttpError(500, `No se pudo iniciar Python: ${error.message}`));
    });
    child.on("close", (code) => {
      if (code !== 0) {
        const mensaje = stderr.trim().split("\n").filter(Boolean).at(-1) || "No se pudo generar el Excel";
        reject(new HttpError(400, mensaje));
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}
