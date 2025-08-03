import { Request } from "express";
import {
  AsyncReturnType,
  ConfiguredRequest,
  ResponseType,
  ValidationReturnType,
} from "../types/authTypes.js";
import { User, UserQueryType } from "../models/User.js";
import {
  BlogClass,
  ConfiguredPopulatedBlogPost,
  PopulatedBlogPost,
} from "../types/blogTypes.js";
import { Types } from "mongoose";
import { Blog, BlogQueryType } from "../models/Blog.js";
import { dateFormatter } from "../utils/helpers.js";

export class BlogController {
  static async createBlogPost(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as {
        title: string;
        content: string;
        tags: string[];
      };
      const tokenPayload = (req as ConfiguredRequest).accessTokenPayload;
      const thumbnail = (req as ConfiguredRequest).image;
      const { title, content, tags } = reqData;
      const { userId } = tokenPayload;

      if (!thumbnail)
        return res
          .status(400)
          .json({ success: false, msg: "Blog post thumbnail is missing" });

      const blogPostCreator: UserQueryType = await User.findById(userId);
      if (!blogPostCreator)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const newBlogPost: BlogClass = new BlogClass(
        title,
        content,
        thumbnail,
        blogPostCreator._id as Types.ObjectId,
        tags
      );

      const validatedBlogData: ValidationReturnType =
        newBlogPost.validateFields();
      if (!validatedBlogData.isValid)
        return res.status(400).json({
          success: false,
          msg: "Validation errors",
          data: { errors: validatedBlogData.errors },
        });

      await Blog.create(newBlogPost);
      return res.status(201).json({ success: true, msg: "Blog post created" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server error",
      });
    }
  }

  static async likeOrUnlikeBlogPost(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const tokenWithPayload = (req as ConfiguredRequest).accessTokenPayload;
      const reqData = (req as ConfiguredRequest).data as { postId: string };

      const { userId } = tokenWithPayload;
      const { postId } = reqData;

      const existingUser: UserQueryType = await User.findById(userId);
      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const postToLike: BlogQueryType = await Blog.findById(postId);
      if (!postToLike)
        return res
          .status(404)
          .json({ success: false, msg: "Blog post was not found" });

      if (postToLike.author.equals(existingUser._id as Types.ObjectId))
        return res
          .status(400)
          .json({ success: false, msg: "You cannot like your blog post" });

      if (!postToLike.isPublished)
        return res.status(200).json({
          success: false,
          msg: "This post cannot be liked/unlike because the author has not published it yet",
        });

      if (
        postToLike.likedBy.includes(existingUser._id as Types.ObjectId) &&
        existingUser.likedPosts.includes(postToLike._id as Types.ObjectId)
      ) {
        await Blog.findByIdAndUpdate(postId, {
          $inc: { likes: -1 },
          $pull: { likedBy: existingUser._id },
        });
        await User.findByIdAndUpdate(userId, {
          $pull: { likedPosts: postToLike._id },
        });
        return res
          .status(200)
          .json({ success: false, msg: "Post has been unliked" });
      }

      await Blog.findByIdAndUpdate(postId, {
        $inc: { likes: 1 },
        $addToSet: { likedBy: existingUser._id },
      });
      await User.findByIdAndUpdate(userId, {
        $addToSet: { likedPosts: postToLike._id },
      });
      return res
        .status(200)
        .json({ success: true, msg: `${postToLike.title} has been liked` });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server error",
      });
    }
  }

  static async editBlogPost(req: Request, res: ResponseType): AsyncReturnType {
    try {
      //  thumbnail, title, content, tags
      const reqData = req.body as {
        title: string;
        content: string;
        tag: string;
        postId: string;
      };

      const tokenWithPayload = (req as ConfiguredRequest).accessTokenPayload;
      const thumbnail = (req as ConfiguredRequest).image;

      const { title, content, tag, postId } = reqData;
      const { userId } = tokenWithPayload;

      if (!postId)
        return res
          .status(400)
          .json({ success: false, msg: "Post id is needed for post update" });

      if (!title && !content && !tag && !thumbnail)
        return res
          .status(400)
          .json({ success: false, msg: "Data is needed for post update" });

      if (title) {
        if (typeof title !== "string")
          return res
            .status(400)
            .json({ success: false, msg: "Title must be a string" });

        if (title.length <= 0)
          return res
            .status(400)
            .json({ success: false, msg: "Tag must be at least 1 character" });
      }

      if (content) {
        if (typeof content !== "string")
          return res
            .status(400)
            .json({ success: false, msg: "Content must be a string" });

        if (content.length <= 5)
          return res
            .status(400)
            .json({ success: false, msg: "Tag must be at least 1 character" });
      }

      if (tag) {
        if (typeof tag !== "string")
          return res
            .status(400)
            .json({ success: false, msg: "Tag must be a string" });

        if (tag.length <= 0)
          return res
            .status(400)
            .json({ success: false, msg: "Tag must be at least 1 character" });
      }

      const existingUser: UserQueryType = await User.findById(userId);
      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const postToEdit: BlogQueryType = await Blog.findById(postId);
      if (!postToEdit)
        return res
          .status(404)
          .json({ success: false, msg: "Post was not found" });

      if (!postToEdit.author.equals(existingUser._id as Types.ObjectId))
        return res.status(400).json({
          success: false,
          msg: "You cannot edit this blog post as you are not the owner",
        });

      if (postToEdit.tags.includes(tag.toLowerCase()))
        return res.status(400).json({
          success: false,
          msg: `The tag: ${tag} already exists on this blog post`,
        });

      const updateData: { title: string; content: string; thumbnail: string } =
        {
          title: title || postToEdit.title,
          content: content || postToEdit.content,
          thumbnail: thumbnail || postToEdit.thumbnail,
        };

      await Blog.findByIdAndUpdate(postId, {
        $set: updateData,
        ...(tag && { $push: { tags: tag.toLowerCase() } }),
      });
      return res.status(200).json({
        success: true,
        msg: `Blog post: ${postToEdit.title} has been updated`,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async changePublishStatus(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const { postId } = (req as ConfiguredRequest).data as { postId: string };

      const postToEditPublishStatus: BlogQueryType = await Blog.findById(
        postId
      );
      if (!postToEditPublishStatus)
        return res
          .status(404)
          .json({ success: false, msg: "Post was not found" });

      const updatedBlogPost: BlogQueryType = await Blog.findByIdAndUpdate(
        postId,
        {
          $set: {
            isPublished: postToEditPublishStatus.isPublished ? false : true,
          },
        },
        { new: true }
      );

      return res.status(200).json({
        success: true,
        msg: `Post: ${postToEditPublishStatus.title} has been ${
          updatedBlogPost?.isPublished ? "published" : "unpublished"
        }`,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async getPublishedBlogs(
    _req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const postPayload = await Blog.find({
        isPublished: true,
      }).populate([
        {
          path: "author",
          model: "User",
          select: "username avatar",
        },
        {
          path: "likedBy",
          model: "User",
          select: "username avatar",
        },
        {
          path: "comments",
          model: "Comment",
          populate: [
            {
              path: "sender",
              model: "User",
              select: "username avatar",
            },
            {
              path: "likedBy",
              model: "User",
              select: "username avatar",
            },
          ],
        },
      ]);

      if (postPayload.length <= 0)
        return res.status(200).json({
          success: true,
          msg: "No publisehd posts yet",
          data: { blogPosts: [] },
        });
      const typedPostPayload = postPayload as unknown as PopulatedBlogPost[];

      const configuredPostPayload: Omit<
        ConfiguredPopulatedBlogPost,
        "isPublished"
      >[] = typedPostPayload.map((post: PopulatedBlogPost) => {
        return {
          _id: post._id,
          title: post.title,
          content: post.content,
          thumbnail: post.thumbnail,
          createdAt: dateFormatter(post.createdAt),
          author: post.author,
          tags: post.tags,
          likes: post.likes,
          comments:
            post.comments.map((comment) => {
              return {
                _id: comment._id,
                sender: comment.sender,
                likes: comment.likes,
                sentAt: dateFormatter(comment.sentAt),
                content: comment.content,
                likedBy: comment.likedBy.map((like) => {
                  return {
                    username: like.username,
                    avatar: like.avatar,
                  };
                }),
              };
            }) || [],
          likedBy: post.likedBy || [],
        };
      });
      return res.status(200).json({
        success: true,
        msg: "Published blog fetch successfull",
        data: {
          blogPosts: configuredPostPayload,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async searchForBlog(req: Request, res: ResponseType): AsyncReturnType {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Math.min(Number(req.query.limit) || 10, 50);
      const title = (req.query.title as string) || "";
      const tag = (req.query.tag as string) || "";

      const skip: number = (page - 1) * limit;
      const titleFilter = title
        ? { title: { $regex: title, $options: "i" } }
        : {};
      const tagFilter = tag
        ? { tags: { $elemMatch: { $regex: tag, $options: "i" } } }
        : {};

      if (title.length <= 0 && tag.length <= 0)
        return res.status(200).json({
          success: false,
          msg: "No posts found",
          data: { blogPosts: [] },
        });

      const postPayload: BlogQueryType[] = await Blog.find({
        isPublished: true,
        ...titleFilter,
        ...tagFilter,
      })
        .skip(skip)
        .limit(limit)
        .populate([
          {
            path: "author",
            model: "User",
            select: "username avatar",
          },
          {
            path: "likedBy",
            model: "User",
            select: "username avatar",
          },
          {
            path: "comments",
            model: "Comment",
            populate: [
              {
                path: "sender",
                model: "User",
                select: "username avatar",
              },
              {
                path: "likedBy",
                model: "User",
                select: "username avatar",
              },
            ],
          },
        ]);

      if (postPayload.length <= 0)
        return res.status(200).json({
          success: false,
          msg: "No posts found",
          data: { blogPosts: [] },
        });

      const typedPostPayload = postPayload as unknown as PopulatedBlogPost[];

      const configuredPostPayload: Omit<
        ConfiguredPopulatedBlogPost,
        "isPublished"
      >[] = typedPostPayload.map((post) => {
        return {
          _id: post._id,
          title: post.title,
          content: post.content,
          thumbnail: post.thumbnail,
          author: post.author,
          tags: post.tags,
          createdAt: dateFormatter(post.createdAt),
          likes: post.likes,
          comments:
            post.comments.map((comment) => {
              return {
                sender: comment.sender,
                likes: comment.likes,
                sentAt: dateFormatter(comment.sentAt),
                content: comment.content,
                _id: comment._id,
                likedBy: comment.likedBy.map((like) => {
                  return {
                    username: like.username,
                    avatar: like.avatar,
                  };
                }),
              };
            }) || [],
          likedBy: post.likedBy,
        };
      });

      return res.status(200).json({
        success: true,
        msg: "Blog posts matching title search query has been fetched",
        data: {
          blogPosts: configuredPostPayload,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async getUsersBlogs(req: Request, res: ResponseType): AsyncReturnType {
    try {
      const { userId } = (req as ConfiguredRequest).accessTokenPayload;

      const existingUser: UserQueryType = await User.findById(userId);
      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const createdBlogPosts: BlogQueryType[] = await Blog.find({
        author: existingUser._id,
      }).populate([
        {
          path: "author",
          model: "User",
          select: "username avatar",
        },
        {
          path: "likedBy",
          model: "User",
          select: "username avatar",
        },
        {
          path: "comments",
          model: "Comment",
          populate: {
            path: "sender",
            model: "User",
            select: "username avatar",
          },
        },
      ]);

      if (createdBlogPosts.length <= 0)
        return res.status(200).json({
          success: true,
          msg: "No blogs posts created yet",
          data: { blogPosts: [] },
        });
      return res.status(200).json({
        success: true,
        msg: "Successfully fetched created blog posts",
        data: { blogPosts: createdBlogPosts },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server error",
      });
    }
  }

  static async deleteBlogPost(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const { postId } = (req as ConfiguredRequest).data as { postId: string };
      const { userId } = (req as ConfiguredRequest).accessTokenPayload;

      const existingUser: UserQueryType = await User.findById(userId);
      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const postToDelete: BlogQueryType = await Blog.findById(postId).populate({
        path: "author",
        model: "User",
      });
      if (!postToDelete)
        return res
          .status(404)
          .json({ success: false, msg: "Blog post was not found" });

      if (
        postToDelete.author.equals(existingUser._id as Types.ObjectId) ||
        existingUser.role === "admin"
      ) {
        await Blog.findByIdAndDelete(postId);
        return res
          .status(200)
          .json({ success: false, msg: "Blog post deleted" });
      }
      return res.status(400).json({
        success: false,
        msg: "Blog post cannot be deleted as you are not the owner",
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
