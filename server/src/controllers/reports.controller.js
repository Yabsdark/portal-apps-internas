import * as reportsService from "../services/reports.service.js";
import { asyncHandler } from "../lib/http.js";

export const usage = asyncHandler(async (req, res) => {
  const sessions = await reportsService.usageReport(req.valid.query);
  res.json({
    sessions: sessions.map((session) => ({
      id: session.id,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      activeSeconds: session.activeSeconds,
      idleSeconds: session.idleSeconds,
      status: session.status,
      closeReason: session.closeReason,
      user: session.user,
      app: session.app,
      idleEvents: session.idleEvents.map((event) => ({
        id: event.id,
        startedAt: event.startedAt,
        endedAt: event.endedAt,
      })),
    })),
  });
});
