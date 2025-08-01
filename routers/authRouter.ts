import {
  forgotPasswordValidationChain,
  loginValidationChain,
  newPasswordValidationChain,
  otpValidationChain,
  registerValidationChain,
} from "./../middlewares/validation.js";
import express from "express";
import { AuthService } from "../controllers/authController.js";
import {
  validatePasswordResetToken,
  validationMiddleware,
  verifyAccessToken,
} from "../middlewares/authMiddleware.js";

export const authRouter: express.Router = express.Router();

// auth routes
authRouter.post(
  "/register",
  registerValidationChain,
  validationMiddleware,
  AuthService.register
);
authRouter.post(
  "/login",
  loginValidationChain,
  validationMiddleware,
  AuthService.login
);
authRouter.post(
  "/forgotPassword",
  forgotPasswordValidationChain,
  validationMiddleware,
  AuthService.forgotPassword
);
authRouter.post(
  "/validateOtp",
  validatePasswordResetToken,
  otpValidationChain,
  validationMiddleware,
  AuthService.validateOtp
);
authRouter.patch(
  "/changePassword",
  verifyAccessToken,
  newPasswordValidationChain,
  validationMiddleware,
  AuthService.changePassword
);

authRouter.get(
  "/getInformation",
  verifyAccessToken,
  AuthService.getUsersinformation
);
