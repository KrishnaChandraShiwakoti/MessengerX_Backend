import type { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { SECRET_KEY } from "../config/constant";
import { UserRepository } from "../repositories/user.repository";
import { ChatRepository } from "../repositories/chat.repository";
import { registerCallHandlers } from "./call-signaling";

const userRepository = new UserRepository();
const chatRepository = new ChatRepository();

let io: SocketIOServer | null = null;

// Tracks how many live sockets each user currently has open, so presence
// only flips online/offline on a 0->1 / 1->0 transition instead of on
// every tab/reconnect.
const connectionCounts = new Map<string, number>();

export const userRoom = (userId: string) => `user:${userId}`;
export const chatRoom = (chatId: string) => `chat:${chatId}`;

// Whether this user currently has at least one live socket connection -
// reused by call-signaling.ts to reject an invite immediately when the
// callee isn't reachable, instead of ringing into the void.
export const isUserOnline = (userId: string): boolean =>
  (connectionCounts.get(userId) ?? 0) > 0;

export const getIO = (): SocketIOServer => {
  if (!io) {
    throw new Error("Socket.IO server not initialized yet");
  }
  return io;
};

export const initSocketIO = (httpServer: HttpServer): SocketIOServer => {
  io = new SocketIOServer(httpServer, {
    cors: { origin: "*" },
  });

  io.use(async (socket: Socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers.authorization as string | undefined)?.split(
          " ",
        )[1];
      if (!token) {
        return next(new Error("Authorization token missing"));
      }
      const decoded = jwt.verify(token, SECRET_KEY as string) as Record<
        string,
        any
      >;
      if (!decoded?.id) {
        return next(new Error("Invalid token"));
      }
      const user = await userRepository.findById(decoded.id);
      if (!user) {
        return next(new Error("User not found"));
      }
      socket.data.user = user;
      return next();
    } catch (e) {
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket: Socket) => {
    const userId = socket.data.user._id.toString();

    const chats = await chatRepository.findAllForUser(userId);
    const rooms = [
      userRoom(userId),
      ...chats.map((chat) => chatRoom(chat._id.toString())),
    ];
    socket.join(rooms);

    const previousCount = connectionCounts.get(userId) ?? 0;
    connectionCounts.set(userId, previousCount + 1);
    if (previousCount === 0) {
      await userRepository.update(userId, { status: "online" } as any);
      socket.to(rooms).emit("presence:update", {
        userId,
        status: "online",
      });
    }

    socket.on("disconnect", async () => {
      const currentCount = connectionCounts.get(userId) ?? 1;
      const nextCount = currentCount - 1;
      if (nextCount <= 0) {
        connectionCounts.delete(userId);
        const lastSeen = new Date();
        await userRepository.update(userId, {
          status: "offline",
          lastSeen,
        } as any);
        socket.to(rooms).emit("presence:update", {
          userId,
          status: "offline",
          lastSeen,
        });
      } else {
        connectionCounts.set(userId, nextCount);
      }
    });

    registerCallHandlers(getIO(), socket);
  });

  return io;
};
