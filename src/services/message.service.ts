import { MessageRepository } from "../repositories/message.repository";
import { ChatRepository } from "../repositories/chat.repository";
import { HttpException } from "../exceptions/http-exception";
import { SendMessageDTO, MarkAsReadDTO } from "../dtos/message.dto";
import { IMessage } from "../models/message.model";
import {
  emitMessageNew,
  emitMessageRead,
  emitMessageDeleted,
} from "../sockets/events";

const messageRepository = new MessageRepository();
const chatRepository = new ChatRepository();

// `members` is populated with user docs for client reads, so compare via
// `_id` when present rather than assuming a raw ObjectId.
const memberIdOf = (m: any): string => (m?._id ?? m).toString();

const assertMember = async (chatId: string, userId: string) => {
  const chat = await chatRepository.findById(chatId);
  if (!chat) {
    throw new HttpException(404, "Chat not found");
  }
  const isMember = chat.members.some((m) => memberIdOf(m) === userId.toString());
  if (!isMember) {
    throw new HttpException(403, "You are not a member of this chat");
  }
  return chat;
};

export class MessageService {
  async sendMessage(userId: string, dto: SendMessageDTO) {
    await assertMember(dto.chatId, userId);
    const createdMessage = await messageRepository.create({
      ...dto,
      sender: userId,
    } as any);
    emitMessageNew(createdMessage);
    return createdMessage;
  }

  async getMessages(userId: string, chatId: string, page?: string, limit?: string) {
    await assertMember(chatId, userId);
    const currentPage = page && parseInt(page) > 0 ? parseInt(page) : 1;
    const currentLimit = limit && parseInt(limit) > 0 ? parseInt(limit) : 20;
    const { data, total } = await messageRepository.findByChat(
      chatId,
      userId,
      currentPage,
      currentLimit,
    );
    const totalPages = Math.ceil(total / currentLimit);
    const pagination = {
      page: currentPage,
      limit: currentLimit,
      totalPages,
      total,
    };
    return { data, pagination };
  }

  async getCallHistory(userId: string, page?: string, limit?: string) {
    const currentPage = page && parseInt(page) > 0 ? parseInt(page) : 1;
    const currentLimit = limit && parseInt(limit) > 0 ? parseInt(limit) : 20;
    const { data, total } = await messageRepository.findCallsForUser(
      userId,
      currentPage,
      currentLimit,
    );
    const totalPages = Math.ceil(total / currentLimit);
    const pagination = {
      page: currentPage,
      limit: currentLimit,
      totalPages,
      total,
    };
    const calls = data.map((message) => this.toCallHistoryEntry(message, userId));
    return { data: calls, pagination };
  }

  // `chatId` is populated (with its `members` populated in turn) by
  // findCallsForUser specifically so this can resolve a display name/avatar
  // without a second round-trip: the "other" member for a direct chat, or
  // the group's own name/icon.
  private toCallHistoryEntry(message: IMessage, userId: string) {
    const chat = message.chatId as any;
    const isGroup = chat?.type === "group";
    const peer = !isGroup
      ? (chat?.members ?? []).find(
          (m: any) => m._id.toString() !== userId.toString(),
        )
      : null;
    return {
      id: message._id,
      chatId: chat?._id,
      isGroup,
      chatName: isGroup ? chat?.name : peer?.fullName,
      chatAvatar: isGroup ? chat?.groupIcon : peer?.profilePicture,
      peerId: peer?._id,
      isOutgoing: message.sender.toString() === userId.toString(),
      callType: message.call?.callType,
      status: message.call?.status,
      durationSec: message.call?.durationSec,
      createdAt: (message as any).createdAt,
    };
  }

  async markAsRead(userId: string, dto: MarkAsReadDTO) {
    await assertMember(dto.chatId, userId);
    await messageRepository.markAsRead(dto.messageIds, userId);
    emitMessageRead({
      chatId: dto.chatId,
      messageIds: dto.messageIds,
      userId,
    });
  }

  async deleteMessage(userId: string, messageId: string, forEveryone: boolean) {
    const message = await messageRepository.findById(messageId);
    if (!message) {
      throw new HttpException(404, "Message not found");
    }
    const chatId = message.chatId.toString();
    await assertMember(chatId, userId);
    if (forEveryone) {
      if (message.sender.toString() !== userId.toString()) {
        throw new HttpException(
          403,
          "Only the sender can delete this message for everyone",
        );
      }
      await messageRepository.deleteForEveryone(messageId);
      emitMessageDeleted({ messageId, chatId, forEveryone, userId });
      return;
    }
    await messageRepository.softDeleteForUser(messageId, userId);
    emitMessageDeleted({ messageId, chatId, forEveryone, userId });
  }
}
