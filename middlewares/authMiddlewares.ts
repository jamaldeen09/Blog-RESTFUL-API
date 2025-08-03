import { NextFunction, RequestHandler, Request } from "express";
import { AccessTokenPayload, ConfiguredRequest, ResponseType } from "../types/authTypes";
import {
  matchedData,
  Result,
  ValidationError,
  validationResult,
} from "express-validator";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

export const validationMiddleware: RequestHandler = (
  req: Request,
  res: ResponseType,
  next: NextFunction
): ResponseType | void => {
  const errors: Result<ValidationError> = validationResult(req);
  if (!errors.isEmpty())
    return res
      .status(400)
      .json({
        success: false,
        msg: "Validation error",
        data: { errors: errors.array() },
      });

  (req as ConfiguredRequest).data = matchedData(req);
  next();
};

export const createAccessToken = (id: string) => {
  return jwt.sign({ userId: id }, process.env.JWT_SECRET!, { expiresIn: "2d" });
};

export const verifyAccessToken: RequestHandler = async (
  req: Request,
  res: ResponseType,
  next: NextFunction
) => {
  try {
    const tokenExtractedFromCookie = req.cookies.accessToken;
    if (!tokenExtractedFromCookie)
      return res
        .status(401)
        .json({ success: false, msg: "Unauthorized Access" });

    const decoded = jwt.verify(
      tokenExtractedFromCookie,
      process.env.JWT_SECRET!
    ) as AccessTokenPayload;

    (req as ConfiguredRequest).accessTokenPayload = decoded;
    next()
  } catch (err: unknown) {
    if (err instanceof jwt.TokenExpiredError) {
      console.error(err);
      return res
        .status(401)
        .json({ success: false, msg: "Unauthorized access" });
    } else if (err instanceof jwt.JsonWebTokenError) {
      console.error(err);
      return res.status(403).json({ success: false, msg: "Invalid token" });
    } else {
      console.error(err);
      return res.status(500).json({ success: false, msg: "Server error" });
    }
  }
};
