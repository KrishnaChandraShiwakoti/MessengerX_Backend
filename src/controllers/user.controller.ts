import { UserService } from "../services/user.service";
import { HttpException } from "../exceptions/http-exception";
import { z } from "zod";
import {
  ChangePasswordDTO,
  CreateUserDTO,
  LoginUserDTO,
  UpdateUserDTO,
} from "../dtos/auth.dto";
import { ApiResponseHelper } from "../utils/api-response";
import { Request, Response } from "express";

const userService = new UserService();

export class UserController {
  async createUser(req: Request, res: Response) {
    try {
      const parseResult = CreateUserDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const createdUser = await userService.createUser(parseResult.data);
      return ApiResponseHelper.success(res, createdUser, 201, "User created");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to create user",
        e.status || 500,
      );
    }
  }

  async loginUser(req: Request, res: Response) {
    try {
      const parseResult = LoginUserDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const { user, token } = await userService.loginUser(parseResult.data);
      return ApiResponseHelper.success(
        res,
        { user, token },
        200,
        "Login Successful",
      );
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to login user",
        e?.status || 500,
      );
    }
  }
  async updateUser(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const filename = req.file?.filename;
      const parseResult = UpdateUserDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const updateData = {
        ...parseResult.data,
        ...(filename && { profilePicture: "/uploads/" + filename }),
      };
      const updatedUser = await userService.updateUser(userId, updateData);
      return ApiResponseHelper.success(res, updatedUser, 200, "User updated");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to update user",
        e.status || 500,
      );
    }
  }
  async whoami(req: Request, res: Response) {
    try {
      const user = req.user;
      if (!user) {
        return ApiResponseHelper.error(res, "User not found", 404);
      }
      return ApiResponseHelper.success(
        res,
        user,
        200,
        "User details fetched successfully",
      );
    } catch (error: Error | any | unknown) {
      return ApiResponseHelper.error(
        res,
        error.message || "Internal Server Error",
        error.status || 500,
      );
    }
  }
  async searchUsers(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const query = req.query.query as string;
      const users = await userService.searchUsers(userId, query);
      return ApiResponseHelper.success(res, users, 200, "Users found");
    } catch (e: Error | unknown | any) {
      return ApiResponseHelper.error(
        res,
        e?.message || "Failed to search users",
        e?.status || 500,
      );
    }
  }
  async changePassword(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const parseResult = ChangePasswordDTO.safeParse(req.body);
      if (!parseResult.success) {
        throw new HttpException(400, z.prettifyError(parseResult.error));
      }
      const updatedUser = await userService.changePassword(
        userId,
        parseResult.data,
      );
      return ApiResponseHelper.success(
        res,
        updatedUser,
        200,
        "Password changed",
      );
    } catch (error: Error | any | unknown) {
      return ApiResponseHelper.error(
        res,
        error.message || "Internal Server Error",
        error.status || 500,
      );
    }
  }
}
