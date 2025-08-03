import { Types } from "mongoose";
import { IBlog } from "../models/Blog.js";
import { ValidationReturnType } from "./authTypes.js";
import { fallBackValidationPayloadReturner } from "../utils/helpers.js";

export interface PopulatedBlogPost {
  _id: string;
  title: string;
  content: string;
  thumbnail: string;
  author: {
    username: string;
    avatar: string;
  };
  tags: string[];
  isPublished: boolean;
  createdAt: Date;
  likes: number;
  comments: {
    sender: {
      username: string;
      avatar: string;
    };
    likes: number;
    content: string;
    sentAt: Date;
    _id: string;
    likedBy: {
      username: string;
      avatar: string;
    }[];
  }[];
  likedBy: {
    username: string;
    avatar: string;
  }[];
}

export interface ConfiguredPopulatedBlogPost {
  _id: string;
  title: string;
  content: string;
  thumbnail: string;
  author: {
    username: string;
    avatar: string;
  };
  tags: string[];
  isPublished: boolean;
  createdAt: string;
  likes: number;
  comments: {
    sender: {
      username: string;
      avatar: string;
    };
    likes: number;
    content: string;
    _id: string;
    likedBy: {
      username: string;
      avatar: string;
    }[];
  }[];
  likedBy: {
    username: string;
    avatar: string;
  }[];
}

export class BlogClass implements IBlog {
  constructor(
    public title: string,
    public content: string,
    public thumbnail: string,
    public author: Types.ObjectId,
    public tags: string[],
    public isPublished: boolean = false,
    public createdAt: Date = new Date(),
    public likes: number = 0,
    public comments: Types.ObjectId[] = [],
    public likedBy: Types.ObjectId[] = [],
  ) {}

  validateFields (): ValidationReturnType {
    let errors: string[] = [];

    if ((!this.title || !this.content || !this.thumbnail) || (typeof this.title !== "string" || typeof this.content !== "string" || typeof this.thumbnail !== "string")) {
        errors.push("- A title, content and thumbnail must be provided \n - Provided title, content, thumbnail must be a string")
        return fallBackValidationPayloadReturner(false, errors)
    }

    return  fallBackValidationPayloadReturner(true, [])
  }
}
