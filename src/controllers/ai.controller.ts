import { Request, Response } from "express";
import { z } from "zod";
import { AiService } from "../services/ai.service";
import { AiChatDTO } from "../dtos/ai.dto";
import { ApiResponseHelper } from "../utils/api-response";

const aiService = new AiService();

export class AiController {
  async chat(req: Request, res: Response) {
    try {
      const parseResult = AiChatDTO.safeParse(req.body);
      if (!parseResult.success) {
        return ApiResponseHelper.error(
          res,
          z.prettifyError(parseResult.error),
          400,
        );
      }
      const result = await aiService.chat(parseResult.data);
      return ApiResponseHelper.success(res, result, 200, "AI reply generated");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to get AI reply",
        e?.status || 500,
      );
    }
  }
}
