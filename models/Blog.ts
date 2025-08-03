import mongoose, { Document, Schema, Model, Types } from "mongoose";
import { dateFormatter } from "../utils/helpers.js";


export interface IBlog {
  title: string;
  content: string;
  thumbnail: string;
  author: Types.ObjectId;
  tags: string[];
  isPublished: boolean;
  createdAt: Date;
  likes: number;
  comments: Types.ObjectId[];
  likedBy: Types.ObjectId[];
}

interface IBlogInstanceMethods extends Document {
  getBlogMetrics(): {
    totalLikes: number;
    totalComments: number;
    dateCreated: string;
  };
}

type BlogDocument = Document & IBlog & IBlogInstanceMethods;
type BlogModel = Model<IBlog, {}, IBlogInstanceMethods>;
export type BlogQueryType = BlogDocument | null;
const blogSchema = new Schema<IBlog, BlogModel, IBlogInstanceMethods>({
  title: { type: String, required: true },
  content: { type: String, required: true },
  thumbnail: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  tags: { type: [String], required: true },
  isPublished: { type: Boolean, default: false },
  likes: { type: Number, default: 0 },
  comments: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment" }],
    default: [],
  },
  likedBy: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    default: [],
  },
  createdAt: { type: Date, default: Date.now },
});

blogSchema.methods.getBlogMetrics = function (this: BlogDocument): {
  totalLikes: number;
  totalComments: number;
  dateCreated: string;
} {
  return {
    totalLikes: this.likes,
    totalComments: this.comments.length,
    dateCreated: dateFormatter(this.createdAt),
  };
};


export const Blog = mongoose.model<IBlog, BlogModel>("Blog", blogSchema);
