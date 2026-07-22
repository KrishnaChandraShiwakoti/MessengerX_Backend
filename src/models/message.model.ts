import mongoose, { Document, Schema } from "mongoose";
import { MessageType } from "../types/message.type";

export interface IMessage
  extends Omit<MessageType, "chatId" | "sender" | "replyTo">,
    Document {
  _id: mongoose.Types.ObjectId;
  chatId: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  replyTo?: mongoose.Types.ObjectId;
}

const EncryptedPayloadModelSchema = new Schema(
  {
    ciphertext: { type: String, required: true },
    nonce: { type: String, required: true },
  },
  { _id: false },
);

const MessageKeyModelSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    encryptedKey: { type: String, required: true },
    nonce: { type: String, required: true },
  },
  { _id: false },
);

const AttachmentModelSchema = new Schema(
  {
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    fileNonce: { type: String, required: true },
    fileName: { type: String, optional: true },
  },
  { _id: false },
);

const ReceiptModelSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, required: true },
  },
  { _id: false },
);

const CallLogModelSchema = new Schema(
  {
    callType: { type: String, enum: ["audio", "video"], required: true },
    status: {
      type: String,
      enum: [
        "ringing",
        "completed",
        "missed",
        "declined",
        "cancelled",
        "no_answer",
      ],
      required: true,
    },
    durationSec: { type: Number, optional: true },
  },
  { _id: false },
);

const MessageModelSchema: Schema = new Schema<IMessage>(
  {
    chatId: { type: Schema.Types.ObjectId, ref: "Chat", required: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["text", "image", "video", "audio", "file", "call"],
      default: "text",
    },
    content: { type: EncryptedPayloadModelSchema, optional: true },
    attachment: { type: AttachmentModelSchema, optional: true },
    call: { type: CallLogModelSchema, optional: true },
    algo: { type: String, default: "box.v1" },
    // Call-log messages carry no E2E-wrapped keys (nothing to decrypt);
    // real client-sent messages are still gated by SendMessageDTO's
    // `.min(1)`, so this relaxation only permits the server-internal
    // call-log write path, not client-facing messages.
    keys: { type: [MessageKeyModelSchema], required: false, default: [] },
    replyTo: { type: Schema.Types.ObjectId, ref: "Message" },
    deliveredTo: { type: [ReceiptModelSchema], default: [] },
    readBy: { type: [ReceiptModelSchema], default: [] },
    deletedFor: [{ type: Schema.Types.ObjectId, ref: "User" }],
    edited: { type: Boolean, default: false },
    editedAt: { type: Date, optional: true },
  },
  { timestamps: true },
);

MessageModelSchema.index({ chatId: 1, createdAt: -1 });

export default mongoose.model<IMessage>("Message", MessageModelSchema);
