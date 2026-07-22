import { Server as SocketIOServer, Socket } from "socket.io";
import { randomUUID } from "crypto";
import { ChatRepository } from "../repositories/chat.repository";
import { MessageRepository } from "../repositories/message.repository";
import { isUserOnline } from "./io";
import { emitMessageNew, emitMessageUpdated } from "./events";
import {
  emitCallIncoming,
  emitCallAccepted,
  emitCallEnded,
  relayCallSignal,
  CallEndReason,
} from "./call.events";
import {
  CallInviteDTO,
  CallIdDTO,
  CallSdpDTO,
  CallIceCandidateDTO,
} from "../dtos/call.dto";

const chatRepository = new ChatRepository();
const messageRepository = new MessageRepository();

const RING_TIMEOUT_MS = 45_000;

interface CallState {
  callId: string;
  chatId: string;
  callerId: string;
  calleeId: string;
  callerSocketId: string;
  calleeSocketId?: string;
  callType: "audio" | "video";
  status: "ringing" | "accepted";
  createdAt: number;
  acceptedAt?: number;
  ringTimeout?: NodeJS.Timeout;
  // Id of the "ringing" chat-message log entry written the moment the call
  // was placed (see writeCallStartLog). finalizeCall updates this same
  // document in place rather than writing a second entry, so a call that
  // never gets picked up still shows up in chat history right away.
  callMessageId?: string;
}

// callId -> state, plus a userId -> callId index for O(1) busy checks
// (both caller and callee are marked "in a call" for its lifetime).
const calls = new Map<string, CallState>();
const activeCallByUser = new Map<string, string>();

const memberIdOf = (m: any): string => (m?._id ?? m).toString();

// Writes the inline "ringing" chat-message log entry the instant a call is
// placed, so it shows up in chat history whether or not the callee ever
// picks up. Fire-and-forget from call:invite (doesn't block the ack); if
// the call is finalized before this resolves, finalizeCall falls back to
// writing its own terminal-status entry instead of updating this one.
async function writeCallStartLog(call: CallState): Promise<void> {
  try {
    const message = await messageRepository.create({
      chatId: call.chatId as any,
      sender: call.callerId as any,
      type: "call",
      call: { callType: call.callType, status: "ringing" },
      keys: [],
    } as any);
    // The call may have already been finalized (and removed from `calls`)
    // by the time this DB write resolves - only attach the id if it's
    // still the live state object for this callId.
    if (calls.get(call.callId) === call) {
      call.callMessageId = message._id.toString();
    }
    emitMessageNew(message);
  } catch (e) {
    console.error("Failed to write call-start log message", e);
  }
}

// Writes the inline "call ended" chat-message log entry and notifies both
// parties. Idempotent - safe to call more than once for the same callId
// (call:end races with disconnect, or two terminal events firing close
// together), since the second call finds nothing left in `calls`.
async function finalizeCall(
  callId: string,
  reason: CallEndReason,
): Promise<void> {
  const call = calls.get(callId);
  if (!call) return;

  if (call.ringTimeout) clearTimeout(call.ringTimeout);
  calls.delete(callId);
  activeCallByUser.delete(call.callerId);
  activeCallByUser.delete(call.calleeId);

  const wasAccepted = call.status === "accepted" && call.acceptedAt !== undefined;
  const durationSec = wasAccepted
    ? Math.round((Date.now() - call.acceptedAt!) / 1000)
    : undefined;

  const status: "completed" | "missed" | "declined" | "cancelled" | "no_answer" =
    wasAccepted
      ? "completed"
      : reason === "declined"
        ? "declined"
        : reason === "no_answer"
          ? "no_answer"
          : reason === "cancelled" || reason === "peer_disconnected"
            ? "cancelled"
            : "missed";

  try {
    if (call.callMessageId) {
      const message = await messageRepository.updateCallLog(
        call.callMessageId,
        { status, durationSec },
      );
      if (message) emitMessageUpdated(message);
    } else {
      // writeCallStartLog hadn't attached an id yet (e.g. the call was
      // cancelled before that write resolved) - fall back to a single entry.
      const message = await messageRepository.create({
        chatId: call.chatId as any,
        sender: call.callerId as any,
        type: "call",
        call: { callType: call.callType, status, durationSec },
        keys: [],
      } as any);
      emitMessageNew(message);
    }
  } catch (e) {
    // A failed log write shouldn't block notifying both parties the call is over.
    console.error("Failed to write call-log message", e);
  }

  emitCallEnded([call.callerId, call.calleeId], { callId, reason, durationSec });
}

export const registerCallHandlers = (io: SocketIOServer, socket: Socket) => {
  const userId = socket.data.user._id.toString();

  // Uses Socket.IO's ack-callback mechanism rather than a reply event:
  // the caller needs the server-generated callId synchronously (to
  // correlate every subsequent call:accepted/ended/offer for this call),
  // and an ack is the natural request/response shape for that - a
  // broadcast reply event would need its own correlation story.
  socket.on(
    "call:invite",
    async (
      raw: unknown,
      ack?: (response: { callId?: string; error?: string }) => void,
    ) => {
      const parsed = CallInviteDTO.safeParse(raw);
      if (!parsed.success) return ack?.({ error: "invalid" });
      const { chatId, callType } = parsed.data;

      // A well-behaved client disables the call button while already in a
      // call; this guard is defensive, not a normal path.
      if (activeCallByUser.has(userId)) return ack?.({ error: "busy" });

      const chat = await chatRepository.findById(chatId);
      if (!chat || chat.type !== "direct") return ack?.({ error: "invalid" });
      const memberIds = chat.members.map(memberIdOf);
      if (!memberIds.includes(userId)) return ack?.({ error: "invalid" });
      const calleeId = memberIds.find((id) => id !== userId);
      if (!calleeId) return ack?.({ error: "invalid" });

      const callId = randomUUID();

      if (!isUserOnline(calleeId)) return ack?.({ callId, error: "offline" });
      if (activeCallByUser.has(calleeId)) {
        return ack?.({ callId, error: "busy" });
      }

      const call: CallState = {
        callId,
        chatId,
        callerId: userId,
        calleeId,
        callerSocketId: socket.id,
        callType,
        status: "ringing",
        createdAt: Date.now(),
      };
      call.ringTimeout = setTimeout(() => {
        void finalizeCall(callId, "no_answer");
      }, RING_TIMEOUT_MS);

      calls.set(callId, call);
      activeCallByUser.set(userId, callId);
      activeCallByUser.set(calleeId, callId);

      ack?.({ callId });

      const caller = socket.data.user;
      emitCallIncoming(calleeId, {
        callId,
        chatId,
        callType,
        caller: {
          id: userId,
          fullName: caller.fullName,
          profilePicture: caller.profilePicture,
        },
      });

      void writeCallStartLog(call);
    },
  );

  socket.on("call:accept", (raw: unknown) => {
    const parsed = CallIdDTO.safeParse(raw);
    if (!parsed.success) return;
    const call = calls.get(parsed.data.callId);
    // Not ringing anymore (already accepted by another tab, timed out, or
    // cancelled) - first-accept-wins, everything else is a no-op.
    if (!call || call.calleeId !== userId || call.status !== "ringing") return;

    if (call.ringTimeout) clearTimeout(call.ringTimeout);
    call.ringTimeout = undefined;
    call.status = "accepted";
    call.calleeSocketId = socket.id;
    call.acceptedAt = Date.now();

    emitCallAccepted({
      calleeId: call.calleeId,
      callerSocketId: call.callerSocketId,
      callId: call.callId,
    });
  });

  socket.on("call:reject", (raw: unknown) => {
    const parsed = CallIdDTO.safeParse(raw);
    if (!parsed.success) return;
    const call = calls.get(parsed.data.callId);
    if (!call || call.calleeId !== userId) return;
    void finalizeCall(call.callId, "declined");
  });

  socket.on("call:cancel", (raw: unknown) => {
    const parsed = CallIdDTO.safeParse(raw);
    if (!parsed.success) return;
    const call = calls.get(parsed.data.callId);
    if (!call || call.callerId !== userId) return;
    void finalizeCall(call.callId, "cancelled");
  });

  socket.on("call:end", (raw: unknown) => {
    const parsed = CallIdDTO.safeParse(raw);
    if (!parsed.success) return;
    const call = calls.get(parsed.data.callId);
    if (!call || (call.callerId !== userId && call.calleeId !== userId)) return;
    void finalizeCall(call.callId, "hangup");
  });

  const makeRelayHandler =
    (event: "call:offer" | "call:answer" | "call:ice-candidate") =>
    (raw: unknown) => {
      const dto = event === "call:ice-candidate" ? CallIceCandidateDTO : CallSdpDTO;
      const parsed = dto.safeParse(raw);
      if (!parsed.success) return;
      const call = calls.get(parsed.data.callId);
      if (!call) return;

      const isCaller = call.callerId === userId && socket.id === call.callerSocketId;
      const isCallee = call.calleeId === userId && socket.id === call.calleeSocketId;
      if (!isCaller && !isCallee) return;

      const targetSocketId = isCaller ? call.calleeSocketId : call.callerSocketId;
      if (!targetSocketId) return;
      relayCallSignal(event, targetSocketId, parsed.data);
    };

  socket.on("call:offer", makeRelayHandler("call:offer"));
  socket.on("call:answer", makeRelayHandler("call:answer"));
  socket.on("call:ice-candidate", makeRelayHandler("call:ice-candidate"));

  // Independent of the presence-tracking disconnect handler in io.ts -
  // Socket.IO allows multiple "disconnect" listeners on the same socket.
  socket.on("disconnect", () => {
    const callId = activeCallByUser.get(userId);
    if (!callId) return;
    const call = calls.get(callId);
    if (!call) return;

    // Only finalize if THIS socket was the one pinned to the call - a
    // user's other open tab/device staying connected shouldn't end a call
    // it was never part of.
    const isPinned =
      socket.id === call.callerSocketId || socket.id === call.calleeSocketId;
    if (!isPinned) return;

    void finalizeCall(
      callId,
      call.status === "ringing" ? "cancelled" : "peer_disconnected",
    );
  });
};
