import Chat, { IChat } from "../models/chat.model";

// Members are populated with the subset of profile fields the client needs
// to render the chat list/header and to E2E-encrypt messages for them
// (publicKey). Password is never selected.
const MEMBER_FIELDS =
  "fullName email profilePicture status lastSeen publicKey";

export interface IChatRepository {
  create(chat: Partial<IChat>): Promise<IChat>;
  findById(id: string): Promise<IChat | null>;
  findDirectChatBetween(
    userId1: string,
    userId2: string,
  ): Promise<IChat | null>;
  findAllForUser(userId: string): Promise<IChat[]>;
  update(id: string, chat: Partial<IChat>): Promise<IChat | null>;
  addMembers(id: string, memberIds: string[]): Promise<IChat | null>;
  removeMember(id: string, memberId: string): Promise<IChat | null>;
  delete(id: string): Promise<boolean>;
}

export class ChatRepository implements IChatRepository {
  async create(chat: Partial<IChat>): Promise<IChat> {
    const createdChat = await Chat.create(chat);
    return createdChat.populate("members", MEMBER_FIELDS);
  }
  async findById(id: string): Promise<IChat | null> {
    const foundChat = await Chat.findById(id).populate(
      "members",
      MEMBER_FIELDS,
    );
    return foundChat;
  }
  async findDirectChatBetween(
    userId1: string,
    userId2: string,
  ): Promise<IChat | null> {
    const foundChat = await Chat.findOne({
      type: "direct",
      members: { $all: [userId1, userId2], $size: 2 },
    }).populate("members", MEMBER_FIELDS);
    return foundChat;
  }
  async findAllForUser(userId: string): Promise<IChat[]> {
    const chats = await Chat.find({ members: userId })
      .sort({ updatedAt: -1 })
      .populate("members", MEMBER_FIELDS);
    return chats;
  }
  async update(id: string, chat: Partial<IChat>): Promise<IChat | null> {
    const updatedChat = await Chat.findByIdAndUpdate(id, chat, {
      new: true,
    }).populate("members", MEMBER_FIELDS);
    return updatedChat;
  }
  async addMembers(id: string, memberIds: string[]): Promise<IChat | null> {
    const updatedChat = await Chat.findByIdAndUpdate(
      id,
      { $addToSet: { members: { $each: memberIds } } },
      { new: true },
    ).populate("members", MEMBER_FIELDS);
    return updatedChat;
  }
  async removeMember(id: string, memberId: string): Promise<IChat | null> {
    const updatedChat = await Chat.findByIdAndUpdate(
      id,
      { $pull: { members: memberId, admins: memberId } },
      { new: true },
    ).populate("members", MEMBER_FIELDS);
    return updatedChat;
  }
  async delete(id: string): Promise<boolean> {
    const deletedChat = await Chat.findByIdAndDelete(id);
    return !!deletedChat;
  }
}
