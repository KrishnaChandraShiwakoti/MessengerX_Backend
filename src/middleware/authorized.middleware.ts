import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { SECRET_KEY } from "../config/constant";
import { HttpException } from "../exceptions/http-exception";
import { IUser } from "../models/user.model";
import { ApiResponseHelper } from "../utils/api-response";
import { UserRepository } from "../repositories/user.repository";

const userRepository = new UserRepository();

declare global {
  namespace Express {
    interface Request {
      user?: Record<string, any> | IUser;
    }
  }
}

export const authorizedMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer "))
      throw new HttpException(401, "Authorization header missing or malformed");
    const token = authHeader.split(" ")[1];
    if (!token) throw new HttpException(401, "Token missing");
    const decoded = jwt.verify(token, SECRET_KEY) as Record<string, any>;
    if (!decoded || !decoded.id) throw new HttpException(401, "Invalid token");
    const user = await userRepository.findById(decoded.id);
    if (!user) throw new HttpException(401, "User not found");
    req.user = user;
    return next();
  } catch (e: Error | unknown | any) {
    return ApiResponseHelper.error(
      res,
      e?.message || "unauthorized",
      e?.status || 401,
    );
  }
};
