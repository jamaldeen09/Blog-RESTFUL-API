import express from "express";
import {
  validationMiddleware,
  verifyAccessToken,
} from "../middlewares/authMiddleware.js";
import {
  createTaskValidationChain,
  taskFetchValidationChain,
  updateTaskStatusValidationChain,
} from "../middlewares/validation.js";
import { TaskService } from "../controllers/taskController.js";

export const taskRouter: express.Router = express.Router();

taskRouter.post(
  "/createTask",
  verifyAccessToken,
  createTaskValidationChain,
  validationMiddleware,
  TaskService.createTask
);
taskRouter.patch(
  "/updateTask-status",
  verifyAccessToken,
  updateTaskStatusValidationChain,
  validationMiddleware,
  TaskService.updateTaskStatus
);

taskRouter.get(
  "/getProjects-tasks",
  verifyAccessToken,
  taskFetchValidationChain,
  validationMiddleware,
  TaskService.getAllTasksFromAProject
);
