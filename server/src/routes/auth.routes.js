import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { changePasswordSchema, loginSchema } from "../validators/schemas.js";
import * as authController from "../controllers/auth.controller.js";

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler(req, res) {
    res.status(429).json({ error: "Demasiados intentos. Espera unos minutos." });
  },
});

export const authRouter = Router();

authRouter.post("/login", loginLimiter, validate(loginSchema), authController.login);
authRouter.post("/logout", requireAuth, authController.logout);
authRouter.get("/me", requireAuth, authController.me);
authRouter.post("/change-password", requireAuth, validate(changePasswordSchema), authController.changePassword);
