import { Response } from "express";
import { body, query, ValidationChain } from "express-validator";
import { ValidationReturnType } from "../types/authTypes.js";

export const createValidation = (
  validationPurpose:
    | "register"
    | "login"
    | "blogPost"
    | "blogPostLike"
    | "comment"
    | "commentLike"
    | "commentEdit"
): ValidationChain | ValidationChain[] => {
  if (validationPurpose === "register")
    return [
      body("username")
        .notEmpty()
        .withMessage("A username must be provided")
        .isString()
        .withMessage("Username provided must be a string"),
      body("email")
        .notEmpty()
        .withMessage("An email address must be provided")
        .isEmail()
        .withMessage("Invalid email address"),
      body("password")
        .notEmpty()
        .withMessage("A password must be provided")
        .isString()
        .withMessage("Password provided must be a string"),
    ];
  if (validationPurpose === "login")
    return [
      body("email")
        .notEmpty()
        .withMessage("An email address must be provided")
        .isEmail()
        .withMessage("Invalid email address"),
      body("password")
        .notEmpty()
        .withMessage("A password must be provided")
        .isString()
        .withMessage("Password provided must be a string"),
    ];

  if (validationPurpose === "blogPost")
    return [
      body("title")
        .notEmpty()
        .withMessage("A title must be provided")
        .isString()
        .withMessage("Title must be a string"),
      body("content")
        .notEmpty()
        .withMessage("Content must be provided")
        .isString()
        .withMessage("Content must be a string"),
      body("tags")
        .notEmpty()
        .withMessage("Tags are required")
        .isString()
        .withMessage("Tags must be a string")
        .custom((tags) => {
          const tagsArray = tags.split(",").map((tag: string) => tag.trim());
          if (tagsArray.length === 0)
            throw new Error("At least one tag is required");
          return true;
        }),
    ];

  if (validationPurpose === "blogPostLike")
    return body("postId")
      .notEmpty()
      .withMessage("A post id must be provided")
      .isString()
      .withMessage("Post id must be a string");

  if (validationPurpose === "comment")
    return [
      body("postId")
        .notEmpty()
        .withMessage("A post id must be provided")
        .isString()
        .withMessage("Post id must be a string"),
      body("content")
        .notEmpty()
        .withMessage("Content must be provided")
        .isString()
        .withMessage("Content must be a string")
        .isLength({ min: 1, max: 150 })
        .withMessage(
          "Comment must be at least 1 character and at most 150 characters"
        ),
    ];
  if (validationPurpose === "commentLike")
    return body("commentId")
      .notEmpty()
      .withMessage("A comment id must be provided")
      .isString()
      .withMessage("Comment id must be a string");

  if (validationPurpose === "commentEdit")
    return [
      body("commentId")
        .notEmpty()
        .withMessage("A comment id must be provided")
        .isString()
        .withMessage("Comment id must be a string"),
      body("newContent")
        .notEmpty()
        .withMessage("Content must be provided to edit a comment")
        .isString()
        .withMessage("Comment content must be a string")
        .isLength({ min: 1, max: 150 })
        .withMessage(
          "Content must be at least 1 character and at most 150 characters"
        ),
    ];
  return [];
};

export const setCookie = (
  res: Response,
  cookieAge: number,
  value: string,
  valueName: string
): void => {
  res.cookie(valueName, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    maxAge: cookieAge,
  });
};

export const fallBackValidationPayloadReturner = (
  validity: boolean,
  errors: string[]
): ValidationReturnType => {
  return { msg: "Validation Error", isValid: validity, errors };
};

export const dateFormatter = (originalDate: Date): string => {
  const timestamp = originalDate;
  const date = new Date(timestamp);

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);

  return formattedDate;
};
