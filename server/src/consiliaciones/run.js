import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { HttpError } from "../lib/http.js";

const MAX_BYTES = 25 * 1024 * 1024;
const MAX_PDFS = 30;
const TABLA = new Set([".csv", ".xlsx", ".xls"]);

export function limitesSubida() {
  return { maxBytes: MAX_BYTES, maxPdfs: MAX_PDFS };
}

export async function conciliar(env, { banco, empresa, pdfs }) {
  if (!banco) throw new HttpError(400, "Sube el estado de cuenta del banco");
  const facturas = pdfs || [];
  if (!empresa && !facturas.length) {
    throw new HttpError(400, "Sube las facturas en Excel o CSV, o los PDF");
  }
  if (facturas.length > MAX_PDFS) throw new HttpError(400, `Máximo ${MAX_PDFS} PDF`);

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "consiliaciones-"));
  try {
    const bancoPath = path.join(dir, nombreTabla(banco.originalname, "banco"));
    await fs.rename(banco.path, bancoPath);
    const args = ["--bank-file", bancoPath, "--output", path.join(dir, "conciliacion.xlsx")];
    if (empresa) {
      const empresaPath = path.join(dir, nombreTabla(empresa.originalname, "empresa"));
      await fs.rename(empresa.path, empresaPath);
      args.push("--empresa-file", empresaPath);
    }
    const usados = new Set();
    for (const pdf of facturas) {
      const destino = path.join(dir, nombrePdf(pdf.originalname, usados));
      await fs.rename(pdf.path, destino);
      args.push("--pdf", destino);
    }
    await correr(env, args);
    return await fs.readFile(path.join(dir, "conciliacion.xlsx"));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function nombreTabla(original, base) {
  const nombre = path.basename(original || base);
  const ext = path.extname(nombre).toLowerCase();
  if (!TABLA.has(ext)) throw new HttpError(400, "El banco y las facturas van en CSV o Excel");
  return `${base}${ext}`;
}

function nombrePdf(original, usados) {
  const base = path.basename(original || "factura.pdf");
  if (!base.toLowerCase().endsWith(".pdf")) throw new HttpError(400, "Las facturas en PDF deben terminar en .pdf");
  let candidato = base.replace(/[^\w.\- ]/gu, "_").trim() || "factura.pdf";
  let indice = 2;
  while (usados.has(candidato.toLowerCase())) {
    candidato = `factura-${indice}.pdf`;
    indice += 1;
  }
  usados.add(candidato.toLowerCase());
  return candidato;
}

function correr(env, args) {
  const raiz = env.consiliacionesRoot;
  const python = env.pythonConsiliaciones;
  if (!raiz || !python) {
    return Promise.reject(new HttpError(500, "Falta PYTHON_CONSILIACIONES o CONSILACIONES_ROOT"));
  }
  const src = path.join(raiz, "src");
  return new Promise((resolve, reject) => {
    const child = spawn(python, ["-m", "banking_reconciliation.portal", ...args], {
      cwd: src,
      env: { ...process.env, PYTHONPATH: src },
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => reject(new HttpError(500, `No se pudo iniciar Python: ${error.message}`)));
    child.on("close", (code) => {
      if (code !== 0) {
        const mensaje = stderr.trim().split("\n").filter(Boolean).at(-1) || "No se pudo conciliar";
        reject(new HttpError(400, mensaje));
        return;
      }
      resolve();
    });
  });
}
