export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err?.code === "P2002") {
    return res.status(409).json({ error: "Ya existe un registro con ese valor único" });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500 ? "Error interno" : err.message,
  });
}
