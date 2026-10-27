import * as sessionsService from "../services/sessions.service.js";
import { toPublicSession } from "../lib/public.js";
import { asyncHandler } from "../lib/http.js";

export const open = asyncHandler(async (req, res) => {
  const { session, app } = await sessionsService.openSession(req.user, req.valid.body.appId);
  res.status(201).json({
    session: toPublicSession(session, { includeToken: true }),
    app: {
      id: app.id,
      name: app.name,
      slug: app.slug,
      launchType: app.launchType,
      externalUrl: app.externalUrl,
      routePath: app.routePath,
    },
  });
});

export const heartbeat = asyncHandler(async (req, res) => {
  const session = await sessionsService.heartbeat(
    req.valid.params.id,
    req.user,
    req.get("x-tracker-token"),
    req.valid.body,
    req.app.locals.env.heartbeatTimeoutMs,
  );
  res.json({ session: toPublicSession(session) });
});

export const close = asyncHandler(async (req, res) => {
  const session = await sessionsService.closeSession(
    req.valid.params.id,
    req.user,
    req.get("x-tracker-token"),
    req.valid.body.reason,
  );
  res.json({ session: toPublicSession(session) });
});
