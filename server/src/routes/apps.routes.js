import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import { createAppSchema, updateAppSchema, userIdSchema } from "../validators/schemas.js";
import * as appsController from "../controllers/apps.controller.js";

export const appsRouter = Router();

appsRouter.get("/mine", requireAuth, appsController.mine);
appsRouter.get("/", requireAuth, requireRole("admin"), appsController.list);
appsRouter.post("/", requireAuth, requireRole("admin"), validate(createAppSchema), appsController.create);
appsRouter.patch("/:id", requireAuth, requireRole("admin"), validate(updateAppSchema), appsController.update);
appsRouter.delete("/:id", requireAuth, requireRole("admin"), validate(userIdSchema), appsController.remove);
