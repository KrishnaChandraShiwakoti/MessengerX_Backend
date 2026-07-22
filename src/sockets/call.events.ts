import { getIO, userRoom } from "./io";

export type CallEndReason =
  | "declined"
  | "busy"
  | "offline"
  | "cancelled"
  | "no_answer"
  | "hangup"
  | "peer_disconnected";

export const emitCallIncoming = (
  calleeId: string,
  payload: {
    callId: string;
    chatId: string;
    callType: "audio" | "video";
    caller: { id: string; fullName: string; profilePicture?: string };
  },
) => {
  getIO().to(userRoom(calleeId)).emit("call:incoming", payload);
};

// Broadcasts to every tab/device of the callee (so any tab that wasn't the
// one accepting dismisses its ringing UI) and directly to the caller's
// pinned socket (the only one with call state for this callId).
export const emitCallAccepted = (params: {
  calleeId: string;
  callerSocketId: string;
  callId: string;
}) => {
  const payload = { callId: params.callId };
  getIO().to(userRoom(params.calleeId)).emit("call:accepted", payload);
  getIO().to(params.callerSocketId).emit("call:accepted", payload);
};

// "This callId is over" - safe to broadcast to every tab/device of both
// parties (no sensitive SDP/ICE payload involved), so any tab tracking
// this call clears its UI.
export const emitCallEnded = (
  userIds: string[],
  payload: { callId: string; reason: CallEndReason; durationSec?: number },
) => {
  userIds.forEach((userId) => {
    getIO().to(userRoom(userId)).emit("call:ended", payload);
  });
};

// SDP offers/answers/ICE candidates are only ever relayed point-to-point,
// to the specific socket that accepted the call - never broadcast to a
// user's other tabs/devices.
export const relayCallSignal = (
  event: "call:offer" | "call:answer" | "call:ice-candidate",
  targetSocketId: string,
  payload: Record<string, unknown>,
) => {
  getIO().to(targetSocketId).emit(event, payload);
};
