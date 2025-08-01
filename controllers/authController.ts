import {
  createAccessToken,
  createPasswordResetToken,
  generateOTP,
} from "./../middlewares/authMiddleware.js";
import { IUser, User, UserQueryType } from "../models/User.js";
import {
  authReturnType,
  ConfiguredRequest,
  ConfiguredResponse,
  LoginDetailsType,
  PasswordResetTokenPayload,
  UserClass,
  validatorReturnType,
} from "./../types/authTypes.js";
import { Request, Response } from "express";
import nodemailer from "nodemailer";
import SMTPTransport from "nodemailer/lib/smtp-transport/index.js";
import dotenv from "dotenv";
import { hashSync } from "bcrypt";
import { Types } from 'mongoose';

dotenv.config();

// register
export class AuthService {
  static async register(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as UserClass;
      const { firstname, lastname, email, password } = reqData;

      // check if users account already exsists
      const existingAcc: UserQueryType = await User.findOne({ email });
      if (existingAcc)
        return res
          .status(400)
          .json({ success: false, msg: "Account already exists" });

      const newUser = new UserClass(firstname, lastname, email, password, []);
      const detailsValidation: validatorReturnType =
        newUser.fallbackValidator();

      if (!detailsValidation.isValid)
        return res.status(400).json({
          success: false,
          msg: "Validation error",
          data: { errors: detailsValidation.errors },
        });

      const detailsPayload: IUser = {
        fullName: newUser.fullName,
        email: newUser.email,
        password: newUser.usersPassword,
        projects: newUser.projects,
      };

      const registeredUser: UserQueryType = await User.create(detailsPayload);

      const userId = registeredUser._id as string;
      const accessToken: string = createAccessToken(userId.toString());

      res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
        maxAge: 2 * 24 * 60 * 60 * 1000,
      });

      return res.status(201).json({
        success: true,
        msg: "Account created",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server Error",
      });
    }
  }

  static async login(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as LoginDetailsType;
      const { email, password } = reqData;

      const existingAccount: UserQueryType = await User.findByEmail(email);
      if (!existingAccount)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const isValidCredentials: boolean =
        await existingAccount.comparePasswords(password);

      if (!isValidCredentials)
        return res
          .status(400)
          .json({ success: false, msg: "Invalid credentials" });

      const userId: string = existingAccount._id as string;
      const accessToken = createAccessToken(userId.toString());

      res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
        maxAge: 2 * 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        success: true,
        msg: "Login successfull",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        msg: "Server error",
      });
    }
  }

  static async forgotPassword(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as { email: string };
      const { email } = reqData;

      // check if users account exists
      const existingAcc: UserQueryType = await User.findByEmail(email);
      if (!existingAcc)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      const transporter: nodemailer.Transporter<
        SMTPTransport.SentMessageInfo,
        SMTPTransport.Options
      > = nodemailer.createTransport({
        host: "smtp.mail.yahoo.com",
        port: 465,
        secure: true,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.YAHOO_APP_PASSWORD,
        },
      });

      const generatedOtp: string = generateOTP();
      const userId: string = existingAcc._id as string;
      const passwordResetToken: string = createPasswordResetToken(userId);

      await transporter.sendMail({
        from: `"AppName" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Password Reset OTP",
        text: `Your OTP is: ${generatedOtp}`,
        html: `<div class="height:40vh;display:flex;justify-content:center;align-items:center;font-size:1.1rem;font-weight:bold">
                <h1>${generatedOtp}</h1>
            </div>`,
      });
      // adjust html to your desire

      await User.findOneAndUpdate(
        { email },
        {
          $set: { otp: generatedOtp },
        }
      );

      res.cookie("passwordResetToken", passwordResetToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
        maxAge: 10 * 60 * 1000,
      });

      return res.status(200).json({
        success: true,
        msg: "If your account exists, an otp has been sent to you",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async validateOtp(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const passwordResetToken: PasswordResetTokenPayload = (
        req as ConfiguredRequest
      ).passwordResetUser;

      const otpContainer = (req as ConfiguredRequest).data as { otp: string };
      const { id } = passwordResetToken;
      const { otp } = otpContainer;

      const existingAcc: UserQueryType = await User.findById(id);
      if (!existingAcc)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      if (!otp)
        return res
          .status(400)
          .json({ success: false, msg: "Otp was not provided" });

      const storedOtp: string = existingAcc?.otp as string;
      const otpComparison: boolean = storedOtp === otp;

      if (!otpComparison)
        return res.status(400).json({ success: false, msg: "Invalid otp" });

      return res.status(200).json({ success: true, msg: "Otp validated" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async changePassword(
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const reqData = (req as ConfiguredRequest).data as {
        newPassword: string;
      };
      const tokenPayload = (req as ConfiguredRequest).accessTokenUser;
      const { newPassword } = reqData;
      const { userId } = tokenPayload;
      const hashedNewPassword: string = hashSync(newPassword, 12);

      const existingAcc: UserQueryType = await User.findByIdAndUpdate(
        userId,
        {
          $set: { password: hashedNewPassword, otp: null },
        },
        { new: true }
      );

      if (!existingAcc)
        return res
          .status(404)
          .json({ success: false, msg: "Account was not found" });

      return res.status(200).json({
        success: true,
        msg: "Password reset successfull",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }

  static async getUsersinformation (
    req: Request,
    res: Response<ConfiguredResponse>
  ): authReturnType {
    try {
      const tokenWithPaylod = (req as ConfiguredRequest).accessTokenUser
      const { userId } = tokenWithPaylod

      const existingAccount: UserQueryType = await User.findById(userId).populate({
        path: "projects",
        model: "Project",
        populate: [
          {
            path: "members",
            model: "User",
            select: "fullName",
          },
          {
            path: "owner",
            model: "User",
            select: "fullName"
          },
          {
            path: "tasks",
            model: "Task"
          }
        ]
      })
      if (!existingAccount)
        return res.status(404).json({ success: false, msg: "Account was not found" })


      const detailsPayload: {
        fullName: string,
        email: string,
        projects: {
          title: string,
          description: string,
          members: string[],
        } | Types.ObjectId[]
      } = {
        fullName: existingAccount.fullName,
        email: existingAccount.email,
        projects: existingAccount.projects
      }

      return res.status(200).json({ success: false, msg: "Information fetch successful", data: {...detailsPayload} })
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }
}
