import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 40 * 1024 * 1024;

export function limitesSubida() {
  return { maxBytes: MAX_BYTES };
}

export async function cruzarPrograma30(env, archivos) {
  const entradas = [
    ["sumarias", "sumarias CAME"],
    ["septiembre", "balanza al 30 de septiembre"],
    ["empresa", "balanza final de la empresa"],
  ];
  for (const [clave, titulo] of entradas) {
    if (!archivos[clave]) throw new HttpError(400, `Falta el archivo de la ${titulo}`);
    if (archivos[clave].size > MAX_BYTES) throw new HttpError(400, `La ${titulo} supera 40 MB`);
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "programa30-"));
  const salida = path.join(dir, "30_Came_cruce.xlsx");
  try {
    const rutas = {};
    for (const [clave, titulo] of entradas) {
      rutas[clave] = path.join(dir, nombreExcel(archivos[clave].originalname, clave, titulo));
      await fs.rename(archivos[clave].path, rutas[clave]);
    }
    await correr(env, [rutas.sumarias, rutas.septiembre, rutas.empresa, salida]);
    try {
      return await fs.readFile(salida);
    } catch {
      throw new HttpError(400, "No se generó el cruce");
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function pythonDe(env) {
  const raiz = env.programa30Root;
  const venv = raiz
    ? (process.platform === "win32"
      ? path.join(raiz, ".venv", "Scripts", "python.exe")
      : path.join(raiz, ".venv", "bin", "python"))
    : "";
  if (venv && existsSync(venv)) return venv;
  return env.pythonPrograma30 || "python3";
}

function nombreExcel(original, clave, titulo) {
  const base = path.basename(original || `${clave}.xlsx`);
  if (!base.toLowerCase().endsWith(".xlsx")) {
    throw new HttpError(400, `La ${titulo} tiene que ser un archivo .xlsx`);
  }
  return `${clave}.xlsx`;
}

function correr(env, args) {
  const raiz = env.programa30Root;
  const python = pythonDe(env);
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_PROGRAMA30 o PROGRAMA30_ROOT"));
  }
  const script = path.join(raiz, "cruzar.py");
  return new Promise((resolve, reject) => {
    const child = spawn(python, [script, ...args], {
      cwd: raiz,
      env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    });
    let stderr = "";
    let stdout = "";
    const timer = setTimeout(() => child.kill(), 180000);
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
        const mensaje = (stderr || stdout).trim().split(/\r?\n/).filter(Boolean).at(-1) || "No se pudo cruzar las balanzas";
        reject(new HttpError(400, mensaje));
        return;
      }
      resolve(stdout);
    });
  });
}
