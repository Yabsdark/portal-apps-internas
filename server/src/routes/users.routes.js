import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import { createUserSchema, resetPasswordSchema, updateUserSchema, userIdSchema } from "../validators/schemas.js";
import * as usersController from "../controllers/users.controller.js";

export const usersRouter = Router();

usersRouter.use(requireAuth, requireRole("admin"));
usersRouter.get("/", usersController.list);
usersRouter.post("/", validate(createUserSchema), usersController.create);
usersRouter.patch("/:id", validate(updateUserSchema), usersController.update);
usersRouter.delete("/:id", validate(userIdSchema), usersController.remove);
usersRouter.post("/:id/reset-password", validate(resetPasswordSchema), usersController.resetPassword);
