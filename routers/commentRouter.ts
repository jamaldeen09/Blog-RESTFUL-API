import {
  validationMiddleware,
  verifyAccessToken,
} from "./../middlewares/authMiddlewares.js";
import express, { Request, Response } from "express";
import { Comment } from "../models/Comment.js";
import { createValidation } from "../utils/helpers.js";
import { CommentController } from "../controllers/commentControllers.js";
import { isAdminOrAuthorCommentVersion } from "../middlewares/commentMiddlewares.js";

export const commentRouter: express.Router = express.Router();

commentRouter.get("/comments", async (req: Request, res: Response) =>
  res.json(await Comment.find())
);
commentRouter.post(
  "/newComment",
  verifyAccessToken,
  createValidation("comment"),
  validationMiddleware,
  CommentController.createComment  
);

commentRouter.get(
  "/getPostsComments",
  createValidation("blogPostLike"),
  validationMiddleware,
  CommentController.getCommentsUnderAPost
);

commentRouter.patch(
  "/likeOrUnlikeComment",
  verifyAccessToken,
  createValidation("commentLike"),
  validationMiddleware,
  CommentController.likeOrUnlikeComment,
)

commentRouter.delete(
  "/deleteComment",
  verifyAccessToken,
  createValidation("commentLike"),
  validationMiddleware,
  isAdminOrAuthorCommentVersion,
  CommentController.deleteComment
)

commentRouter.patch(
  "/editCommentContent",
  verifyAccessToken,
  createValidation("commentEdit"),
  validationMiddleware,
  isAdminOrAuthorCommentVersion,
  CommentController.editCommentContent
)