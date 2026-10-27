import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 80;

export function limitesSubida() {
  return { maxBytes: MAX_BYTES, maxFiles: MAX_FILES };
}

export async function vaciar(env, archivos) {
  if (!archivos?.length) throw new HttpError(400, "Sube al menos un XML");
  if (archivos.length > MAX_FILES) throw new HttpError(400, `Máximo ${MAX_FILES} XML`);

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vaciado-"));
  try {
    const usados = new Set();
    for (const archivo of archivos) {
      if (archivo.size > MAX_BYTES) throw new HttpError(400, "Un XML supera 25 MB");
      const destino = path.join(dir, nombreXml(archivo.originalname, usados));
      await fs.rename(archivo.path, destino);
    }
    await correr(env, [dir, "--salida", "vaciado"]);
    const salida = path.join(dir, "vaciado_cfdi.xlsx");
    try {
      return await fs.readFile(salida);
    } catch {
      throw new HttpError(400, "No se encontraron XML de CFDI para vaciar");
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function nombreXml(original, usados) {
  const base = path.basename(original || "cfdi.xml");
  if (!base.toLowerCase().endsWith(".xml")) throw new HttpError(400, "Solo se aceptan XML");
  let candidato = base.replace(/[^\w.\- ]/gu, "_").trim() || "cfdi.xml";
  let indice = 2;
  while (usados.has(candidato.toLowerCase())) {
    candidato = `cfdi-${indice}.xml`;
    indice += 1;
  }
  usados.add(candidato.toLowerCase());
  return candidato;
}

function correr(env, args) {
  const raiz = env.vaciadoRoot;
  const python = env.pythonVaciado;
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_VACIADO o VACIADO_ROOT"));
  }
  const script = path.join(raiz, "app", "backend", "model", "extraer_xml.py");
  return new Promise((resolve, reject) => {
    const child = spawn(python, [script, ...args], { cwd: raiz });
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
        const mensaje = (stderr || stdout).trim().split("\n").filter(Boolean).at(-1) || "No se pudo vaciar los XML";
        reject(new HttpError(400, mensaje));
        return;
      }
      resolve();
    });
  });
}
