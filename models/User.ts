import mongoose, { Schema, Document, Model, Types } from "mongoose";
import bcrypt from "bcrypt"

export interface IUser {
  username: string;
  email: string;
  password: string;
  avatar: string;
  likedPosts: Types.ObjectId[],
  role: "user" | "admin";
}

interface IUserInstanceMethods extends Document {
  comparePasswords(rawPassword: string): Promise<boolean>;
}
type UserDocument = IUser & Document & IUserInstanceMethods;

export type UserQueryType = UserDocument | null;

interface UserModel extends Model<UserDocument, {}, IUserInstanceMethods> {
  findByEmail(email: string): Promise<UserDocument>;
}

const userSchema = new Schema<IUser, UserModel, IUserInstanceMethods>({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatar: { type: String, default: "https://img.freepik.com/premium-vector/default-avatar-profile-icon-social-media-user-image-gray-avatar-icon-blank-profile-silhouette-vector-illustration_561158-3407.jpg" },
  likedPosts: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Blog" }], default: [] },
  role: { type: String, enum: ["user", "admin"], default: "user" },
});

userSchema.statics.findByEmail = async function (
  this: UserModel,
  email: string
): Promise<UserDocument | null>{
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  if (!emailRegex.test(email)) throw new Error("Invalid email address");

  const foundUser: UserQueryType = await this.findOne({ email });
  return foundUser;
};

userSchema.methods.comparePasswords = async function (this: UserDocument, rawPassword: string): Promise<boolean> {
  return await bcrypt.compare(rawPassword, this.password)
}

export const User = mongoose.model<IUser, UserModel>("User", userSchema);
