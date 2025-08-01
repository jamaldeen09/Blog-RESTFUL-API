import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { NextFunction, RequestHandler, Request, Response } from "express";
import {
  matchedData,
  Result,
  ValidationError,
  validationResult,
} from "express-validator";
import {
  AccessTokenPayload,
  ConfiguredRequest,
  ConfiguredResponse,
  PasswordResetTokenPayload,
} from "../types/authTypes";
import otpGenerator from "otp-generator";

dotenv.config();

export const generateOTP = (): string => {
  const generatedOTP: string = otpGenerator.generate(6, {
    upperCaseAlphabets: false,
    specialChars: false,
    lowerCaseAlphabets: false,
    digits: true,
  });

  return generatedOTP;
};

export const createAccessToken = (id: string) => {
  return jwt.sign({ userId: id }, process.env.JWT_SECRET!, { expiresIn: "2d" });
};

export const validationMiddleware: RequestHandler = (
  req: Request,
  res: Response<ConfiguredResponse>,
  next: NextFunction
) => {
  const errors: Result<ValidationError> = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({
      success: false,
      msg: "Validation error occured",
      data: { errors: errors.array() },
    });

  (req as ConfiguredRequest).data = matchedData(req);
  next();
};

export const createPasswordResetToken = (accId: string): string => {
  return jwt.sign({ id: accId }, process.env.PASSWORD_RESET_TOKEN!, {
    expiresIn: "10m",
  });
};

export const validatePasswordResetToken: RequestHandler = async (
  req: Request,
  res: Response<ConfiguredResponse>,
  next: NextFunction
) => {
  try {
    const cookieWithResetToken = req.cookies.passwordResetToken;

    if (!cookieWithResetToken) {
      return res.status(401).json({
        success: false,
        msg: "Password reset token not found",
      });
    }
    const decoded = jwt.verify(
      cookieWithResetToken,
      process.env.PASSWORD_RESET_TOKEN!
    ) as PasswordResetTokenPayload;
    
    (req as ConfiguredRequest).passwordResetUser = { id: decoded.id };
    next();
  } catch (err: unknown) {
    if (err instanceof jwt.TokenExpiredError) {
      return res.status(403).json({
        success: false,
        msg: "Password reset token expired",
      });
    }

    if (err instanceof jwt.JsonWebTokenError) {
      return res.status(403).json({
        success: false,
        msg: "Invalid password reset token",
      });
    }

    return res.status(500).json({
      success: false,
      msg: "Error validating token",
    });
  }
};

export const verifyAccessToken: RequestHandler = async (
  req: Request,
  res: Response<ConfiguredResponse>,
  next: NextFunction
) => {
  try {
    const cookieWithAccessToken = req.cookies.accessToken;
    if (!cookieWithAccessToken)
      return res.status(401).json({ success: false, msg: "Access token was not found" })

    const decoded = jwt.verify(
      cookieWithAccessToken,
      process.env.JWT_SECRET!,
    ) as AccessTokenPayload

    (req as ConfiguredRequest).accessTokenUser = { userId: decoded.userId };
    next()
  } catch (err: unknown) {
    if (err instanceof jwt.TokenExpiredError) {
      return res.status(403).json({
        success: false,
        msg: "Access token expired",
      });
    }

    if (err instanceof jwt.JsonWebTokenError) {
      return res.status(403).json({
        success: false,
        msg: "Invalid access token",
      });
    }

    return res.status(500).json({
      success: false,
      msg: "Error validating token",
    });
  }
}
