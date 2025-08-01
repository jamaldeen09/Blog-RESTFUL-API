import mongoose, { Document, Model, Schema, Types } from "mongoose";
import bcrypt from "bcrypt";

export interface IUser {
  fullName: string;
  email: string;
  password: string;
  projects: Types.ObjectId[];
  otp?: string | null;
}

interface IUserInstanceMethods {
  comparePasswords(rawPassword: string): Promise<boolean>;
}

type UserDocument = Document & IUser & IUserInstanceMethods;

interface UserModel extends Model<UserDocument, {}, IUserInstanceMethods> {
  findByEmail(email: string): Promise<UserDocument | null>;
}

const userSchema = new Schema<IUser, UserModel, IUserInstanceMethods>({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  otp: { type: String, default: null },
  projects: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Project" }],
    default: [],
  },
});

userSchema.methods.comparePasswords = async function (
  this: UserDocument,
  rawPassword: string
): Promise<boolean> {
  return await bcrypt.compare(rawPassword, this.password);
};

userSchema.statics.findByEmail = async function (
  this: UserModel,
  email: string
): Promise<UserDocument | null> {
  const emailRegex: RegExp =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  if (!emailRegex.test(email)) throw new Error("Invalid email address");

  const existingAccount: UserQueryType = await User.findOne({ email });
  return existingAccount;
};

export type UserQueryType = UserDocument | null;
export const User = mongoose.model<IUser, UserModel>("User", userSchema);
