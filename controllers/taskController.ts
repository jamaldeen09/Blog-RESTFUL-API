import { Request, Response } from "express";
import {
  authReturnType,
  ConfiguredRequest,
  ConfiguredResponse,
  validatorReturnType,
} from "../types/authTypes.js";
import { User, UserQueryType } from "../models/User.js";
import { Project, ProjectQueryType } from "../models/Project.js";
import { Types } from "mongoose";
import { TaskClass } from "../types/taskTypes.js";
import { Task, TaskQueryType } from "../models/Task.js";

export class TaskService {
  static async createTask(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as {
        appointeeId: string;
        projectId: string;
        taskInfo: { title: string; description: string };
      };
      const tokenPayload = (req as ConfiguredRequest).accessTokenUser;

      const {
        appointeeId,
        projectId,
        taskInfo: { title, description },
      } = reqData;
      const { userId } = tokenPayload;

      const projectOwner: UserQueryType = await User.findById(userId);
      if (!projectOwner)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const personTaskIsBeingAssignedTo: UserQueryType = await User.findById(
        appointeeId
      );
      if (!personTaskIsBeingAssignedTo)
        return res
          .status(404)
          .json({ success: false, msg: "Appointee was not found" });

      const projectTaskBelongsTo: ProjectQueryType = await Project.findById(
        projectId
      );
      if (!projectTaskBelongsTo)
        return res
          .status(404)
          .json({ success: false, msg: "Project was not found" });

      if (!projectTaskBelongsTo.owner.equals(userId))
        return res.status(400).json({
          success: false,
          msg: "Task cannot be created because you are not the owner of this project",
        });

      const designee: Types.ObjectId =
        personTaskIsBeingAssignedTo._id as Types.ObjectId;
      if (!projectTaskBelongsTo.members.includes(designee))
        return res.status(400).json({
          success: false,
          msg: `Person you are trying to assign the task is not a member of ${projectTaskBelongsTo.title} project`,
        });

      const projectTaskOwner: Types.ObjectId =
        projectTaskBelongsTo._id as Types.ObjectId;

      const newTask: TaskClass = new TaskClass(
        title,
        description,
        "todo",
        designee,
        projectTaskOwner
      );
      const fallbackTaskValidator: validatorReturnType =
        newTask.validateFields();
      if (!fallbackTaskValidator.isValid)
        return res.status(400).json({
          success: false,
          msg: "Validation error",
          data: { errors: fallbackTaskValidator.errors },
        });

      const createdTask: TaskQueryType = await Task.create(newTask);

      await Project.findByIdAndUpdate(projectId, {
        $push: { tasks: createdTask._id },
      });
      const fullTaskDetails: TaskQueryType = await Task.findById(
        createdTask._id
      ).populate([
        {
          path: "assignedTo",
          model: "User",
          select: "fullName",
        },
        {
          path: "project",
          model: "Project",
        },
      ]);

      const detailsPayload = {
        taskName: fullTaskDetails?.title,
        taskDescription: fullTaskDetails?.description,
        designee: fullTaskDetails?.assignedTo,
      };
      return res.status(201).json({
        success: true,
        msg: "Task created",
        data: {
          ...detailsPayload,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async updateTaskStatus(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as {
        taskId: string;
        newStatus: string;
      };
      const tokenPayload = (req as ConfiguredRequest).accessTokenUser;
      const validStatuses: string[] = ["todo", "in-progress", "done"];
      const { taskId, newStatus } = reqData;
      const { userId } = tokenPayload;

      const isTaskCreator: UserQueryType = await User.findById(userId);
      if (!isTaskCreator)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      // find task

      const taskToUpdate: TaskQueryType = await Task.findById(taskId);
      if (!taskToUpdate)
        return res
          .status(404)
          .json({ success: false, msg: "Task was not found" });

      if (!validStatuses.includes(newStatus))
        return res.status(400).json({ success: false, msg: "Invalid status" });

      const updatingStatus: { isUpdated: boolean } =
        await taskToUpdate.updateStatus(
          newStatus as "done" | "todo" | "in-progress"
        );

      if (!updatingStatus.isUpdated)
        return res
          .status(500)
          .json({ success: false, msg: "Error occured during status change" });

      return res.status(200).json({
        success: true,
        msg: `${taskToUpdate.title}'s status has been set to ${newStatus}`,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async getAllTasksFromAProject (
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as { projectId: string }
      const tokenPayload = (req as ConfiguredRequest).accessTokenUser

      const { projectId } = reqData
      const { userId } = tokenPayload

      const projectOwner: UserQueryType = await User.findById(userId)
      if (!projectOwner)
        return res.status(404).json({ success: false, msg: "Account was not found" })

      const projectTasksAreGottenFrom: ProjectQueryType = await Project.findById(projectId).populate({
        path: "tasks",
        model: "Task"
      })
      if (!projectTasksAreGottenFrom)
        return res.status(404).json({ success: false, msg: "Project was not found" })

     
      return res.status(200).json({ success: true, msg: "Task fetch successful", data: {
        tasks: projectTasksAreGottenFrom.tasks
      }})
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }
}
