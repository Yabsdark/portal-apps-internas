import * as appsService from "../services/apps.service.js";
import { asyncHandler } from "../lib/http.js";

export const list = asyncHandler(async (req, res) => {
  const apps = await appsService.listApps();
  res.json({ apps });
});

export const mine = asyncHandler(async (req, res) => {
  const apps = await appsService.listMyApps(req.user.id);
  res.json({ apps });
});

export const create = asyncHandler(async (req, res) => {
  const app = await appsService.createApp(req.user, req.valid.body);
  res.status(201).json({ app });
});

export const update = asyncHandler(async (req, res) => {
  const app = await appsService.updateApp(req.user, req.valid.params.id, req.valid.body);
  res.json({ app });
});

export const remove = asyncHandler(async (req, res) => {
  await appsService.deleteApp(req.user, req.valid.params.id);
  res.json({ ok: true });
});
