import { Blog, BlogQueryType } from "./../models/Blog.js";
import {
  AsyncReturnType,
  ConfiguredRequest,
  ResponseType,
} from "../types/authTypes.js";
import { Request } from "express";
import { CommentClass, CommentPayloadType } from "../types/commentTypes.js";
import { User, UserQueryType } from "../models/User.js";
import { Types } from "mongoose";
import { Comment, CommentQueryType } from "../models/Comment.js";
import { dateFormatter } from "../utils/helpers.js";

export class CommentController {
  static async createComment(req: Request, res: ResponseType): AsyncReturnType {
    try {
      const { postId, content } = (req as ConfiguredRequest).data as {
        postId: string;
        content: string;
      };

      const { userId } = (req as ConfiguredRequest).accessTokenPayload;

      const existingUser: UserQueryType = await User.findById(userId);

      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const postCommentIsMadeOn: BlogQueryType = await Blog.findById(postId);
      if (!postCommentIsMadeOn)
        return res
          .status(404)
          .json({ success: false, msg: "Blog post was not found" });

      if (!postCommentIsMadeOn.isPublished)
        return res.status(400).json({
          success: false,
          msg: "Post cannot be commented on yet because it is not published",
        });

      const newComment = new CommentClass(
        existingUser._id as Types.ObjectId,
        0,
        content,
        postCommentIsMadeOn._id as Types.ObjectId
      );
      const storedComment: CommentQueryType = await Comment.create(newComment);

      await Blog.findByIdAndUpdate(postId, {
        $push: { comments: storedComment._id as Types.ObjectId },
      });

      return res.status(201).json({
        success: false,
        msg: `Comment created under blog post: ${postCommentIsMadeOn.title}`,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async getCommentsUnderAPost(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const { postId } = (req as ConfiguredRequest).data as { postId: string };

      const postToGetCommentsFrom: BlogQueryType = await Blog.findById(
        postId
      ).populate({
        path: "comments",
        model: "Comment",
        populate: {
          path: "sender",
          model: "User",
          select: "username avatar",
        },
        select: "sender content likes _id sentAt",
      });
      if (!postToGetCommentsFrom)
        return res
          .status(404)
          .json({ success: false, msg: "Post was not found" });

      if (!postToGetCommentsFrom.isPublished)
        return res.status(400).json({
          success: false,
          msg: "Comments are unavailable. Creator has not published post yet",
        });

      const typedComments: CommentPayloadType[] =
        postToGetCommentsFrom.comments as unknown as CommentPayloadType[];
      const postComments: CommentPayloadType[] = typedComments.map(
        (comment: CommentPayloadType) => {
          return {
            sender: {
              username: comment.sender.username,
              avatar: comment.sender.avatar,
            },
            content: comment.content,
            likes: comment.likes,
            _id: comment._id,
            sentAt: dateFormatter(comment.sentAt as Date),
          };
        }
      );
      return res.status(200).json({
        success: false,
        msg: `Comments under post: ${postToGetCommentsFrom.title} has been fetched successfully`,
        data: {
          comments: postComments,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async likeOrUnlikeComment(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const { userId } = (req as ConfiguredRequest).accessTokenPayload;
      const { commentId } = (req as ConfiguredRequest).data as {
        commentId: string;
      };

      const existingUser: UserQueryType = await User.findById(userId);
      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const commentToLike: CommentQueryType = await Comment.findById(commentId);
      if (!commentToLike)
        return res
          .status(400)
          .json({ success: false, msg: "Comment was not found" });

      if (commentToLike.sender.equals(existingUser._id as Types.ObjectId))
        return res
          .status(400)
          .json({ success: false, msg: "You cannot like your own comment" });
      if (commentToLike.likedBy.includes(existingUser._id as Types.ObjectId)) {
        await Comment.findByIdAndUpdate(commentId, {
          $inc: { likes: -1 },
          $pull: { likedBy: existingUser._id },
        });
        return res
          .status(200)
          .json({ success: true, msg: "Comment has been unliked" });
      }

      await Comment.findByIdAndUpdate(commentId, {
        $inc: { likes: 1 },
        $addToSet: { likedBy: existingUser._id },
      });

      return res
        .status(200)
        .json({ success: true, msg: "Comment has been liked" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async deleteComment(req: Request, res: ResponseType): AsyncReturnType {
    try {
      const { commentId } = (req as ConfiguredRequest).data as {
        commentId: string;
      };
      const { userId } = (req as ConfiguredRequest).accessTokenPayload;

      const existingUser: UserQueryType = await User.findById(userId);

      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const commentToDelete: CommentQueryType = await Comment.findById(
        commentId
      );

      if (!commentToDelete)
        return res
          .status(404)
          .json({ success: false, msg: "Comment was not found" });

      if (
        commentToDelete.sender.equals(existingUser._id as Types.ObjectId) ||
        existingUser.role === "admin"
      ) {
        const deletedComment: CommentQueryType =
          await Comment.findByIdAndDelete(commentId).populate({
            path: "sender",
            model: "User",
            select: "username",
          });

        return res.status(200).json({
          success: true,
          msg: `Comment from: ${
            (deletedComment as unknown as { sender: { username: string } })
              .sender.username
          } has been deleted. Deleted content: ${deletedComment?.content}`,
        });
      }
      return res.status(401).json({ success: false, msg: "Unauthorized" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async editCommentContent (req: Request, res: ResponseType): AsyncReturnType {
    try {
      const { newContent, commentId } = (req as ConfiguredRequest).data as { newContent: string, commentId: string }
      const { userId } = (req as ConfiguredRequest).accessTokenPayload

      const existingUser: UserQueryType = await User.findById(userId)
      if (!existingUser)
        return res.status(404).json({ success: false, msg: "Account was not found" })

      const commentToEdit: CommentQueryType = await Comment.findById(commentId)
      if (!commentToEdit)
        return res.status(404).json({ success: false, msg: "Comment was not found" })

      if (
        commentToEdit.sender.equals(existingUser._id as Types.ObjectId) || existingUser.role === "admin"
      ) {
        const updatedComment: CommentQueryType = await Comment.findByIdAndUpdate(commentId, {
          $set: { content: newContent }
        }, { new: true })
        return res.status(200).json({ success: true, msg: `Comment updated. Previous comment: ${commentToEdit.content}, updated comment: ${updatedComment?.content}` })
      } else {

        return res.status(401).json({ success: true, msg: "Unauthorized" })
      }
      } catch (err) {
      console.error(err)
      return res.status(500).json({ success: false, msg: "Server error" })
    }
  }
}
