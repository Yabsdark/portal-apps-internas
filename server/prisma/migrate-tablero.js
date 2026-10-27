import "dotenv/config";
import fs from "node:fs";
import { enableTableroWal } from "../src/tablero/db.js";
import { tableroDb } from "../src/tablero/db.js";
import { writeState } from "../src/tablero/state.js";

const source = "/home/ti/Documentos/Respaldos-Tablero/estado.json";
const raw = JSON.parse(fs.readFileSync(source, "utf8"));
await enableTableroWal();
const result = await writeState(raw, { force: true });
if (!result.ok) {
  console.error(result.errors?.join("\n") || "No se pudo migrar");
  process.exit(1);
}
console.log(`Tablero migrado. Revisión ${result.revision}. Proyectos: ${raw.projects.length}. Tareas: ${raw.tasks.length}.`);
await tableroDb.$disconnect();
