import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { closeSessionSchema, heartbeatSchema, openSessionSchema } from "../validators/schemas.js";
import * as sessionsController from "../controllers/sessions.controller.js";

export const sessionsRouter = Router();

sessionsRouter.post("/", requireAuth, validate(openSessionSchema), sessionsController.open);
sessionsRouter.patch("/:id/heartbeat", optionalAuth, validate(heartbeatSchema), sessionsController.heartbeat);
sessionsRouter.post("/:id/close", optionalAuth, validate(closeSessionSchema), sessionsController.close);
