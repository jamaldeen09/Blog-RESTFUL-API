import express, { Request, Response } from "express";
import { createValidation } from "../utils/helpers.js";
import { validationMiddleware, verifyAccessToken } from "../middlewares/authMiddlewares.js";
import { AuthController } from "../controllers/authController.js";
import { User } from "../models/User.js";

export const authRouter: express.Router = express.Router();

authRouter.post(
  "/userRegistration",
  createValidation("register"),
  validationMiddleware,
  AuthController.userRegistration
);
authRouter.post(
  "/adminRegistration",
  createValidation("register"),
  validationMiddleware,
  AuthController.adminRegistration
);

authRouter.post(
  "/login",
  createValidation("login"),
  validationMiddleware,
  AuthController.login
);

authRouter.post(
  "/logout",
  verifyAccessToken,
  AuthController.logout
)

authRouter.get(
  "/getInformation",
  verifyAccessToken,
  AuthController.getUsersInformation
)

authRouter.get("/users", async (req: Request, res: Response) =>
  res.json(await User.find())
);
