import { Request } from "express";
import {
  AsyncReturnType,
  ConfiguredRequest,
  ResponseType,
  UserClass,
  ValidationReturnType,
} from "../types/authTypes.js";
import { IUser, User, UserQueryType } from "../models/User.js";
import { dateFormatter, setCookie } from "../utils/helpers.js";
import { createAccessToken } from "../middlewares/authMiddlewares.js";
import { IBlog } from "../models/Blog.js";
import {
  ConfiguredPopulatedBlogPost,
  PopulatedBlogPost,
} from "../types/blogTypes.js";

export class AuthController {
  static async userRegistration(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as Omit<IUser, "role">;
      const { username, email, password } = reqData;

      const existingUser: UserQueryType = await User.findByEmail(email);
      if (existingUser)
        return res
          .status(400)
          .json({ success: false, msg: "Account already exists" });

      const newUser: UserClass = new UserClass(username, email, password);
      const validatedDetails: ValidationReturnType = newUser.validateDetails();

      if (!validatedDetails.isValid)
        return res.status(400).json({
          success: false,
          msg: "Validation error",
          data: { errors: validatedDetails.errors },
        });

      const userPayload: Omit<IUser, "role" | "avatar" | "likedPosts"> = {
        username: newUser.username,
        password: newUser.usersPassword,
        email: newUser.email,
      };

      const createdAcc: UserQueryType = await User.create(userPayload);
      const userId: string = createdAcc._id as string;
      const accessToken: string = createAccessToken(userId);

      setCookie(res, 2 * 24 * 60 * 60 * 1000, accessToken, "accessToken");
      return res.status(201).json({
        success: true,
        msg: "Account created",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async adminRegistration(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as Omit<IUser, "role">;
      const { username, email, password } = reqData;

      const existingUser: UserQueryType = await User.findByEmail(email);
      if (existingUser)
        return res
          .status(400)
          .json({ success: false, msg: "Account already exists" });

      const newUser: UserClass = new UserClass(
        username,
        email,
        password,
        "admin"
      );
      const validatedDetails: ValidationReturnType = newUser.validateDetails();

      if (!validatedDetails.isValid)
        return res.status(400).json({
          success: false,
          msg: "Validation error",
          data: { errors: validatedDetails.errors },
        });

      const detailsPayload: Omit<IUser, "role" | "avatar" | "likedPosts"> = {
        username: newUser.username,
        password: newUser.usersPassword,
        email: newUser.email,
      };
      const createdAcc: UserQueryType = await User.create(detailsPayload);
      const userId: string = createdAcc._id as string;
      const accessToken: string = createAccessToken(userId);

      setCookie(res, 2 * 24 * 60 * 60 * 1000, accessToken, "accessToken");
      return res.status(201).json({
        success: true,
        msg: "Account created",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async login(req: Request, res: ResponseType): AsyncReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as Omit<
        IUser,
        "username" | "role"
      >;
      const { email, password } = reqData;

      const existingUser: UserQueryType = await User.findByEmail(email);
      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      // validate credentials
      const isValidCredentials: boolean = await existingUser.comparePasswords(
        password
      );

      if (!isValidCredentials)
        return res
          .status(400)
          .json({ success: false, msg: "Invalid credentials" });

      const userId: string = existingUser._id as string;
      const accessToken: string = createAccessToken(userId);

      setCookie(res, 2 * 24 * 60 * 60 * 1000, accessToken, "accessToken");
      return res.status(200).json({ success: true, msg: "Login successfull" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async logout(req: Request, res: ResponseType): AsyncReturnType {
    try {
      const tokenPayload = (req as ConfiguredRequest).accessTokenPayload;
      const { userId } = tokenPayload;

      if (!userId)
        return res
          .status(401)
          .json({ success: false, msg: "Unauthorized Access" });

      res.clearCookie("accessToken");
      return res.status(200).json({ success: true, msg: "Logout successfull" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async getUsersInformation(
    req: Request,
    res: ResponseType
  ): AsyncReturnType {
    try {
      const tokenPayload = (req as ConfiguredRequest).accessTokenPayload;
      const { userId } = tokenPayload;
      const existingUser: UserQueryType = await User.findById(userId).populate({
        path: "likedPosts",
        model: "Blog",
        populate: [
          {
            path: "author",
            model: "User",
            select: "avatar username",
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
            select: "sender likes content sentAt likedBy",
          },
          {
            path: "likedBy",
            model: "User",
            select: "username avatar",
          },
        ],
      });

      if (!existingUser)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const typedPosts: PopulatedBlogPost[] = existingUser.likedPosts.map(
        (post: unknown): PopulatedBlogPost => post as PopulatedBlogPost
      );

      const finalPostPayload: ConfiguredPopulatedBlogPost[] = typedPosts.map(
        (post: PopulatedBlogPost) => {
          return {
            _id: post._id,
            title: post.title,
            content: post.content,
            thumbnail: post.thumbnail,
            author: post.author,
            tags: post.tags,
            isPublished: post.isPublished,
            createdAt: dateFormatter(post.createdAt),
            likes: post.likes,
            comments: post.comments.map((comment) => {
              return {
                sender: comment.sender,
                likes: comment.likes,
                content: comment.content,
                sentAt: dateFormatter(comment.sentAt),
                _id: comment._id,
                likedBy: comment.likedBy.map((like) => {
                  return {
                    username: like.username,
                    avatar: like.avatar,
                  };
                }),
              };
            }),
            likedBy: post.likedBy,
          };
        }
      );

      const userPayload: {
        username: string;
        role: "admin" | "user";
        avatar: string;
        likedPosts: ConfiguredPopulatedBlogPost[];
      } = {
        username: existingUser.username,
        role: existingUser.role,
        avatar: existingUser.avatar,
        likedPosts: finalPostPayload,
      };

      return res.status(200).json({
        success: true,
        msg: "Information fetch successfull",
        data: { ...userPayload },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }
}
