import { ChatRepository } from "../repositories/chat.repository";
import { MessageRepository } from "../repositories/message.repository";
import { HttpException } from "../exceptions/http-exception";
import {
  CreateDirectChatDTO,
  CreateGroupChatDTO,
  UpdateGroupChatDTO,
  AddGroupMembersDTO,
  RemoveGroupMemberDTO,
} from "../dtos/chat.dto";
import { IChat } from "../models/chat.model";
import { getIO, userRoom, chatRoom } from "../sockets/io";
import {
  emitChatNew,
  emitChatUpdated,
  emitChatRemoved,
} from "../sockets/events";

const chatRepository = new ChatRepository();
const messageRepository = new MessageRepository();

// `members` may be a raw ObjectId or a populated user doc (chat reads
// populate it for the client), so compare via `_id` when present.
const memberIdOf = (m: any): string => (m?._id ?? m).toString();

const isMember = (chat: IChat, userId: string) =>
  chat.members.some((m) => memberIdOf(m) === userId.toString());

const isAdmin = (chat: IChat, userId: string) =>
  chat.admins.some((a) => a.toString() === userId.toString());

export class ChatService {
  async createDirectChat(userId: string, dto: CreateDirectChatDTO) {
    if (dto.memberId === userId) {
      throw new HttpException(400, "Cannot create a chat with yourself");
    }
    const existingChat = await chatRepository.findDirectChatBetween(
      userId,
      dto.memberId,
    );
    if (existingChat) {
      return existingChat;
    }
    const createdChat = await chatRepository.create({
      type: "direct",
      members: [userId, dto.memberId] as any,
      admins: [] as any,
      createdBy: userId as any,
    });
    emitChatNew(createdChat);
    return createdChat;
  }

  async createGroupChat(userId: string, dto: CreateGroupChatDTO) {
    const members = Array.from(new Set([...dto.members, userId]));
    const createdChat = await chatRepository.create({
      type: "group",
      name: dto.name,
      groupIcon: dto.groupIcon,
      description: dto.description,
      members: members as any,
      admins: [userId] as any,
      createdBy: userId as any,
    });
    emitChatNew(createdChat);
    return createdChat;
  }

  async getUserChats(userId: string) {
    const chats = await chatRepository.findAllForUser(userId);
    const enrichedChats = await Promise.all(
      chats.map(async (chat) => {
        const chatId = chat._id.toString();
        const [lastMessage, unreadCount] = await Promise.all([
          messageRepository.findLastMessageForChat(chatId),
          messageRepository.countUnread(chatId, userId),
        ]);
        return { ...chat.toObject(), lastMessage, unreadCount };
      }),
    );
    return enrichedChats;
  }

  async getChatById(userId: string, chatId: string) {
    const chat = await chatRepository.findById(chatId);
    if (!chat) {
      throw new HttpException(404, "Chat not found");
    }
    if (!isMember(chat, userId)) {
      throw new HttpException(403, "You are not a member of this chat");
    }
    return chat;
  }

  async updateGroupChat(
    userId: string,
    chatId: string,
    dto: UpdateGroupChatDTO,
  ) {
    const chat = await this.getGroupChatForAdmin(userId, chatId);
    const updatedChat = await chatRepository.update(chatId, dto);
    if (updatedChat) {
      emitChatUpdated(updatedChat);
    }
    return updatedChat;
  }

  async addGroupMembers(
    userId: string,
    chatId: string,
    dto: AddGroupMembersDTO,
  ) {
    await this.getGroupChatForAdmin(userId, chatId);
    const updatedChat = await chatRepository.addMembers(chatId, dto.members);
    if (updatedChat) {
      dto.members.forEach((memberId) => {
        getIO().in(userRoom(memberId)).socketsJoin(chatRoom(chatId));
      });
      emitChatNew(updatedChat, dto.members);
      emitChatUpdated(updatedChat);
    }
    return updatedChat;
  }

  async removeGroupMember(
    userId: string,
    chatId: string,
    dto: RemoveGroupMemberDTO,
  ) {
    const chat = await this.getGroupChatForAdmin(userId, chatId);
    if (dto.memberId === chat.createdBy.toString()) {
      throw new HttpException(400, "Cannot remove the group creator");
    }
    const updatedChat = await chatRepository.removeMember(
      chatId,
      dto.memberId,
    );
    if (updatedChat) {
      emitChatUpdated(updatedChat);
      getIO().in(userRoom(dto.memberId)).socketsLeave(chatRoom(chatId));
      emitChatRemoved(dto.memberId, chatId);
    }
    return updatedChat;
  }

  async leaveGroupChat(userId: string, chatId: string) {
    const chat = await chatRepository.findById(chatId);
    if (!chat) {
      throw new HttpException(404, "Chat not found");
    }
    if (chat.type !== "group") {
      throw new HttpException(400, "Not a group chat");
    }
    if (!isMember(chat, userId)) {
      throw new HttpException(403, "You are not a member of this chat");
    }
    const updatedChat = await chatRepository.removeMember(chatId, userId);
    if (updatedChat) {
      emitChatUpdated(updatedChat);
      getIO().in(userRoom(userId)).socketsLeave(chatRoom(chatId));
      emitChatRemoved(userId, chatId);
    }
    return updatedChat;
  }

  private async getGroupChatForAdmin(userId: string, chatId: string) {
    const chat = await chatRepository.findById(chatId);
    if (!chat) {
      throw new HttpException(404, "Chat not found");
    }
    if (chat.type !== "group") {
      throw new HttpException(400, "Not a group chat");
    }
    if (!isAdmin(chat, userId)) {
      throw new HttpException(403, "Only group admins can do this");
    }
    return chat;
  }
}
