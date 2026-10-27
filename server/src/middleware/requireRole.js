import { HttpError } from "../lib/http.js";

export function requireRole(role) {
  return function checkRole(req, res, next) {
    if (req.user?.role !== role) {
      return next(new HttpError(403, "No autorizado"));
    }
    next();
  };
}
