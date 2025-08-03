import { NextFunction, RequestHandler } from "express";
import { ConfiguredRequest } from "../types/authTypes.js";
import { User, UserQueryType } from "../models/User.js";
import { Request } from "express";
import { ResponseType } from "../types/authTypes.js";
import { Comment, CommentQueryType } from "../models/Comment.js";
import { Types } from "mongoose";

export const isAdminOrAuthorCommentVersion: RequestHandler = async (
  req: Request,
  res: ResponseType,
  next: NextFunction  
): Promise<void | ResponseType> => {
  try {
    const tokenWithPayload = (req as ConfiguredRequest).accessTokenPayload;
    const reqData = (req as ConfiguredRequest).data as { commentId: string };
    const { userId } = tokenWithPayload;
    const { commentId } = reqData;

    const existingUser: UserQueryType = await User.findById(userId);
    if (!existingUser)
      return res
        .status(404)
        .json({ success: false, msg: "Account was not found" });

    const commentToDelete: CommentQueryType = await Comment.findById(commentId);

    if (!commentToDelete)
      return res
        .status(404)
        .json({ success: false, msg: "Comment was not found" });

    if (
      commentToDelete.sender.equals(existingUser._id as Types.ObjectId) ||
      existingUser.role === "admin"
    ) {
      return next();
    } else {
        return res.status(401).json({ success: false, msg: "Unauthorized" });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};
