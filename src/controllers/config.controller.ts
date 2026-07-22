import { Request, Response } from "express";
import { ConfigService } from "../services/config.service";
import { ApiResponseHelper } from "../utils/api-response";

const configService = new ConfigService();

export class ConfigController {
  async getIceServers(req: Request, res: Response) {
    try {
      const iceServers = configService.getIceServers();
      return ApiResponseHelper.success(
        res,
        { iceServers },
        200,
        "ICE servers retrieved",
      );
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to retrieve ICE server config",
        e?.status || 500,
      );
    }
  }
}
