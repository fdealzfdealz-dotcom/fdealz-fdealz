import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { verifyCsrf } from "../../middlewares/csrf";
import { authRateLimiter } from "../../middlewares/rateLimiter";
import { validate } from "../../middlewares/validate";
import { authController } from "./auth.controller";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from "./auth.validation";

const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  validate(registerSchema),
  authController.register
);

authRouter.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  authController.login
);

authRouter.post("/refresh", verifyCsrf, authController.refresh);

authRouter.post("/logout", verifyCsrf, authController.logout);

authRouter.post(
  "/logout-all",
  authenticate,
  verifyCsrf,
  authController.logoutAll
);

authRouter.post(
  "/forgot-password",
  authRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);

authRouter.post(
  "/reset-password",
  authRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

authRouter.post(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword
);

authRouter.get("/me", authenticate, authController.getProfile);

authRouter.patch(
  "/me",
  authenticate,
  validate(updateProfileSchema),
  authController.updateProfile
);

export { authRouter };
