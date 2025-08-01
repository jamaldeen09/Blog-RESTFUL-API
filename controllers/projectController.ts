import { Request, Response } from "express";
import {
  authReturnType,
  ConfiguredRequest,
  ConfiguredResponse,
  validatorReturnType,
} from "../types/authTypes.js";
import { ProjectClass } from "../types/projectTypes.js";
import { User, UserQueryType } from "../models/User.js";
import { Types } from "mongoose";
import { Project, ProjectQueryType } from "../models/Project.js";

export class ProjectService {
  static async createProject(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as {
        title: string;
        description: string;
      };
      const tokenPayload = (req as ConfiguredRequest).accessTokenUser;

      const { title, description } = reqData;
      const { userId } = tokenPayload;

      // check if user exists
      const existingAccount: UserQueryType = await User.findById(userId);
      if (!existingAccount)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const projectOwner: Types.ObjectId =
        existingAccount._id as Types.ObjectId;
      const newProject = new ProjectClass(
        title,
        description,
        projectOwner,
        [],
        []
      );

      const fallbackValidation: validatorReturnType =
        newProject.validateFields();
      if (!fallbackValidation.isValid)
        return res
          .status(400)
          .json({
            success: false,
            msg: "Validation error",
            data: { errors: fallbackValidation.errors },
          });

      // create new project
      const createdProject = await Project.create(newProject);

      // push new project id into users projects
      await User.findByIdAndUpdate(userId, {
        $push: { projects: createdProject._id },
      });

      return res.status(201).json({ success: true, msg: "Project created" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server error",
      });
    }
  }

  static async getUsersProjects(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const tokenPayload = (req as ConfiguredRequest).accessTokenUser;
      const { userId } = tokenPayload;

      const existingAccount: UserQueryType = await User.findById(
        userId
      ).populate({
        path: "projects",
        model: "Project",
        populate: [
          {
            path: "members",
            model: "User",
            select: "fullName",
          },
          {
            path: "owner",
            model: "User",
            select: "fullName",
          },
        ],
      });
      if (!existingAccount)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      return res
        .status(200)
        .json({
          success: true,
          msg: "Successfully fetched projects",
          data: { projects: existingAccount.projects },
        });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server error",
      });
    }
  }

  static async addMemberToProject(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const tokenPayload = (req as ConfiguredRequest).accessTokenUser;
      const memberToAdd = (req as ConfiguredRequest).data as {
        memberId: string;
        projectId: string;
      };
      const { userId } = tokenPayload;
      const { memberId, projectId } = memberToAdd;

      const existingAccount: UserQueryType = await User.findById(userId);
      if (!existingAccount)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const existingMember: UserQueryType = await User.findById(memberId);
      if (!existingMember)
        return res
          .status(404)
          .json({ success: false, msg: "Member was not found" });

      const projectMemberIsBeingAddedTo: ProjectQueryType =
        await Project.findById(projectId);

      if (!projectMemberIsBeingAddedTo)
        return res
          .status(404)
          .json({ success: false, msg: "Project was not found" });

      const projectObjectId: Types.ObjectId =
        projectMemberIsBeingAddedTo._id as Types.ObjectId;

      if (!existingAccount.projects.includes(projectObjectId))
        return res
          .status(400)
          .json({
            success: false,
            msg: "You cannot add a member if you are not the owner",
          });

      if (projectMemberIsBeingAddedTo.owner.equals(memberId))
        return res
          .status(400)
          .json({
            success: false,
            msg: "You cannot be a member of your own project",
          });

      const memberBeingAdded: Types.ObjectId =
        existingMember._id as Types.ObjectId;
      if (projectMemberIsBeingAddedTo.members.includes(memberBeingAdded))
        return res
          .status(400)
          .json({
            success: false,
            msg: `This member already exists in ${projectMemberIsBeingAddedTo.title} project`,
          });

      await Project.findByIdAndUpdate(projectId, {
        $push: { members: memberBeingAdded },
      });

      return res
        .status(200)
        .json({
          success: true,
          msg: `${existingMember.fullName} has been added to ${projectMemberIsBeingAddedTo.title}`,
        });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server error",
      });
    }
  }
}
