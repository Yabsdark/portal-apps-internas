import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import { listPermissionsSchema, replacePermissionsSchema } from "../validators/schemas.js";
import * as permissionsController from "../controllers/permissions.controller.js";

export const permissionsRouter = Router();

permissionsRouter.use(requireAuth, requireRole("admin"));
permissionsRouter.get("/", validate(listPermissionsSchema), permissionsController.list);
permissionsRouter.put("/", validate(replacePermissionsSchema), permissionsController.replace);
