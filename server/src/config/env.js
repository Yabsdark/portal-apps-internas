export function getEnv() {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("Falta la variable de entorno JWT_SECRET");
  }

  return {
    nodeEnv: process.env.NODE_ENV || "development",
    port: Number(process.env.PORT || 4000),
    bindHost: process.env.BIND_HOST || "0.0.0.0",
    jwtSecret,
    clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    heartbeatTimeoutMs: Number(process.env.HEARTBEAT_TIMEOUT_MS || 120000),
    python902: process.env.PYTHON_902 || "python3",
    noventa902Root: process.env.NOVENTA_902_ROOT || "/home/ti/Documentos/90-2/90-2-main",
    pythonUnificador: process.env.PYTHON_UNIFICADOR || "python3",
    unificadorRoot: process.env.UNIFICADOR_ROOT || "/home/ti/Documentos/Unificador-PDF",
    pythonConsiliaciones: process.env.PYTHON_CONSILIACIONES || "python3",
    consiliacionesRoot: process.env.CONSILACIONES_ROOT || "/home/ti/Documentos/Consiliaciones",
    pythonVaciado: process.env.PYTHON_VACIADO || "python3",
    vaciadoRoot: process.env.VACIADO_ROOT || "/home/ti/Documentos/Vaciado-Gastos",
    pythonDictamenes: process.env.PYTHON_DICTAMENES || "python3",
    dictamenesRoot: process.env.DICTAMENES_ROOT || "/home/ti/Documentos/DICTAMENES-ANEXO-3",
    pythonNomina: process.env.PYTHON_NOMINA || "python3",
    nominaRoot: process.env.NOMINA_ROOT || "/home/ti/Documentos/Recalculo-Nomina",
    pythonPrograma30: process.env.PYTHON_PROGRAMA30 || "python3",
    programa30Root: process.env.PROGRAMA30_ROOT || "/home/ti/Documentos/Programa-30",
  };
}
