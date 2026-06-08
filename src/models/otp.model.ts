import mongoose, { Schema } from "mongoose";
import { OtpType } from "../types/otp.type";

export interface IOtp extends OtpType, Document {
  _id: mongoose.Types.ObjectId;
}

const OtpModalSchema: Schema = new Schema<IOtp>({
  phoneNumber: { type: String, required: true, unique: true },
  otp: { type: String, required: true },
  createdAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
});

export default mongoose.model<IOtp>("Otp", OtpModalSchema);
