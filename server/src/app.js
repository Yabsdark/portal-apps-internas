import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { httpLogger } from "./middleware/logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRouter } from "./routes/auth.routes.js";
import { usersRouter } from "./routes/users.routes.js";
import { appsRouter } from "./routes/apps.routes.js";
import { permissionsRouter } from "./routes/permissions.routes.js";
import { sessionsRouter } from "./routes/sessions.routes.js";
import { reportsRouter } from "./routes/reports.routes.js";
import { tableroRouter } from "./routes/tablero.routes.js";
import { nueve02Router } from "./routes/nueve02.routes.js";
import { unificadorRouter } from "./routes/unificador.routes.js";
import { consiliacionesRouter } from "./routes/consiliaciones.routes.js";
import { vaciadoRouter } from "./routes/vaciado.routes.js";
import { dictamenesRouter } from "./routes/dictamenes.routes.js";
import { nominaRouter } from "./routes/nomina.routes.js";
import { programa30Router } from "./routes/programa30.routes.js";

const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../client/dist");

function isLanHostname(hostname) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(hostname)
  );
}

function isAllowedOrigin(origin, clientOrigin) {
  if (!origin || origin === clientOrigin) return true;
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return isLanHostname(url.hostname);
  } catch {
    return false;
  }
}

export function createApp(env) {
  const app = express();
  app.locals.env = env;
  app.disable("x-powered-by");
  // LAN en HTTP: sin HSTS ni upgrade-insecure-requests, o el navegador
  // fuerza https://IP:4000 y la página queda en blanco.
  app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "upgrade-insecure-requests": null,
      },
    },
    strictTransportSecurity: false,
  }));
  app.use(cors({
    origin(origin, callback) {
      callback(null, isAllowedOrigin(origin, env.clientOrigin));
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "X-Tracker-Token"],
    exposedHeaders: ["X-Dictamenes-Aviso", "Content-Disposition"],
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(httpLogger);

  app.get("/api/health", (req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/apps", appsRouter);
  app.use("/api/permissions", permissionsRouter);
  app.use("/api/sessions", sessionsRouter);
  app.use("/api/reports", reportsRouter);
  app.use("/api/tablero", tableroRouter);
  app.use("/api/902", nueve02Router);
  app.use("/api/unificador", unificadorRouter);
  app.use("/api/consiliaciones", consiliacionesRouter);
  app.use("/api/vaciado", vaciadoRouter);
  app.use("/api/dictamenes", dictamenesRouter);
  app.use("/api/nomina", nominaRouter);
  app.use("/api/programa30", programa30Router);

  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api")) return next();
      res.sendFile(path.join(clientDist, "index.html"), (error) => {
        if (error) next(error);
      });
    });
  }

  app.use((req, res) => {
    res.status(404).json({ error: "Ruta no encontrada" });
  });
  app.use(errorHandler);
  return app;
}
