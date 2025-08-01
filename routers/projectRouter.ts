import express from "express";
import {
  validationMiddleware,
  verifyAccessToken,
} from "../middlewares/authMiddleware.js";
import {
  addMemberValidationChain,
  projectFieldsValidationChain,
} from "../middlewares/validation.js";
import { ProjectService } from "../controllers/projectController.js";


export const projectRouter: express.Router = express.Router();

projectRouter.post(
  "/createProject",
  verifyAccessToken,
  projectFieldsValidationChain,
  validationMiddleware,
  ProjectService.createProject
);
projectRouter.get(
  "/usersProjects",
  verifyAccessToken,
  ProjectService.getUsersProjects
);
projectRouter.patch(
  "/addProject-member",
  verifyAccessToken,
  addMemberValidationChain,
  validationMiddleware,
  ProjectService.addMemberToProject
);

