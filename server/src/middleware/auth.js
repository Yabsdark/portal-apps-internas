import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";
import { HttpError } from "../lib/http.js";

export function signToken(user, secret) {
  return jwt.sign(
    { sub: user.id, role: user.role, username: user.username },
    secret,
    { expiresIn: "12h" },
  );
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 12 * 60 * 60 * 1000,
  };
}

async function userFromRequest(req) {
  const token = req.cookies?.token;
  if (!token) return null;
  const payload = jwt.verify(token, req.app.locals.env.jwtSecret);
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.isActive) return null;
  return user;
}

export async function requireAuth(req, res, next) {
  try {
    const user = await userFromRequest(req);
    if (!user) throw new HttpError(401, "No autenticado");
    req.user = user;
    next();
  } catch (error) {
    if (error.status) return next(error);
    next(new HttpError(401, "Sesión inválida"));
  }
}

export async function optionalAuth(req, res, next) {
  try {
    req.user = await userFromRequest(req);
    next();
  } catch {
    req.user = null;
    next();
  }
}
