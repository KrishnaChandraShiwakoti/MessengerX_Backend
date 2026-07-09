import mongoose, { Schema } from "mongoose";
import { UserType } from "../types/user.type";
import { string } from "zod";

export interface IUser extends UserType, Document {
  _id: mongoose.Types.ObjectId;
}

const UserModalSchema: Schema = new Schema<IUser>({
  fullName: { type: String, required: true },
  phoneNumber: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  profilePicture: { type: String, optional: true },
  status: { type: String, enum: ["online", "offline"], default: "online" },
  lastSeen: { type: Date, default: new Date() },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  publicKey: { type: String, optional: true },
});

export default mongoose.model<IUser>("User", UserModalSchema);
