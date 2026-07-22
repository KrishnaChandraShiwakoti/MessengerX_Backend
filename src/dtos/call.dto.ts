import { z } from "zod";

const objectId = () =>
  z.string().regex(/^[0-9a-fA-F]{24}$/, { message: "Invalid id" });

// Nothing else validates socket event bodies (unlike REST, which goes
// through DTO .safeParse in every controller) - these are the equivalent
// gate for the call-signaling socket handlers.
export const CallInviteDTO = z.object({
  chatId: objectId(),
  callType: z.enum(["audio", "video"]),
});
export type CallInviteDTO = z.infer<typeof CallInviteDTO>;

export const CallIdDTO = z.object({
  callId: z.string(),
});
export type CallIdDTO = z.infer<typeof CallIdDTO>;

export const CallSdpDTO = z.object({
  callId: z.string(),
  sdp: z.object({
    type: z.enum(["offer", "answer"]),
    sdp: z.string(),
  }),
});
export type CallSdpDTO = z.infer<typeof CallSdpDTO>;

export const CallIceCandidateDTO = z.object({
  callId: z.string(),
  candidate: z.object({
    candidate: z.string(),
    sdpMid: z.string().nullable().optional(),
    sdpMLineIndex: z.number().nullable().optional(),
  }),
});
export type CallIceCandidateDTO = z.infer<typeof CallIceCandidateDTO>;
