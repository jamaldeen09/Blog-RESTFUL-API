import express, { Request, Response } from "express";
import {
  validationMiddleware,
  verifyAccessToken,
} from "../middlewares/authMiddlewares.js";
import {
  fileHandler,
  unstrictFileHandler,
} from "../middlewares/cloudinaryMiddleware.js";
import { createValidation } from "../utils/helpers.js";
import { BlogController } from "../controllers/blogController.js";
import { Blog } from "../models/Blog.js";
import { isAdminOrAuthor } from "../middlewares/blogMiddlewares.js";

export const blogRouter: express.Router = express.Router();

blogRouter.post(
  "/createBlogPost",
  verifyAccessToken,
  fileHandler,
  createValidation("blogPost"),
  validationMiddleware,
  BlogController.createBlogPost
);

blogRouter.patch(
  "/like-unlikeBlogPost",
  verifyAccessToken,
  createValidation("blogPostLike"),
  validationMiddleware,
  BlogController.likeOrUnlikeBlogPost
);

blogRouter.patch(
  "/editBlogPost",
  verifyAccessToken,
  unstrictFileHandler,
  isAdminOrAuthor,
  BlogController.editBlogPost
);

blogRouter.patch(
  "/changePublishStatus",
  verifyAccessToken,
  createValidation("blogPostLike"),
  isAdminOrAuthor,
  validationMiddleware,
  BlogController.changePublishStatus
);

blogRouter.get("/publishedPosts", BlogController.getPublishedBlogs);
blogRouter.get("/blogSearch", BlogController.searchForBlog);
blogRouter.get(
  "/createdBlogs",
  verifyAccessToken,
  BlogController.getUsersBlogs
);
blogRouter.delete(
  "/deleteBlogPost",
  verifyAccessToken,
  isAdminOrAuthor,
  createValidation("blogPostLike"),
  validationMiddleware,
  BlogController.deleteBlogPost
)
blogRouter.get("/posts", async (req: Request, res: Response) =>
  res.json(await Blog.find())
);
