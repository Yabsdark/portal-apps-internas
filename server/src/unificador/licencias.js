import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../config/db.js";
import { HttpError } from "../lib/http.js";

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const PAQUETES = {
  windows: {
    env: "UNIFICADOR_WINDOWS",
    candidatos: ["UnificadorPDF-Setup.exe", "UnificadorPDF.exe", "UnificadorPDF-windows.zip"],
  },
  linux: {
    env: "UNIFICADOR_LINUX",
    candidatos: ["UnificadorPDF-linux.tar.gz"],
  },
};

export function sistemaDe(valor) {
  const sistema = String(valor || "").toLowerCase();
  if (!PAQUETES[sistema]) throw new HttpError(400, "Elige Windows o Linux");
  return sistema;
}

export function rutaPaquete(sistema) {
  const paquete = PAQUETES[sistemaDe(sistema)];
  const forzado = process.env[paquete.env];
  if (forzado && fs.existsSync(forzado) && fs.statSync(forzado).isFile()) return forzado;
  const dir = path.join(serverRoot, "downloads");
  for (const nombre of paquete.candidatos) {
    const ruta = path.join(dir, nombre);
    if (fs.existsSync(ruta) && fs.statSync(ruta).isFile()) return ruta;
  }
  return path.join(dir, paquete.candidatos[0]);
}

export function paqueteDisponible(sistema) {
  const ruta = rutaPaquete(sistema);
  return fs.existsSync(ruta) && fs.statSync(ruta).isFile();
}

export function nombrePaquete(sistema) {
  return path.basename(rutaPaquete(sistema));
}

export function rutaInstalador() {
  return rutaPaquete("windows");
}

export function instaladorDisponible() {
  return paqueteDisponible("windows");
}

export function codigoMaquina(valor) {
  const codigo = String(valor || "").trim().toUpperCase();
  if (!codigo) throw new HttpError(400, "Pega el ID del equipo");
  if (codigo.length > 80) throw new HttpError(400, "El ID del equipo es demasiado largo");
  return codigo;
}

export function diasLicencia(valor) {
  const dias = Number(valor ?? 30);
  if (!Number.isInteger(dias) || dias < 1 || dias > 3650) {
    throw new HttpError(400, "Los días deben estar entre 1 y 3650");
  }
  return dias;
}

export async function emitirLicencia(env, { licensee, days, machine }) {
  const raiz = env.unificadorRoot;
  const python = env.pythonUnificador;
  if (!raiz || !python) throw new HttpError(500, "Falta PYTHON_UNIFICADOR o UNIFICADOR_ROOT");
  const script = path.join(raiz, "generate_license.py");
  const token = await new Promise((resolve, reject) => {
    const child = spawn(python, [
      script,
      "--licensee", licensee,
      "--days", String(days),
      "--machine", machine,
    ], { cwd: raiz, env: { ...process.env, PYTHONPATH: raiz } });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => reject(new HttpError(500, `No se pudo iniciar Python: ${error.message}`)));
    child.on("close", (code) => {
      if (code !== 0) {
        const mensaje = stderr.trim().split("\n").filter(Boolean).at(-1) || "No se pudo firmar la licencia";
        reject(new HttpError(400, mensaje));
        return;
      }
      resolve(stdout.trim());
    });
  });
  if (!token.startsWith("UPDF1.")) throw new HttpError(500, "La licencia generada no tiene el formato esperado");
  return token;
}

export async function solicitudesDe(userId) {
  return prisma.licenciaUnificador.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function listarSolicitudes() {
  return prisma.licenciaUnificador.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: { select: { id: true, username: true, displayName: true } } },
  });
}

export function publico(fila) {
  return {
    id: fila.id,
    machineCode: fila.machineCode,
    licensee: fila.licensee,
    days: fila.days,
    status: fila.status,
    token: fila.status === "activa" ? fila.token : "",
    createdAt: fila.createdAt,
    issuedAt: fila.issuedAt,
    usuario: fila.user ? { id: fila.user.id, username: fila.user.username, displayName: fila.user.displayName } : null,
  };
}
