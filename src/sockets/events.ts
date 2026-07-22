import { getIO, userRoom, chatRoom } from "./io";
import { IChat } from "../models/chat.model";
import { IMessage } from "../models/message.model";

export const emitChatNew = (chat: IChat, targetUserIds?: string[]) => {
  const members = targetUserIds ?? chat.members.map((m: any) => (m?._id ?? m).toString());
  members.forEach((userId) => {
    getIO().to(userRoom(userId)).emit("chat:new", chat);
  });
};

export const emitChatUpdated = (chat: IChat) => {
  getIO().to(chatRoom(chat._id.toString())).emit("chat:updated", chat);
};

export const emitChatRemoved = (userId: string, chatId: string) => {
  getIO().to(userRoom(userId)).emit("chat:removed", { chatId });
};

export const emitMessageNew = (message: IMessage) => {
  getIO().to(chatRoom(message.chatId.toString())).emit("message:new", message);
};

// A previously-created message mutated in place (currently: a call-log
// entry moving from "ringing" to its terminal status) - distinct from
// message:new so a real-time listener can upsert-by-id instead of
// appending a duplicate bubble.
export const emitMessageUpdated = (message: IMessage) => {
  getIO()
    .to(chatRoom(message.chatId.toString()))
    .emit("message:updated", message);
};

export const emitMessageRead = (payload: {
  chatId: string;
  messageIds: string[];
  userId: string;
}) => {
  getIO().to(chatRoom(payload.chatId)).emit("message:read", payload);
};

export const emitMessageDeleted = (payload: {
  messageId: string;
  chatId: string;
  forEveryone: boolean;
  userId: string;
}) => {
  getIO().to(chatRoom(payload.chatId)).emit("message:deleted", payload);
};
