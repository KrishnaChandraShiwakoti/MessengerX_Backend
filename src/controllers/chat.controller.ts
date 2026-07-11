import { Request, Response } from "express";
import { z } from "zod";
import { ChatService } from "../services/chat.service";
import { HttpException } from "../exceptions/http-exception";
import { ApiResponseHelper } from "../utils/api-response";
import {
  CreateDirectChatDTO,
  CreateGroupChatDTO,
  UpdateGroupChatDTO,
  AddGroupMembersDTO,
  RemoveGroupMemberDTO,
} from "../dtos/chat.dto";

const chatService = new ChatService();

export class ChatController {
  async createDirectChat(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const parseResult = CreateDirectChatDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const chat = await chatService.createDirectChat(userId, parseResult.data);
      return ApiResponseHelper.success(res, chat, 201, "Chat created");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to create chat",
        e?.status || 500,
      );
    }
  }

  async createGroupChat(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const parseResult = CreateGroupChatDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const chat = await chatService.createGroupChat(userId, parseResult.data);
      return ApiResponseHelper.success(res, chat, 201, "Group created");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to create group",
        e?.status || 500,
      );
    }
  }

  async getUserChats(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const chats = await chatService.getUserChats(userId);
      return ApiResponseHelper.success(res, chats, 200, "Chats retrieved");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to retrieve chats",
        e?.status || 500,
      );
    }
  }

  async getChatById(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const chatId = req.params.id as string;
      const chat = await chatService.getChatById(userId, chatId);
      return ApiResponseHelper.success(res, chat, 200, "Chat retrieved");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to retrieve chat",
        e?.status || 500,
      );
    }
  }

  async updateGroupChat(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const chatId = req.params.id as string;
      const parseResult = UpdateGroupChatDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const chat = await chatService.updateGroupChat(
        userId,
        chatId,
        parseResult.data,
      );
      return ApiResponseHelper.success(res, chat, 200, "Group updated");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to update group",
        e?.status || 500,
      );
    }
  }

  async addGroupMembers(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const chatId = req.params.id as string;
      const parseResult = AddGroupMembersDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const chat = await chatService.addGroupMembers(
        userId,
        chatId,
        parseResult.data,
      );
      return ApiResponseHelper.success(res, chat, 200, "Members added");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to add members",
        e?.status || 500,
      );
    }
  }

  async removeGroupMember(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const chatId = req.params.id as string;
      const parseResult = RemoveGroupMemberDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const chat = await chatService.removeGroupMember(
        userId,
        chatId,
        parseResult.data,
      );
      return ApiResponseHelper.success(res, chat, 200, "Member removed");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to remove member",
        e?.status || 500,
      );
    }
  }

  async leaveGroupChat(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const chatId = req.params.id as string;
      const chat = await chatService.leaveGroupChat(userId, chatId);
      return ApiResponseHelper.success(res, chat, 200, "Left group");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to leave group",
        e?.status || 500,
      );
    }
  }
}
