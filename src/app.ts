import express from "express";
import type { Application, NextFunction, Request, Response } from "express";
import cors from "cors";
import { HttpException } from "./exceptions/http-exception";
import { ApiResponseHelper } from "./utils/api-response";
import { userRouter } from "./routes/user.route";
import { adminRouter } from "./routes/admin/user.route";
import { chatRouter } from "./routes/chat.route";
import { messageRouter } from "./routes/message.route";
import { configRouter } from "./routes/config.route";
import { aiRouter } from "./routes/ai.route";
import path from "path";
const app: Application = express();
let corsOption = {
  origin: ["*"], //all  servers
  optionsSuccessStatus: 200,
};
app.use(cors(corsOption));
app.use(express.json()); //use json as request
app.use(express.urlencoded({ extended: true })); //use form-urlencoded as request

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
app.use("/api/v1/users", userRouter);
app.use("/api/v1/admin/users", adminRouter);
app.use("/api/v1/chats", chatRouter);
app.use("/api/v1/messages", messageRouter);
app.use("/api/v1/config", configRouter);
app.use("/api/v1/ai", aiRouter);
app.use((req: Request, res: Response) => {
  return res.status(404).json({ message: "Route not found" });
});

//global error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof HttpException) {
    return ApiResponseHelper.error(res, err.message, err.status);
  }
  return ApiResponseHelper.error(
    res,
    err?.message || "Internal Server Error",
    500,
  );
});
export const PORT: number = 8088;

export default app;
