import { Request, Response } from "express";
import { z } from "zod";
import { MessageService } from "../services/message.service";
import { HttpException } from "../exceptions/http-exception";
import { ApiResponseHelper } from "../utils/api-response";
import { SendMessageDTO, MarkAsReadDTO } from "../dtos/message.dto";

const messageService = new MessageService();

interface QueryParams {
  page?: string;
  limit?: string;
}

export class MessageController {
  async sendMessage(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const parseResult = SendMessageDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const message = await messageService.sendMessage(
        userId,
        parseResult.data,
      );
      return ApiResponseHelper.success(res, message, 201, "Message sent");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to send message",
        e?.status || 500,
      );
    }
  }

  async getMessages(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const chatId = req.params.chatId as string;
      const { page, limit }: QueryParams = req.query;
      const { data, pagination } = await messageService.getMessages(
        userId,
        chatId,
        page,
        limit,
      );
      return ApiResponseHelper.success(
        res,
        data,
        200,
        "Messages retrieved",
        pagination,
      );
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to retrieve messages",
        e?.status || 500,
      );
    }
  }

  async getCallHistory(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const { page, limit }: QueryParams = req.query;
      const { data, pagination } = await messageService.getCallHistory(
        userId,
        page,
        limit,
      );
      return ApiResponseHelper.success(
        res,
        data,
        200,
        "Call history retrieved",
        pagination,
      );
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to retrieve call history",
        e?.status || 500,
      );
    }
  }

  async markAsRead(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const parseResult = MarkAsReadDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      await messageService.markAsRead(userId, parseResult.data);
      return ApiResponseHelper.success(res, null, 200, "Messages marked as read");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to mark messages as read",
        e?.status || 500,
      );
    }
  }

  async deleteMessage(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const messageId = req.params.id as string;
      const forEveryone = req.query.forEveryone === "true";
      await messageService.deleteMessage(userId, messageId, forEveryone);
      return ApiResponseHelper.success(res, null, 200, "Message deleted");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to delete message",
        e?.status || 500,
      );
    }
  }
}
