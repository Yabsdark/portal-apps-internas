import "dotenv/config";
import { createApp } from "./app.js";
import { getEnv } from "./config/env.js";
import { enableWal } from "./config/db.js";
import { enableTableroWal } from "./tablero/db.js";
import { sweepStaleSessions } from "./services/sessions.service.js";
import { ensureApp902 } from "./nueve02/ensure.js";
import { ensureAppUnificador } from "./unificador/ensure.js";
import { ensureAppConsiliaciones } from "./consiliaciones/ensure.js";
import { ensureAppVaciado } from "./vaciado/ensure.js";
import { ensureAppDictamenes } from "./dictamenes/ensure.js";
import { ensureAppNomina } from "./nomina/ensure.js";
import { ensureAppPrograma30 } from "./programa30/ensure.js";

const env = getEnv();
const app = createApp(env);

await enableWal();
await enableTableroWal();
await ensureApp902();
await ensureAppUnificador();
await ensureAppConsiliaciones();
await ensureAppVaciado();
await ensureAppDictamenes();
await ensureAppNomina();
await ensureAppPrograma30();

const sweeper = setInterval(() => {
  sweepStaleSessions(env.heartbeatTimeoutMs).catch((error) => {
    console.error("Error al cerrar sesiones sin heartbeat", error);
  });
}, 30_000);
sweeper.unref();

app.listen(env.port, env.bindHost, () => {
  console.log(`Portal API escuchando en http://${env.bindHost}:${env.port}`);
});
