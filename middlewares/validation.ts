import { body, ValidationChain } from "express-validator";

// Authentication

export const registerValidationChain: ValidationChain[] = [
  body("firstname")
    .notEmpty()
    .withMessage("Your firstname must be provided")
    .isString()
    .withMessage("firstname must be a string"),
  body("lastname")
    .notEmpty()
    .withMessage("Your lastname must be provided")
    .isString()
    .withMessage("lastname must be a string"),
  body("email")
    .notEmpty()
    .withMessage("An email address must be provided")
    .isEmail()
    .withMessage("Invalid email address"),
  body("password")
    .notEmpty()
    .withMessage("A password must be provided")
    .isString()
    .withMessage("Password provided must be a string")
    .isLength({ min: 5 })
    .withMessage("Password must be at least 5 characters"),
];

export const loginValidationChain: ValidationChain[] = [
  body("email")
    .notEmpty()
    .withMessage("An email address must be provided")
    .isEmail()
    .withMessage("Invalid email address"),
  body("password")
    .notEmpty()
    .withMessage("A password must be provided")
    .isString()
    .isLength({ min: 5 })
    .withMessage("Password must be at least 5 characters"),
];

export const forgotPasswordValidationChain: ValidationChain = body("email")
  .notEmpty()
  .withMessage("An email address must be provided")
  .isEmail()
  .withMessage("Invalid email address");

export const otpValidationChain: ValidationChain = body("otp")
  .notEmpty()
  .withMessage("An otp must be provided")
  .isString()
  .withMessage("Otp provided must be a string");

export const newPasswordValidationChain: ValidationChain = body("newPassword")
  .notEmpty()
  .withMessage("A password must be provided")
  .isString()
  .withMessage("Password provided must be a string")
  .isLength({ min: 5 })
  .withMessage("Password must be at least 5 characters");

// Project Service
export const projectFieldsValidationChain: ValidationChain[] = [
  body("title")
    .notEmpty()
    .withMessage("A title must be provided")
    .isLength({ min: 2 })
    .withMessage("Title provided must be at least 2 characters")
    .isString()
    .withMessage("Title provided must be a string"),
  body("description")
    .notEmpty()
    .withMessage("A description must be provided")
    .isLength({ min: 2 })
    .withMessage("Description provided must be at least 2 characters")
    .isString()
    .withMessage("Description provided must be a string"),
];

export const addMemberValidationChain: ValidationChain[] = [
  body("memberId")
    .notEmpty()
    .withMessage("Id of the member being added must be provided")
    .isString()
    .withMessage("Id of the member being added must be a string"),
  body("projectId")
    .notEmpty()
    .withMessage("Id of the project member is being added to must be provided")
    .isString()
    .withMessage("Id of the project member is being added must to be a string"),
];

// task service
export const createTaskValidationChain: ValidationChain[] = [
  body("appointeeId")
    .notEmpty()
    .withMessage("Appointee id must be provided")
    .isString()
    .withMessage("Appointee id must be a string"),
  body("projectId")
    .notEmpty()
    .withMessage("Project id must be provided")
    .isString()
    .withMessage("Project id must be a string"),
  body("taskInfo.title")
    .notEmpty()
    .withMessage("Title is required")
    .isString()
    .withMessage("Title must be a string")
    .isLength({ max: 100 })
    .withMessage("Title cannot exceed 100 characters"),

  body("taskInfo.description")
    .optional()
    .isString()
    .withMessage("Description must be a string")
    .isLength({ max: 500 })
    .withMessage("Description cannot exceed 500 characters"),
];

export const updateTaskStatusValidationChain: ValidationChain[] = [
  body("taskId")
    .notEmpty()
    .withMessage("taskId must be provided")
    .isString()
    .withMessage("taskId provided must be of the string data type"),
  body("newStatus")
    .notEmpty()
    .withMessage("newStatus must be provided")
    .isString()
    .withMessage("newStatus provided must be of the string data type"),
];

export const taskFetchValidationChain: ValidationChain = body("projectId")
  .notEmpty()
  .withMessage("Project id must be provided")
  .isString()
  .withMessage("Project id must be a string");
