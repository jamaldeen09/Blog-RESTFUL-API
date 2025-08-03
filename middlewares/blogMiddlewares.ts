import { NextFunction, Request, RequestHandler } from "express";
import { ConfiguredRequest, ResponseType } from "../types/authTypes.js";
import { User, UserQueryType } from "../models/User.js";
import { Blog, BlogQueryType } from "../models/Blog.js";
import { Types } from "mongoose";

export const isAdminOrAuthor: RequestHandler = async (
  req: Request,
  res: ResponseType,
  next: NextFunction
): Promise<void | ResponseType> => {
  try {
    const tokenWithPayload = (req as ConfiguredRequest).accessTokenPayload;
    const reqData = req.body as { postId: string };
    const { userId } = tokenWithPayload;
    const { postId } = reqData;

    const existingUser: UserQueryType = await User.findById(userId);
    if (!existingUser)
      return res
        .status(404)
        .json({ success: false, msg: "Account was not found" });

    if (typeof postId !== "string" || !postId)
      return res
        .status(400)
        .json({
          success: false,
          msg: "Post id must be provided and must be a string",
        });

    const postToEdit: BlogQueryType = await Blog.findById(postId);
    if (!postToEdit)
      return res
        .status(404)
        .json({ success: false, msg: "Post was not found" });

    if (
      postToEdit.author.equals(existingUser._id as Types.ObjectId) ||
      existingUser.role === "admin"
    ) {
      return next();
    } else {
      return res
        .status(401)
        .json({ success: false, msg: "Unauthorized access" });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};
