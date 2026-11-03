import { spawn } from "node:child_process";
import crypto from "node:crypto";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 40 * 1024 * 1024;
const HOJA_DEFECTO = "Detalle Declaraciones";

export function limitesSubida() {
  return { maxBytes: MAX_BYTES };
}

export function hojaEtolsaat(valor) {
  const hoja = String(valor || HOJA_DEFECTO).trim() || HOJA_DEFECTO;
  if (hoja.length > 80 || /[\r\n]/.test(hoja)) {
    throw new HttpError(400, "El nombre de la hoja no es válido");
  }
  return hoja;
}

export async function procesarEtolsaat(env, archivo, hoja) {
  if (!archivo) throw new HttpError(400, "Sube el Excel de eTool SAT");
  if (archivo.size > MAX_BYTES) throw new HttpError(400, "El Excel supera 40 MB");

  const nombre = nombreUnico(archivo.originalname);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "etolsaat-"));
  const destino = path.join(dir, nombre);
  let generado = "";
  try {
    await fs.rename(archivo.path, destino);
    const stdout = await correr(env, [destino, hoja]);
    generado = rutaGenerada(stdout, env.etolsaatRoot);
    try {
      const buffer = await fs.readFile(generado);
      return { buffer, nombre: nombreDescarga(archivo.originalname) };
    } catch {
      throw new HttpError(400, "No se generó el papel de trabajo");
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
    if (generado) await fs.rm(generado, { force: true }).catch(() => {});
  }
}

function pythonDe(env) {
  const raiz = env.etolsaatRoot;
  const venv = raiz
    ? (process.platform === "win32"
      ? path.join(raiz, ".venv", "Scripts", "python.exe")
      : path.join(raiz, ".venv", "bin", "python"))
    : "";
  if (venv && existsSync(venv)) return venv;
  return env.pythonEtolsaat || "python3";
}

function nombreUnico(original) {
  const base = path.basename(original || "etool.xlsx");
  const ext = path.extname(base).toLowerCase();
  if (ext !== ".xlsx" && ext !== ".xlsm") {
    throw new HttpError(400, "Solo se aceptan Excel .xlsx o .xlsm");
  }
  const marca = crypto.randomBytes(4).toString("hex");
  return `etool-${Date.now()}-${marca}${ext}`;
}

function nombreDescarga(original) {
  const stem = path.basename(original || "etool", path.extname(original || "")).replace(/[^\w.\- ]/gu, "_").trim() || "etool";
  return `90-1_${stem}.xlsx`;
}

function rutaGenerada(stdout, raiz) {
  const linea = String(stdout || "").trim().split(/\r?\n/).filter(Boolean).at(-1) || "";
  const salida = path.resolve(linea);
  const permitida = path.resolve(raiz || "", "salidas");
  const relativa = path.relative(permitida, salida);
  if (!linea || !raiz || relativa.startsWith("..") || path.isAbsolute(relativa)) {
    throw new HttpError(400, "El programa no devolvió el Excel generado");
  }
  return salida;
}

function correr(env, args) {
  const raiz = env.etolsaatRoot;
  const python = pythonDe(env);
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_ETOLSAAT o ETOLSAAT_ROOT"));
  }
  const script = path.join(raiz, "main.py");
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
        const mensaje = (stderr || stdout).trim().split(/\r?\n/).filter(Boolean).at(-1) || "No se pudo generar el papel 90-1";
        reject(new HttpError(400, mensaje));
        return;
      }
      resolve(stdout);
    });
  });
}
