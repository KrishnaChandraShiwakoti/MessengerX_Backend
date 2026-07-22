import Message, { IMessage } from "../models/message.model";
import Chat from "../models/chat.model";

export interface IMessageRepository {
  create(message: Partial<IMessage>): Promise<IMessage>;
  findById(id: string): Promise<IMessage | null>;
  findByChat(
    chatId: string,
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ data: IMessage[]; total: number }>;
  findCallsForUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ data: IMessage[]; total: number }>;
  findLastMessageForChat(chatId: string): Promise<IMessage | null>;
  updateCallLog(
    id: string,
    call: { status: string; durationSec?: number },
  ): Promise<IMessage | null>;
  countUnread(chatId: string, userId: string): Promise<number>;
  markAsRead(
    messageIds: string[],
    userId: string,
  ): Promise<void>;
  softDeleteForUser(id: string, userId: string): Promise<IMessage | null>;
  deleteForEveryone(id: string): Promise<boolean>;
}

export class MessageRepository implements IMessageRepository {
  async create(message: Partial<IMessage>): Promise<IMessage> {
    const createdMessage = await Message.create(message);
    return createdMessage.populate("sender", "fullName profilePicture publicKey");
  }
  async findById(id: string): Promise<IMessage | null> {
    const foundMessage = await Message.findById(id);
    return foundMessage;
  }
  async findByChat(
    chatId: string,
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ data: IMessage[]; total: number }> {
    const query = { chatId, deletedFor: { $ne: userId } };
    const total = await Message.countDocuments(query);
    const data = await Message.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    return { data, total };
  }
  async findCallsForUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ data: IMessage[]; total: number }> {
    const chatIds = await Chat.find({ members: userId }).distinct("_id");
    const query = {
      chatId: { $in: chatIds },
      type: "call" as const,
      deletedFor: { $ne: userId },
    };
    const total = await Message.countDocuments(query);
    const data = await Message.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({
        path: "chatId",
        select: "type name groupIcon members",
        populate: { path: "members", select: "fullName profilePicture" },
      });
    return { data, total };
  }
  async findLastMessageForChat(chatId: string): Promise<IMessage | null> {
    const lastMessage = await Message.findOne({ chatId }).sort({
      createdAt: -1,
    });
    return lastMessage;
  }
  async updateCallLog(
    id: string,
    call: { status: string; durationSec?: number },
  ): Promise<IMessage | null> {
    const updatedMessage = await Message.findByIdAndUpdate(
      id,
      { "call.status": call.status, "call.durationSec": call.durationSec },
      { new: true },
    ).populate("sender", "fullName profilePicture publicKey");
    return updatedMessage;
  }
  async countUnread(chatId: string, userId: string): Promise<number> {
    return Message.countDocuments({
      chatId,
      sender: { $ne: userId },
      deletedFor: { $ne: userId },
      "readBy.userId": { $ne: userId },
    });
  }
  async markAsRead(messageIds: string[], userId: string): Promise<void> {
    await Message.updateMany(
      { _id: { $in: messageIds } },
      { $pull: { readBy: { userId } } },
    );
    await Message.updateMany(
      { _id: { $in: messageIds } },
      { $push: { readBy: { userId, at: new Date() } } },
    );
  }
  async softDeleteForUser(
    id: string,
    userId: string,
  ): Promise<IMessage | null> {
    const updatedMessage = await Message.findByIdAndUpdate(
      id,
      { $addToSet: { deletedFor: userId } },
      { new: true },
    );
    return updatedMessage;
  }
  async deleteForEveryone(id: string): Promise<boolean> {
    const deletedMessage = await Message.findByIdAndDelete(id);
    return !!deletedMessage;
  }
}
