import * as usersService from "../services/users.service.js";
import { toPublicUser } from "../lib/public.js";
import { asyncHandler } from "../lib/http.js";

export const list = asyncHandler(async (req, res) => {
  const users = await usersService.listUsers();
  res.json({ users: users.map(toPublicUser) });
});

export const create = asyncHandler(async (req, res) => {
  const user = await usersService.createUser(req.user, req.valid.body);
  res.status(201).json({ user: toPublicUser(user) });
});

export const update = asyncHandler(async (req, res) => {
  const user = await usersService.updateUser(req.user, req.valid.params.id, req.valid.body);
  res.json({ user: toPublicUser(user) });
});

export const remove = asyncHandler(async (req, res) => {
  await usersService.deleteUser(req.user, req.valid.params.id);
  res.json({ ok: true });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await usersService.resetPassword(req.user, req.valid.params.id, req.valid.body.password);
  res.json({ user: toPublicUser(user) });
});
