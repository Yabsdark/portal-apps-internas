import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import { usageReportSchema } from "../validators/schemas.js";
import * as reportsController from "../controllers/reports.controller.js";

export const reportsRouter = Router();

reportsRouter.get(
  "/usage",
  requireAuth,
  requireRole("admin"),
  validate(usageReportSchema),
  reportsController.usage,
);
