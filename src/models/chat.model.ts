import mongoose, { Document, Schema } from "mongoose";
import { ChatType } from "../types/chat.type";

export interface IChat
  extends Omit<ChatType, "createdBy">,
    Document {
  _id: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
}

const ChatModelSchema: Schema = new Schema<IChat>(
  {
    type: { type: String, enum: ["direct", "group"], required: true },
    members: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    name: { type: String, optional: true },
    groupIcon: { type: String, optional: true },
    description: { type: String, optional: true },
    admins: [{ type: Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

ChatModelSchema.index({ members: 1 });

export default mongoose.model<IChat>("Chat", ChatModelSchema);
