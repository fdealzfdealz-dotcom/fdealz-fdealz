import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { verifyCsrf } from "../../middlewares/csrf";
import { authRateLimiter } from "../../middlewares/rateLimiter";
import { validate } from "../../middlewares/validate";
import { authController } from "./auth.controller";
import { ADMIN_ROLES } from "./auth.types";
import { loginSchema } from "./auth.validation";

const adminAuthRouter = Router();

adminAuthRouter.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  authController.adminLogin
);

adminAuthRouter.post(
  "/logout",
  authenticate,
  authorize(...ADMIN_ROLES),
  verifyCsrf,
  authController.adminLogout
);

adminAuthRouter.get(
  "/me",
  authenticate,
  authorize(...ADMIN_ROLES),
  authController.getProfile
);

export { adminAuthRouter };
