import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 40;
const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "procesar.py");

export function limitesSubida() {
  return { maxBytes: MAX_BYTES, maxFiles: MAX_FILES };
}

export function opcionNomina(valor) {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < 1 || numero > 4) {
    throw new HttpError(400, "Elige un modo del 1 al 4");
  }
  return numero;
}

export function umaNomina(valor) {
  const numero = Number(String(valor ?? "").replace(",", ".").trim());
  if (!Number.isFinite(numero) || numero <= 0) return 108.57;
  return numero;
}

export async function procesarNomina(env, { archivos, opcion, uma }) {
  if (!archivos?.length) throw new HttpError(400, "Sube al menos un PDF");
  if (archivos.length > MAX_FILES) throw new HttpError(400, `Máximo ${MAX_FILES} PDF`);

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "nomina-"));
  const entrada = path.join(dir, "pdfs");
  const salida = path.join(dir, "salida");
  const zipPath = path.join(dir, "nomina.zip");
  await fs.mkdir(entrada);
  await fs.mkdir(salida);
  try {
    const usados = new Set();
    for (const archivo of archivos) {
      if (archivo.size > MAX_BYTES) throw new HttpError(400, "Un PDF supera 25 MB");
      const destino = path.join(entrada, nombrePdf(archivo.originalname, usados));
      await fs.rename(archivo.path, destino);
    }
    await correr(env, [entrada, salida, String(opcion), String(uma), zipPath]);
    try {
      return await fs.readFile(zipPath);
    } catch {
      throw new HttpError(400, "No se generó el archivo de nómina");
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function pythonDe(env) {
  if (process.env.PYTHON_NOMINA) return process.env.PYTHON_NOMINA;
  const venv = path.join(env.nominaRoot, ".venv", "bin", "python");
  if (existsSync(venv)) return venv;
  return env.pythonNomina || "python3";
}

function nombrePdf(original, usados) {
  const base = path.basename(original || "nomina.pdf");
  if (!base.toLowerCase().endsWith(".pdf")) throw new HttpError(400, "Solo se aceptan PDF");
  let candidato = base.replace(/[^\w.\- ]/gu, "_").trim() || "nomina.pdf";
  let indice = 2;
  while (usados.has(candidato.toLowerCase())) {
    candidato = `nomina-${indice}.pdf`;
    indice += 1;
  }
  usados.add(candidato.toLowerCase());
  return candidato;
}

function correr(env, args) {
  const raiz = env.nominaRoot;
  const python = pythonDe(env);
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_NOMINA o NOMINA_ROOT"));
  }
  const src = path.join(raiz, "src");
  return new Promise((resolve, reject) => {
    const child = spawn(python, [script, ...args], {
      cwd: src,
      env: { ...process.env, PYTHONPATH: src },
    });
    let stderr = "";
    let stdout = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => reject(new HttpError(500, `No se pudo iniciar Python: ${error.message}`)));
    child.on("close", (code) => {
      if (code !== 0) {
        const mensaje = (stderr || stdout).trim().split("\n").filter(Boolean).at(-1) || "No se pudo recalcular la nómina";
        reject(new HttpError(400, mensaje));
        return;
      }
      resolve();
    });
  });
}
