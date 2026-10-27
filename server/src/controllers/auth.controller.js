import * as authService from "../services/auth.service.js";
import { closeOpenSessions } from "../services/sessions.service.js";
import { cookieOptions, signToken } from "../middleware/auth.js";
import { toPublicUser } from "../lib/public.js";
import { asyncHandler } from "../lib/http.js";

export const login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.valid.body.username, req.valid.body.password);
  const token = signToken(user, req.app.locals.env.jwtSecret);
  res.cookie("token", token, cookieOptions());
  res.json({ user: toPublicUser(user) });
});

export const logout = asyncHandler(async (req, res) => {
  await closeOpenSessions(req.user.id, "logout");
  res.clearCookie("token", cookieOptions());
  res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: toPublicUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await authService.changePassword(
    req.user,
    req.valid.body.currentPassword,
    req.valid.body.newPassword,
  );
  res.json({ user: toPublicUser(user) });
});
