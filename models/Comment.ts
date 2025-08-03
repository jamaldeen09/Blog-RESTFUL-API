import mongoose, { Document, Schema, Model, Types } from "mongoose";


export interface IComment {
  sender: Types.ObjectId;
  likes: number;
  content: string;
  blogPost: Types.ObjectId;
  sentAt: Date;
  likedBy: Types.ObjectId[]
}
export interface CommentPayload {
  sender: unknown;
  likes: number;
  content: string;
  sentAt: string;
  likedBy: Types.ObjectId[]
}

type CommentDocument = IComment & Document;
type CommentModel = Model<CommentDocument, {}, {}>;

export type CommentQueryType = CommentDocument | null

const commentSchema = new Schema<
  IComment,
  CommentModel,
  {}
>({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  likes: { type: Number, default: 0 },
  content: { type: String, required: true },
  blogPost: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Blog",
    required: true,
  },
  likedBy: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    default: [],
  },
  sentAt: { type: Date, default: Date.now },
});


export const Comment = mongoose.model<IComment, CommentModel>(
  "Comment",
  commentSchema
);
