import { ValidationReturnType } from "./authTypes";
import { Types } from "mongoose";
import { IComment } from "./../models/Comment.js";

export class CommentClass implements IComment {
  constructor(
    public sender: Types.ObjectId,

    public likes: number = 0,
    public content: string,
    public blogPost: Types.ObjectId,
    public sentAt: Date = new Date(),
    public likedBy: Types.ObjectId[] = []
  ) {}

  commentValidator(): ValidationReturnType {
    const errors: string[] = [];
    if (!this.content || this.content.length > 150) {
      errors.push(
        "- Content is needed for a comment \n - Content must be at least 150 chracters"
      );
      return { msg: "Validation Errors", isValid: false, errors };
    }
    return { msg: "", isValid: true, errors: [] };
  }
}

export interface CommentPayloadType {
  sender: { username: string; avatar: string };
  content: string;
  likes: number;
  _id: string;
  sentAt: string | Date;
}
